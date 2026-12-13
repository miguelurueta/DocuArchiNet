Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Friend Function ConsultarRestauracionDocumento(contexto As ContextoImportacionCarpetas, loteId As String, intentoId As String, conexionDA As String, autorizar As Action(Of ConfiguracionPerfilImportacion)) As VistaRestauracionDocumentoImportacion
        AutorizarOperacion(contexto) : IdOperacion(loteId) : IdOperacion(intentoId)
        Return Operar(Function(cn, tx) CargarRestauracionDocumento(cn, tx, contexto, loteId, intentoId, _conexion, conexionDA, autorizar))
    End Function
    Private Shared Function CargarRestauracionDocumento(cn As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, intentoId As String, conexionRA As String, conexionDA As String, autorizar As Action(Of ConfiguracionPerfilImportacion)) As VistaRestauracionDocumentoImportacion
        Dim control = CargarVistaReconciliacion(cn, tx, contexto, loteId, intentoId)
        autorizar(control.Lote.Snapshot.Configuracion)
        If control.Archivo Is Nothing OrElse Not CoordinadorImportacionCarpetas.PuedeReconciliar(control) Then Throw RestauracionDocumentoImportacion.Fallo("OPERACION_NO_PERMITIDA")
        'Orden estable: lote, raíz, archivo y, después, intento. Los lectores
        'nativos previos comparten el mutex de lote, también entre procesos.
        Dim intento = LeerTablaConsulta(cn, tx, "SELECT intento_id FROM ra_integracion_intento WHERE lote_id=@lote AND raiz_id=@raiz AND archivo_id=@archivo AND intento_id=@intento LIMIT 2 FOR UPDATE", New Object() {"@lote", IdOperacion(loteId), "@raiz", IdOperacion(control.Raiz.RaizId), "@archivo", IdOperacion(control.Archivo.ArchivoId), "@intento", IdOperacion(intentoId)})
        If intento.Rows.Count <> 1 Then Throw ConflictoOperacion()
        Dim protocolo = CargarRecuperacionDocumentoV2(cn, tx, contexto, loteId, intentoId)
        ClasificarRetornoInciertoRestauracion(protocolo)
        Dim v As New VistaRestauracionDocumentoImportacion With {.Control = control, .Protocolo = protocolo}
        Dim consultar As Func(Of String, String, Object(), DataTable) = Function(cadena, sql, p)
                                                                         If cadena <> conexionRA AndAlso cadena <> conexionDA Then Throw AccesoDenegado()
                                                                         Return LeerTablaConsulta(cn, tx, sql, p)
                                                                     End Function
        'Todos los catálogos y la comparación usan esta misma cn/tx. Antes
        'de tocar filas DA se exige igualdad de servidor/puerto/base explícita.
        Dim ra As New MySqlConnectionStringBuilder(conexionRA), da As New MySqlConnectionStringBuilder(conexionDA)
        If Not String.Equals(ra.Server.Trim(), da.Server.Trim(), StringComparison.OrdinalIgnoreCase) OrElse ra.Port <> da.Port OrElse ra.Database <> da.Database Then Throw RestauracionDocumentoImportacion.Fallo("ORIGEN_NO_VERIFICABLE")
        Dim catalogos As New PerfilImportacionCatalogAdapter(conexionRA, conexionDA, consultar)
        Dim comando = RestauracionDocumentoImportacion.Comando(v)
        v.Datos = catalogos.PrepararDatosAlmacenamiento(comando)
        Dim r = control.Intento.Resultado
        Dim patron = "%" & ChrW(34) & "InventarioId" & ChrW(34) & ":" & ChrW(34) & r.InventarioId & ChrW(34) & "%"
        Dim compartidos = LeerTablaConsulta(cn, tx, "SELECT a.archivo_id FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE r.lote_id=@lote AND a.archivo_id<>@archivo AND a.resultado_doc LIKE @inventarioReferencia LIMIT 1 FOR UPDATE", New Object() {"@lote", IdOperacion(loteId), "@archivo", IdOperacion(control.Archivo.ArchivoId), "@inventarioReferencia", patron})
        If compartidos.Rows.Count <> 0 Then Throw RestauracionDocumentoImportacion.Fallo("IDENTIDAD_DOCUMENTAL_COMPARTIDA")
        v.RutaDocumento = LeerRutaRestauracionDocumento(control, v.Datos, Function(sql, parametros) LeerTablaConsulta(cn, tx, sql, parametros))
        v.Revision = catalogos.RevisarAlmacenamiento(comando, v.Datos, r)
        v.Capacidad = catalogos.ConsultarCapacidadRevision(comando, v.Datos, v.Revision)
        Return v
    End Function
    Friend Shared Function LeerRutaRestauracionDocumento(control As VistaReconciliacionImportacion, datos As DatosAlmacenamientoImportacion, consultar As Func(Of String, Object(), DataTable)) As String
        Dim r = control.Intento.Resultado, c = control.Lote.Contexto
        Dim ids As Object() = {"@inventario", IdOperacion(r.InventarioId), "@documento", IdOperacion(r.DocumentoId), "@empresa", IdOperacion(c.AmbitoRef), "@usuario", IdOperacion(c.UsuarioRef), "@expediente", IdOperacion(control.Raiz.IdentidadExpediente.ExpedienteId), "@gabineteNombre", datos.GabineteNombre}
        'Inventario → gabinete → índice. No se recupera una ruta del visor,
        'de un nombre coincidente, de HTTP o de una carpeta temporal.
        Dim inventario = consultar("SELECT ID_REGISTRO_PRODUCION_DOCUMENTAL FROM registro_producion_documental WHERE ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario AND ID_DOCUMENTO_DOCUARCHI_ALMACEN=@documento AND ID_EMPRESA_DOCUMENTO=@empresa AND ID_USUARIO_GESTION=@usuario AND EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=@expediente AND NOMBRE_GABINETE=@gabineteNombre LIMIT 2 FOR UPDATE", ids)
        If inventario.Rows.Count <> 1 Then Throw RestauracionDocumentoImportacion.Fallo("RESTAURACION_INVENTARIO_NO_UNICO")
        Dim gabinete = consultar("SELECT ID,DISC,IDEX,DBT FROM `" & datos.GabineteNombre & "` WHERE ID=@documento AND ID_INVENTARIO_DOCUMENTAL=@inventario AND ID_EXPEDIENTE=@expediente AND ID_USUARIO_GESTION=@usuario LIMIT 2 FOR UPDATE", ids)
        If gabinete.Rows.Count <> 1 OrElse Not {"DISC", "IDEX", "DBT"}.All(Function(col) gabinete.Columns.Contains(col) AndAlso Not gabinete.Rows(0).IsNull(col)) Then Throw RestauracionDocumentoImportacion.Fallo("RESTAURACION_GABINETE_NO_UNICO")
        If Convert.ToString(gabinete.Rows(0)("DBT"), CultureInfo.InvariantCulture) <> datos.TipoArchivoId Then Throw RestauracionDocumentoImportacion.Fallo("RESTAURACION_DIRECCION_NO_ACREDITADA")
        Dim indice = consultar("SELECT registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL FROM ra_cert_indice_expediente WHERE registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario AND expediente_archivo_ID_EXPEDIENTE=@expediente LIMIT 2 FOR UPDATE", ids)
        If indice.Rows.Count <> 1 Then Throw RestauracionDocumentoImportacion.Fallo("RESTAURACION_INDICE_NO_UNICO")
        'La ubicación del lector nativo se deriva de SYSTEM1RUT y DISC/IDEX.
        'La ruta histórica del índice puede contener escapes de SQL antiguos.
        Dim ubicacion = consultar("SELECT ruta_gabi FROM SYSTEM1RUT WHERE gabinete=@gabineteNombre AND tipo_rut=1 AND Est_rut=1 LIMIT 2 FOR UPDATE", ids)
        If ubicacion.Rows.Count <> 1 OrElse Not ubicacion.Columns.Contains("ruta_gabi") OrElse ubicacion.Rows(0).IsNull("ruta_gabi") Then Throw RestauracionDocumentoImportacion.Fallo("RESTAURACION_RUTA_NO_UNICA")
        Return AlmacenStagingImportacion.ConstruirRutaDocumentoGabinete(CStr(ubicacion.Rows(0)("ruta_gabi")), datos.GabineteNombre, Convert.ToString(gabinete.Rows(0)("DISC"), CultureInfo.InvariantCulture), Convert.ToString(gabinete.Rows(0)("IDEX"), CultureInfo.InvariantCulture), r.DocumentoId)
    End Function
    Friend Function HistorialRestauracionDocumento(contexto As ContextoImportacionCarpetas, loteId As String, clave As String, hash As String, autorizar As Action(Of ConfiguracionPerfilImportacion)) As RestauracionDocumentoOperacionResultado
        AutorizarOperacion(contexto) : IdOperacion(loteId)
        If Not ContinuidadSeguraImportacion.ClaveValida(clave) Then Throw SolicitudInvalida()
        Return Operar(Function(cn, tx)
                          Dim lote = BloquearLoteRecepcion(cn, tx, contexto, loteId)
                          autorizar(lote.Snapshot.Configuracion)
                          Dim a = LeerHistorialRestauracion(cn, tx, lote, clave, hash)
                          Return If(a Is Nothing, Nothing, RestauracionDocumentoImportacion.Proyectar(a, True))
                      End Function)
    End Function
    Private Shared Function LeerHistorialRestauracion(cn As MySqlConnection, tx As MySqlTransaction, lote As LoteImportacionCarpetas, clave As String, hash As String) As AuditoriaRestauracionDocumentoImportacion
        Dim filtro = "%" & ChrW(34) & "ClaveOperacion" & ChrW(34) & ":" & ChrW(34) & clave & ChrW(34) & "%"
        Dim filas = LeerTablaConsulta(cn, tx, "SELECT codigo,detalle_doc,recurso_id,intento_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND accion=@accion AND actor_ref=@actor AND detalle_doc LIKE @filtro ORDER BY evento_id LIMIT 2", New Object() {"@lote", IdOperacion(lote.LoteId), "@accion", RestauracionDocumentoImportacion.Accion, "@actor", lote.Contexto.UsuarioRef, "@filtro", filtro})
        If filas.Rows.Count = 0 Then Return Nothing
        If filas.Rows.Count <> 1 OrElse Texto(filas.Rows(0), "codigo") <> RestauracionDocumentoImportacion.Codigo Then Throw ConflictoOperacion()
        Dim a = RestauracionDocumentoImportacion.LeerAuditoria(Texto(filas.Rows(0), "detalle_doc"), lote)
        If a.ClaveOperacion <> clave OrElse a.ArchivoId <> Texto(filas.Rows(0), "recurso_id") OrElse a.IntentoId <> Texto(filas.Rows(0), "intento_id") OrElse a.RevisionLoteNueva > lote.Revision OrElse a.SnapshotHash <> lote.Snapshot.Huella Then Throw ConflictoOperacion()
        If hash IsNot Nothing AndAlso a.SolicitudHash <> hash Then Throw RestauracionDocumentoImportacion.Fallo("OPERACION_REUTILIZADA")
        Return a
    End Function
    Friend Function GuardarRestauracionDocumento(contexto As ContextoImportacionCarpetas, esperada As VistaRestauracionDocumentoImportacion, s As RestaurarMetadatosDocumentoSolicitud, hash As String, guarda As IGuardiaRestauracionDocumentoImportacion, reautorizar As Action, conexionDA As String) As RestauracionDocumentoOperacionResultado
        AutorizarOperacion(contexto)
        Return Operar(Function(cn, tx)
                          Dim lote = BloquearLoteRecepcion(cn, tx, contexto, s.loteId)
                          reautorizar()
                          Dim anterior = LeerHistorialRestauracion(cn, tx, lote, s.claveOperacion, hash)
                          If anterior IsNot Nothing Then Return RestauracionDocumentoImportacion.Proyectar(anterior, True)
                          Dim actual = CargarRestauracionDocumento(cn, tx, contexto, s.loteId, s.intentoId, _conexion, conexionDA, Sub(cfg) reautorizar())
                          Dim catalogos As New PerfilImportacionCatalogAdapter(_conexion, conexionDA, Function(cadena, sql, p) LeerTablaConsulta(cn, tx, sql, p))
                          Dim instante = Ahora()
                          Dim ejecutar As Func(Of String, Object(), Integer) = Function(sql, p)
                                                                                 Using cmd = ComandoOperacion(cn, tx, sql, p)
                                                                                     Return cmd.ExecuteNonQuery()
                                                                                 End Using
                                                                             End Function
                          Return PersistirRestauracionDocumento(esperada, actual, s, hash, guarda, instante, ejecutar,
                              Function() catalogos.RevisarAlmacenamiento(RestauracionDocumentoImportacion.Comando(actual), actual.Datos, actual.Control.Intento.Resultado),
                              Sub(normal)
                                  PersistirReconciliacion(actual.Control, actual.Control, normal, instante, ejecutar, Sub(r) RegistrarEventoControl(cn, tx, contexto, s.loteId, "ARCHIVO", actual.Control.Archivo.ArchivoId, s.intentoId, "RECONCILIAR_RESULTADO", r.Codigo, instante, r))
                              End Sub,
                              Sub() ConsolidarEnTransaccion(cn, tx, contexto, s.loteId, instante), reautorizar)
                      End Function)
    End Function
    Friend Shared Function PersistirRestauracionDocumento(esperada As VistaRestauracionDocumentoImportacion, actual As VistaRestauracionDocumentoImportacion, s As RestaurarMetadatosDocumentoSolicitud, hash As String, guarda As IGuardiaRestauracionDocumentoImportacion, instante As DateTime, ejecutar As Func(Of String, Object(), Integer), verificar As Func(Of RevisionDocumentoImportacion), confirmar As Action(Of ResultadoEfectoImportacion), consolidar As Action, reautorizar As Action) As RestauracionDocumentoOperacionResultado
        RestauracionDocumentoImportacion.ValidarSolicitud(s)
        If esperada Is Nothing OrElse actual Is Nothing OrElse guarda Is Nothing OrElse ejecutar Is Nothing OrElse verificar Is Nothing OrElse confirmar Is Nothing OrElse consolidar Is Nothing OrElse reautorizar Is Nothing OrElse Not ContinuidadSeguraImportacion.ClaveValida(s.claveOperacion) OrElse RestauracionDocumentoImportacion.Motivo(actual) IsNot Nothing OrElse actual.Control.Lote.LoteId <> s.loteId OrElse actual.Control.Intento.IntentoId <> s.intentoId OrElse actual.Control.Lote.Revision <> s.revisionEsperada OrElse RestauracionDocumentoImportacion.Huella(esperada) <> RestauracionDocumentoImportacion.Huella(actual) Then Throw ConflictoOperacion()
        ClasificarRetornoInciertoRestauracion(actual.Protocolo)
        RestauracionDocumentoImportacion.ValidarVinculo(actual)
        RestauracionDocumentoImportacion.Comando(actual).ValidarDatos(actual.Datos)
        guarda.Validar() : reautorizar()
        Dim c = actual.Control, r = c.Intento.Resultado, normal = ResultadoConfirmadoReconciliacion(c)
        Dim a As New AuditoriaRestauracionDocumentoImportacion With {.LoteId = c.Lote.LoteId, .RaizId = c.Raiz.RaizId, .ArchivoId = c.Archivo.ArchivoId, .IntentoId = c.Intento.IntentoId, .DocumentoId = r.DocumentoId, .InventarioId = r.InventarioId, .ClaveOperacion = s.claveOperacion, .ContextoHash = CorreccionNombreImportacion.Huella(c.Lote.Contexto), .SolicitudHash = hash, .VistaHash = RestauracionDocumentoImportacion.Huella(actual), .PruebaHash = guarda.PruebaHash, .EsquemaHash = actual.Capacidad.Huella, .SnapshotHash = c.Lote.Snapshot.Huella, .ResultadoHash = CorreccionNombreImportacion.Huella(normal), .ObjetivoListadoHash = If(c.Archivo.ObjetivoNombreListado Is Nothing, Nothing, c.Archivo.ObjetivoNombreListado.Huella), .RevisionLoteAnterior = c.Lote.Revision, .RevisionArchivoAnterior = c.Archivo.Revision, .RevisionLoteNueva = c.Lote.Revision + 1UI, .RevisionArchivoNueva = c.Archivo.Revision + 1UI}
        For Each cambio In actual.Revision.Diferencias
            a.Cambios.Add(New DiferenciaRevisionDocumentoImportacion With {.clave = cambio.Clave, .campo = cambio.Campo, .actual = cambio.Actual, .esperado = cambio.Esperado})
        Next
        Dim detalle = PerfilImportacionJson.Escribir(a)
        RestauracionDocumentoImportacion.LeerAuditoria(detalle, c.Lote)
        For Each cambio In a.Cambios
            AplicarTextoRestauracion(actual, cambio, ejecutar)
        Next
        Dim comprobacion = verificar()
        If comprobacion Is Nothing OrElse Not comprobacion.Coincide Then Throw RestauracionDocumentoImportacion.Fallo("VERIFICACION_DOCUMENTAL_NO_COINCIDE")
        guarda.Validar() : reautorizar()
        confirmar(normal)
        UnaFila(ejecutar("INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,@intento,'ARCHIVO',@archivo,@accion,@codigo,@actor,@ahora,@detalle)", New Object() {"@lote", IdOperacion(a.LoteId), "@intento", IdOperacion(a.IntentoId), "@archivo", IdOperacion(a.ArchivoId), "@accion", RestauracionDocumentoImportacion.Accion, "@codigo", RestauracionDocumentoImportacion.Codigo, "@actor", c.Lote.Contexto.UsuarioRef, "@ahora", instante, "@detalle", detalle}))
        consolidar()
        guarda.Validar() : reautorizar()
        Return RestauracionDocumentoImportacion.Proyectar(a, False)
    End Function
    Private Shared Sub AplicarTextoRestauracion(v As VistaRestauracionDocumentoImportacion, cambio As DiferenciaRevisionDocumentoImportacion, ejecutar As Func(Of String, Object(), Integer))
        Dim c = v.Control, r = c.Intento.Resultado, tabla As String, columna As String, filtro As String
        Select Case cambio.clave
            Case "nombre_indice"
                tabla = "ra_cert_indice_expediente" : columna = "segundo_nombre"
                filtro = "registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario AND expediente_archivo_ID_EXPEDIENTE=@expediente"
            Case "segundo_nombre"
                tabla = "registro_producion_documental" : columna = "SEGUNDO_NOMBRE_DOCUMENTO"
                filtro = "ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario AND ID_DOCUMENTO_DOCUARCHI_ALMACEN=@documento AND ID_EMPRESA_DOCUMENTO=@empresa AND ID_USUARIO_GESTION=@usuario AND EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=@expediente AND NOMBRE_GABINETE=@gabineteNombre"
            Case "nombre"
                RestauracionDocumentoImportacion.Comando(v).ValidarDatos(v.Datos)
                tabla = "`" & v.Datos.GabineteNombre & "`" : columna = "NOMBRE"
                filtro = "ID=@documento AND ID_INVENTARIO_DOCUMENTAL=@inventario AND ID_EXPEDIENTE=@expediente AND ID_USUARIO_GESTION=@usuario"
            Case Else : Throw ConflictoOperacion()
        End Select
        Dim sql = "UPDATE " & tabla & " SET " & columna & "=@nuevo WHERE " & filtro & " AND (CAST(CONVERT(" & columna & " USING utf8) AS BINARY) <=> CAST(CONVERT(@anterior USING utf8) AS BINARY))"
        UnaFila(ejecutar(sql, New Object() {"@inventario", IdOperacion(r.InventarioId), "@documento", IdOperacion(r.DocumentoId), "@empresa", IdOperacion(c.Lote.Contexto.AmbitoRef), "@usuario", IdOperacion(c.Lote.Contexto.UsuarioRef), "@expediente", IdOperacion(c.Raiz.IdentidadExpediente.ExpedienteId), "@gabineteNombre", v.Datos.GabineteNombre, "@nuevo", cambio.esperado, "@anterior", If(cambio.actual, CType(DBNull.Value, Object))}))
    End Sub
End Class
