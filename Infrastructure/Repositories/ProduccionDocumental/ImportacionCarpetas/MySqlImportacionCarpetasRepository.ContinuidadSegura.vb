Option Strict On
Option Compare Binary
Imports System
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports System.Collections.Generic
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Friend Property AbrirExclusionContinuidad As Func(Of VistaRecuperacionDocumentoV2Importacion, DocumentoAlmacenamientoV2Importacion, IExclusionRetornoDocumentoImportacion)

    Private Shared Function LeerMarcaContinuidad(cn As MySqlConnection, tx As MySqlTransaction, lote As LoteImportacionCarpetas) As Boolean
        Dim filas = LeerTablaConsulta(cn, tx, "SELECT codigo,detalle_doc FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='LOTE' AND recurso_id=@lote AND intento_id IS NULL AND accion=@accion AND actor_ref=@actor ORDER BY evento_id DESC LIMIT 1", New Object() {"@lote", IdOperacion(lote.LoteId), "@accion", ContinuidadSeguraImportacion.Accion, "@actor", lote.Contexto.UsuarioRef})
        If filas.Rows.Count = 0 Then Return False
        If Texto(filas.Rows(0), "codigo") <> ContinuidadSeguraImportacion.Codigo OrElse ContinuidadSeguraImportacion.LeerAuditoria(Texto(filas.Rows(0), "detalle_doc"), lote).RevisionNueva > lote.Revision Then Throw ConflictoOperacion()
        Return True
    End Function

    'Los archivos que continúan tras el control nuevo vuelven a acreditar los
    'inciertos antes de reservar. Las exclusiones permanecen hasta el commit;
    'no basta el contador legacy de eventos ni una consulta antigua del cliente.
    Private Function OperarConContinuidad(Of T)(contexto As ContextoImportacionCarpetas, loteId As String, operacion As Func(Of MySqlConnection, MySqlTransaction, T), Optional buscarRepeticion As Func(Of MySqlConnection, MySqlTransaction, Boolean) = Nothing, Optional usarControlIndependiente As Boolean = False) As T
        Dim modo = False, repeticion = False
        Dim esperada = Operar(Function(cn, tx)
                                  Dim lote = BloquearLoteRecepcion(cn, tx, contexto, loteId)
                                  modo = LeerMarcaContinuidad(cn, tx, lote) OrElse (usarControlIndependiente AndAlso lote.ControlArchivos IsNot Nothing)
                                  If Not modo Then Return Nothing
                                  repeticion = buscarRepeticion IsNot Nothing AndAlso buscarRepeticion(cn, tx)
                                  If repeticion Then Return Nothing
                                  Dim v = CargarSeguridadContinuidad(cn, tx, contexto, loteId)
                                  If v.Motivo IsNot Nothing Then Throw ContinuidadSeguraImportacion.Fallo("CONTINUIDAD_NO_ACREDITADA")
                                  Return v
                              End Function)
        If Not modo OrElse repeticion Then
            Return Operar(Function(cn, tx)
                              Dim lote = BloquearLoteRecepcion(cn, tx, contexto, loteId)
                              If Not modo AndAlso LeerMarcaContinuidad(cn, tx, lote) Then Throw ConflictoOperacion()
                              If repeticion AndAlso Not buscarRepeticion(cn, tx) Then Throw ConflictoOperacion()
                              Return operacion(cn, tx)
                          End Function)
        End If
        Dim fabrica = AbrirExclusionContinuidad
        If fabrica Is Nothing Then
            fabrica = Function(v, d)
                          Throw ContinuidadSeguraImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE")
                      End Function
        End If
        Using exclusiones As New ExclusionesContinuidadSeguraImportacion(esperada.Exclusiones, fabrica)
            Dim resultado As T = Nothing
            exclusiones.ConservarDurante(Sub()
                                            resultado = Operar(Function(cn, tx)
                                                                   Dim actual = CargarSeguridadContinuidad(cn, tx, contexto, loteId)
                                                                   If actual.Motivo IsNot Nothing OrElse ContinuidadSeguraImportacion.Huella(actual) <> ContinuidadSeguraImportacion.Huella(esperada) Then Throw ConflictoOperacion()
                                                                   exclusiones.Validar()
                                                                   Return operacion(cn, tx)
                                                               End Function)
                                        End Sub)
            Return resultado
        End Using
    End Function

    Friend Function ConsultarContinuidadSegura(contexto As ContextoImportacionCarpetas, solicitud As ConsultarContinuidadSeguraSolicitud) As VistaContinuidadSeguraImportacion
        AutorizarOperacion(contexto) : ContinuidadSeguraImportacion.ValidarConsulta(solicitud)
        Return Operar(Function(cn, tx) CargarContinuidadSegura(cn, tx, contexto, solicitud))
    End Function

    Private Shared Function CargarSeguridadContinuidad(cn As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String) As VistaContinuidadSeguraImportacion
        Dim lote = BloquearLoteRecepcion(cn, tx, contexto, loteId), vista As New VistaContinuidadSeguraImportacion With {.Lote = lote}
        If lote.ControlArchivos Is Nothing Then
            vista.Motivo = "CONTROL_INDEPENDIENTE_REQUERIDO" : Return vista
        End If
        If Not {"EN_CURSO", "DETENIDO", "PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(lote.Estado) Then
            vista.Motivo = "LOTE_TERMINAL" : Return vista
        End If
        Dim activos = LeerTablaConsulta(cn, tx, "SELECT intento_id,estado,fase FROM ra_integracion_intento WHERE lote_id=@lote AND estado IN ('RESERVADO','EN_CURSO','INCIERTO') ORDER BY raiz_id,archivo_id,intento_id LIMIT 33", New Object() {"@lote", IdOperacion(loteId)})
        If activos.Rows.Count > ContinuidadSeguraImportacion.MaximoExclusiones Then
            vista.Motivo = "LIMITE_INCIERTOS_EXCEDIDO" : Return vista
        End If
        For Each fila As DataRow In activos.Rows
            If Texto(fila, "estado") <> "INCIERTO" OrElse Texto(fila, "fase") <> "ALMACENAR" Then
                vista.Motivo = "ESCRITOR_O_CLAIM_ACTIVO" : Return vista
            End If
            Try
                Dim incierto = CargarRecuperacionDocumentoV2(cn, tx, contexto, loteId, Texto(fila, "intento_id"))
                ClasificarRetornoInciertoContinuidad(incierto)
                vista.Exclusiones.Add(incierto)
            Catch ex As PerfilImportacionException
                vista.Motivo = "RETORNO_NO_ACREDITADO" : Return vista
            End Try
        Next
        Dim anomalos = LeerTablaConsulta(cn, tx,
            "SELECT EXISTS(SELECT 1 FROM ra_integracion_raiz WHERE lote_id=@lote AND (intento_activo_id IS NOT NULL OR estado='CREANDO' OR (estado='INCIERTO' AND identidad_expediente_doc IS NULL)))" &
            " OR EXISTS(SELECT 1 FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE r.lote_id=@lote AND (a.estado_recepcion IN ('RECIBIENDO','INCIERTO') OR a.estado_efecto='EN_CURSO' OR ((a.estado_efecto='INCIERTO' OR a.intento_activo_id IS NOT NULL) AND NOT EXISTS(SELECT 1 FROM ra_integracion_intento i WHERE i.intento_id=a.intento_activo_id AND i.lote_id=r.lote_id AND i.raiz_id=a.raiz_id AND i.archivo_id=a.archivo_id AND i.fase='ALMACENAR' AND i.estado='INCIERTO')))) AS bloqueo", New Object() {"@lote", IdOperacion(loteId)})
        If anomalos.Rows.Count <> 1 OrElse Convert.ToBoolean(anomalos.Rows(0)("bloqueo"), CultureInfo.InvariantCulture) Then vista.Motivo = "CLAIM_O_CREACION_NO_ACREDITADOS"
        If vista.Exclusiones.Select(Function(e) e.Operacion.Archivo.ArchivoId).Distinct(StringComparer.Ordinal).Count() <> vista.Exclusiones.Count OrElse vista.Exclusiones.Select(Function(e) e.Operacion.Intento.Resultado.InventarioId).Distinct(StringComparer.Ordinal).Count() <> vista.Exclusiones.Count OrElse vista.Exclusiones.Select(Function(e) e.Operacion.Intento.Resultado.GabineteId & ":" & e.Operacion.Intento.Resultado.DocumentoId).Distinct(StringComparer.Ordinal).Count() <> vista.Exclusiones.Count Then vista.Motivo = "IDENTIDADES_NO_INDEPENDIENTES"
        Return vista
    End Function

    Private Shared Function CargarContinuidadSegura(cn As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, solicitud As ConsultarContinuidadSeguraSolicitud) As VistaContinuidadSeguraImportacion
        Dim vista = CargarSeguridadContinuidad(cn, tx, contexto, solicitud.loteId)
        vista.Pagina = solicitud.pagina : vista.TamanoPagina = solicitud.tamanoPagina
        vista.ArchivoId = solicitud.archivoId
        If vista.Motivo IsNot Nothing Then Return vista
        Dim parametros As New List(Of Object) From {"@lote", IdOperacion(solicitud.loteId), "@maximo", solicitud.tamanoPagina + 1, "@desde", (CLng(solicitud.pagina) - 1L) * solicitud.tamanoPagina}
        Dim filtro = " AND a.estado_efecto='NO_INICIADO'"
        If solicitud.archivoId IsNot Nothing Then
            filtro = " AND a.archivo_id=@archivo" : parametros.AddRange(New Object() {"@archivo", IdOperacion(solicitud.archivoId)})
        End If
        Dim filas = LeerTablaConsulta(cn, tx, "SELECT a.archivo_id,a.raiz_id FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE r.lote_id=@lote" & filtro & " ORDER BY a.raiz_id,a.archivo_id LIMIT @maximo OFFSET @desde", parametros.ToArray())
        vista.HayMas = filas.Rows.Count > solicitud.tamanoPagina
        For Each fila In filas.Rows.Cast(Of DataRow)().Take(solicitud.tamanoPagina)
            Dim raiz = CargarRaizControl(cn, tx, solicitud.loteId, Texto(fila, "raiz_id")), archivo = CargarArchivoRecepcion(cn, tx, contexto, solicitud.loteId, Texto(fila, "archivo_id"), True)
            Dim recurso As New RecursoContinuidadSeguraResultado With {.archivoId = archivo.ArchivoId, .raizId = raiz.RaizId, .revisionArchivo = archivo.Revision, .revisionRaiz = raiz.Revision}
            If archivo.EstadoEfecto <> "NO_INICIADO" OrElse archivo.IntentoActivoId IsNot Nothing Then
                recurso.motivo = "CONSERVAR_EFECTO_O_INTENTO"
            ElseIf archivo.EstadoRecepcion <> "RECIBIDO" OrElse (archivo.Resultado IsNot Nothing AndAlso Not ControlArchivoIndependienteImportacion.EsNoDisponible(archivo.Resultado)) Then
                recurso.motivo = "RECEPCION_NO_ELEGIBLE"
            Else
                Try
                    VerificarArchivoFocal(cn, tx, vista.Lote, raiz, archivo)
                    CompletarNombreArchivo(cn, tx, contexto, solicitud.loteId, archivo)
                    recurso.motivo = MotivoRecursoContinuidad(vista.Lote, raiz, archivo)
                Catch ex As PerfilImportacionException
                    recurso.motivo = "PROCEDENCIA_O_CREACION_NO_ACREDITADAS"
                End Try
            End If
            recurso.elegible = recurso.motivo Is Nothing : vista.Recursos.Add(recurso)
        Next
        Return vista
    End Function

    Friend Shared Function MotivoRecursoContinuidad(lote As LoteImportacionCarpetas, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas) As String
        If lote Is Nothing OrElse lote.ControlArchivos Is Nothing OrElse raiz Is Nothing OrElse archivo Is Nothing OrElse Not archivo.ProcedenciaVerificada OrElse raiz.LoteId <> lote.LoteId OrElse archivo.RaizId <> raiz.RaizId Then Return "PROCEDENCIA_NO_ACREDITADA"
        If Not {"EN_CURSO", "PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(lote.Estado) OrElse Not {"EXPEDIENTE_CONFIRMADO", "PARCIAL", "INCIERTO"}.Contains(raiz.Estado) OrElse raiz.IntentoActivoId IsNot Nothing OrElse raiz.IdentidadExpediente Is Nothing Then Return "CREACION_NO_ACREDITADA"
        If archivo.EstadoRecepcion <> "RECIBIDO" OrElse archivo.EstadoEfecto <> "NO_INICIADO" OrElse archivo.IntentoActivoId IsNot Nothing OrElse (archivo.Resultado IsNot Nothing AndAlso Not ControlArchivoIndependienteImportacion.EsNoDisponible(archivo.Resultado)) Then Return "RECURSO_NO_ELEGIBLE"
        If Not CorreccionNombreImportacion.RevisionValida(archivo.Revision) OrElse Not CorreccionNombreImportacion.RevisionValida(raiz.Revision) OrElse archivo.BytesPrevistos <> archivo.BytesRecibidos Then Return "REVISION_O_RECEPCION_NO_ACREDITADAS"
        Return Nothing
    End Function

    Friend Function HistorialContinuidad(contexto As ContextoImportacionCarpetas, loteId As String, clave As String, Optional solicitudHash As String = Nothing, Optional reautorizar As Action(Of ConfiguracionPerfilImportacion) = Nothing) As ContinuidadSeguraOperacionResultado
        AutorizarOperacion(contexto) : IdOperacion(loteId)
        If Not ContinuidadSeguraImportacion.ClaveValida(clave) Then Throw SolicitudInvalida()
        Return Operar(Function(cn, tx)
                          Dim lote = BloquearLoteRecepcion(cn, tx, contexto, loteId)
                          If reautorizar IsNot Nothing Then reautorizar(lote.Snapshot.Configuracion)
                          Dim auditoria = LeerHistorialContinuidad(cn, tx, lote, clave, solicitudHash)
                          Return If(auditoria Is Nothing, Nothing, ContinuidadSeguraImportacion.Proyectar(auditoria, True))
                      End Function)
    End Function

    Private Shared Function LeerHistorialContinuidad(cn As MySqlConnection, tx As MySqlTransaction, lote As LoteImportacionCarpetas, clave As String, solicitudHash As String) As AuditoriaContinuidadSeguraImportacion
        Dim filtro = "%" & ChrW(34) & "ClaveOperacion" & ChrW(34) & ":" & ChrW(34) & clave & ChrW(34) & "%"
        Dim filas = LeerTablaConsulta(cn, tx, "SELECT codigo,detalle_doc FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='LOTE' AND recurso_id=@lote AND intento_id IS NULL AND accion=@accion AND actor_ref=@actor AND detalle_doc LIKE @filtro ORDER BY evento_id LIMIT 2", New Object() {"@lote", IdOperacion(lote.LoteId), "@accion", ContinuidadSeguraImportacion.Accion, "@actor", lote.Contexto.UsuarioRef, "@filtro", filtro})
        If filas.Rows.Count = 0 Then Return Nothing
        If filas.Rows.Count <> 1 OrElse Texto(filas.Rows(0), "codigo") <> ContinuidadSeguraImportacion.Codigo Then Throw ConflictoOperacion()
        Dim a = ContinuidadSeguraImportacion.LeerAuditoria(Texto(filas.Rows(0), "detalle_doc"), lote)
        If a.ClaveOperacion <> clave OrElse a.RevisionNueva > lote.Revision Then Throw ConflictoOperacion()
        If solicitudHash IsNot Nothing AndAlso a.SolicitudHash <> solicitudHash Then Throw ContinuidadSeguraImportacion.Fallo("OPERACION_REUTILIZADA")
        Return a
    End Function

    Friend Function GuardarContinuidadSegura(contexto As ContextoImportacionCarpetas, esperada As VistaContinuidadSeguraImportacion, solicitud As ContinuarPendientesSegurosSolicitud, hash As String, pruebas As List(Of String), reautorizar As Action) As ContinuidadSeguraOperacionResultado
        AutorizarOperacion(contexto)
        Return Operar(Function(cn, tx)
                          Dim lote = BloquearLoteRecepcion(cn, tx, contexto, solicitud.loteId), historial = LeerHistorialContinuidad(cn, tx, lote, solicitud.claveOperacion, hash)
                          reautorizar()
                          If historial IsNot Nothing Then Return ContinuidadSeguraImportacion.Proyectar(historial, True)
                          Dim actual = CargarContinuidadSegura(cn, tx, contexto, solicitud)
                          reautorizar()
                          Return PersistirContinuidadSegura(esperada, actual, solicitud, hash, pruebas, Ahora(),
                              Function(sql, p)
                                  Using cmd = ComandoOperacion(cn, tx, sql, p)
                                      Return cmd.ExecuteNonQuery()
                                  End Using
                              End Function)
                      End Function)
    End Function

    Friend Shared Function PersistirContinuidadSegura(esperada As VistaContinuidadSeguraImportacion, actual As VistaContinuidadSeguraImportacion, solicitud As ContinuarPendientesSegurosSolicitud, hash As String, pruebas As List(Of String), instante As DateTime, ejecutar As Func(Of String, Object(), Integer)) As ContinuidadSeguraOperacionResultado
        ContinuidadSeguraImportacion.ValidarConsulta(solicitud)
        If esperada Is Nothing OrElse actual Is Nothing OrElse ejecutar Is Nothing OrElse Not ContinuidadSeguraImportacion.ClaveValida(solicitud.claveOperacion) OrElse ContinuidadSeguraImportacion.Motivo(actual) IsNot Nothing OrElse actual.Lote.Revision <> solicitud.revisionEsperada OrElse actual.Lote.LoteId <> solicitud.loteId OrElse ContinuidadSeguraImportacion.Huella(actual) <> ContinuidadSeguraImportacion.Huella(esperada) OrElse pruebas Is Nothing OrElse pruebas.Count <> actual.Exclusiones.Count Then Throw ConflictoOperacion()
        Dim l = actual.Lote, a As New AuditoriaContinuidadSeguraImportacion With {.LoteId = l.LoteId, .ClaveOperacion = solicitud.claveOperacion, .SolicitudHash = hash, .ContextoHash = CorreccionNombreImportacion.Huella(l.Contexto), .VistaHash = ContinuidadSeguraImportacion.Huella(actual), .RevisionAnterior = l.Revision, .RevisionNueva = l.Revision + 1UI, .Estado = l.Estado, .Excluidos = actual.Exclusiones.Select(Function(e) e.Operacion.Archivo.ArchivoId).ToList(), .PruebasActuales = pruebas.ToList()}
        For Each exclusion In actual.Exclusiones
            ClasificarRetornoInciertoContinuidad(exclusion)
        Next
        Dim detalle = PerfilImportacionJson.Escribir(a)
        ContinuidadSeguraImportacion.LeerAuditoria(detalle, l)
        UnaFila(ejecutar("UPDATE ra_integracion_lote SET detencion_solicitada=0,revision=revision+1,actualizado_utc=@ahora WHERE lote_id=@lote AND revision=@revision AND estado=@estado AND detencion_solicitada=1", New Object() {"@ahora", instante, "@lote", IdOperacion(l.LoteId), "@revision", l.Revision, "@estado", l.Estado}))
        UnaFila(ejecutar("INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,NULL,'LOTE',@lote,@accion,@codigo,@actor,@ahora,@detalle)", New Object() {"@lote", IdOperacion(l.LoteId), "@accion", ContinuidadSeguraImportacion.Accion, "@codigo", ContinuidadSeguraImportacion.Codigo, "@actor", l.Contexto.UsuarioRef, "@ahora", instante, "@detalle", detalle}))
        Return ContinuidadSeguraImportacion.Proyectar(a, False)
    End Function
    'No confirma el documento ni resuelve incertidumbre: identifica únicamente
    'un retorno V2 íntegro para solicitar después una exclusión física actual.
    Friend Shared Function ClasificarRetornoInciertoContinuidad(vista As VistaRecuperacionDocumentoV2Importacion) As DocumentoAlmacenamientoV2Importacion
        Return ClasificarRetornoIncierto(vista, False)
    End Function
    Friend Shared Function ClasificarRetornoInciertoRestauracion(vista As VistaRecuperacionDocumentoV2Importacion) As DocumentoAlmacenamientoV2Importacion
        Return ClasificarRetornoIncierto(vista, True)
    End Function
    Private Shared Function RechazoRetornoIncierto(restauracion As Boolean, codigo As String) As PerfilImportacionException
        Return If(restauracion, RestauracionDocumentoImportacion.Fallo(codigo), ConflictoOperacion())
    End Function
    Private Shared Function ClasificarRetornoIncierto(vista As VistaRecuperacionDocumentoV2Importacion, restauracion As Boolean) As DocumentoAlmacenamientoV2Importacion
        If vista Is Nothing OrElse vista.Operacion Is Nothing OrElse Not vista.CreacionVerificada Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_CREACION_NO_ACREDITADA")
        Dim o = vista.Operacion, l = o.Lote, r = o.Raiz, a = o.Archivo, i = o.Intento
        CoordinadorImportacionCarpetas.ValidarVistaRecuperacionV2(vista, l.Contexto, l.LoteId, i.IntentoId)
        If l.ControlArchivos Is Nothing OrElse Not a.ProcedenciaVerificada Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_CONTROL_NO_ACREDITADO")
        If Not {"EN_CURSO", "PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(l.Estado) OrElse Not {"EXPEDIENTE_CONFIRMADO", "PARCIAL", "INCIERTO"}.Contains(r.Estado) OrElse r.IntentoActivoId IsNot Nothing Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_ESTADO_NO_ADMITIDO")
        If i.Estado <> "INCIERTO" OrElse i.Fase <> "ALMACENAR" OrElse i.EjecutorRef <> "WEB_DOCUMENTO" OrElse i.FinUtc IsNot Nothing OrElse i.EsNuevaReserva OrElse String.IsNullOrEmpty(i.TokenReclamacion) OrElse a.EstadoEfecto <> "INCIERTO" OrElse a.IntentoActivoId <> i.IntentoId Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_INTENTO_NO_ACREDITADO")
        If a.EstadoRecepcion <> "RECIBIDO" OrElse Not a.ValoresEfectivosFijados OrElse a.BytesRecibidos <> a.BytesPrevistos OrElse i.Resultado Is Nothing OrElse a.Resultado Is Nothing Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_RECEPCION_NO_ACREDITADA")
        Dim resultado = i.Resultado
        If resultado.Estado <> "INCIERTO" OrElse o.Evidencia <> PerfilImportacionJson.Escribir(resultado) OrElse PerfilImportacionJson.Escribir(a.Resultado) <> o.Evidencia OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.DocumentoId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.InventarioId) Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_RESULTADO_NO_COINCIDE")
        Dim retornos = o.Diario.Rows.Cast(Of DataRow)().Where(Function(f) Texto(f, "accion") = RetornoV2).ToArray()
        If retornos.Length <> 1 Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_DIARIO_NO_ACREDITADO")
        Dim documento = DocumentosAlmacenamientoV2Importacion.Leer(Texto(retornos(0), "detalle_doc"))
        'La reparación acredita después las filas y el PDF existentes; no
        'requiere que el retorno ya haya confirmado unos metadatos discrepantes.
        'La continuidad conserva su requisito anterior de retorno confirmado.
        Dim estadoRetornoAdmitido = documento.Retorno.Estado = "CONFIRMADO" OrElse (restauracion AndAlso documento.Retorno.Estado = "INCIERTO")
        If documento.Fase <> "RETORNO_OBSERVADO" OrElse Not estadoRetornoAdmitido OrElse documento.Retorno.DocumentoId <> resultado.DocumentoId OrElse documento.Retorno.InventarioId <> resultado.InventarioId Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_DOCUMENTO_NO_COINCIDE")
        Try
            If Not ValidarDiarioDocumentoV2(o, documento, resultado).SequenceEqual(New Integer() {1, 1, 1, 1, 1}) Then Throw ConflictoOperacion()
        Catch ex As PerfilImportacionException When ex.Codigo = "CONFLICTO_REVISION"
            Throw RechazoRetornoIncierto(restauracion, "RETORNO_DIARIO_NO_ACREDITADO")
        End Try
        Dim inicio = documento.Inicio, c = l.Contexto
        If inicio.IntentoId <> i.IntentoId OrElse inicio.LoteId <> l.LoteId OrElse inicio.RaizId <> r.RaizId OrElse inicio.ArchivoId <> a.ArchivoId OrElse inicio.SolicitudHash <> i.SolicitudHash OrElse inicio.UsuarioRef <> c.UsuarioRef OrElse inicio.AmbitoRef <> c.AmbitoRef OrElse inicio.NivelRef <> c.NivelRef OrElse inicio.ContextoHash <> HuellaContenidoRecuperacionV2(New With {c.UsuarioRef, c.AmbitoRef, c.NivelRef, c.RutaCanonica, c.SelloDestino}) OrElse inicio.SnapshotHash <> l.Snapshot.Huella Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_CONTEXTO_NO_COINCIDE")
        If r.IdentidadExpediente Is Nothing OrElse inicio.ExpedienteId <> r.IdentidadExpediente.ExpedienteId OrElse inicio.RelacionNivelId <> r.IdentidadExpediente.RelacionNivelId OrElse inicio.OrigenGabinete <> l.Snapshot.Configuracion.OrigenGabinete OrElse inicio.GabineteId <> l.Snapshot.Configuracion.GabineteId.Value.ToString(CultureInfo.InvariantCulture) OrElse PerfilImportacionJson.Escribir(resultado.Expediente) <> PerfilImportacionJson.Escribir(r.IdentidadExpediente) OrElse resultado.OrigenGabinete <> inicio.OrigenGabinete OrElse resultado.GabineteId <> inicio.GabineteId Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_EXPEDIENTE_NO_COINCIDE")
        If inicio.RecepcionHash <> HuellaContenidoRecuperacionV2(New With {a.StagingRef, a.BytesRecibidos, a.ContenidoHash}) OrElse inicio.Original.ContenidoHash <> a.ContenidoHash OrElse inicio.Original.Bytes <> a.BytesRecibidos Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_ORIGINAL_NO_COINCIDE")
        If inicio.ValoresHash <> HuellaContenidoRecuperacionV2(ProyeccionValoresAlmacenamientoImportacion.Valores(a)) OrElse inicio.ValoresHash <> HuellaContenidoRecuperacionV2(resultado.ValoresEfectivos) Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_VALORES_NO_COINCIDEN")
        If inicio.RevisionLote >= l.Revision OrElse documento.Autorizacion.RevisionLote >= l.Revision OrElse inicio.RevisionRaiz > r.Revision OrElse inicio.RevisionArchivo >= a.Revision Then Throw RechazoRetornoIncierto(restauracion, "RETORNO_REVISIONES_NO_COINCIDEN")
        Return documento
    End Function
End Class
