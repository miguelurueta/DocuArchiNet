Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.Text.RegularExpressions
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Implements IReevaluacionValoresImportacionRepository

    Public Function ObtenerVistaReevaluacionValores(c As ContextoImportacionCarpetas, loteId As String, archivoId As String) As VistaReevaluacionValoresImportacion Implements IReevaluacionValoresImportacionRepository.ObtenerVistaReevaluacionValores
        AutorizarOperacion(c)
        ReevaluacionValoresImportacion.ValidarConsulta(New ConsultarReevaluacionValoresSolicitud With {.loteId = loteId, .archivoId = archivoId})
        Return Operar(Function(cn, tx) CargarVistaReevaluacionValores(cn, tx, c, loteId, archivoId))
    End Function

    Private Shared Function CargarVistaReevaluacionValores(cn As MySqlConnection, tx As MySqlTransaction, c As ContextoImportacionCarpetas, loteId As String, archivoId As String) As VistaReevaluacionValoresImportacion
        Dim v = CargarVistaValores(cn, tx, c, loteId, archivoId)
        CoordinadorImportacionCarpetas.ValidarVistaValores(c, v)
        If Not LeerClasificacionExpedienteConocido(c, v.Raiz.IdentidadExpediente, v.Lote.Snapshot.Configuracion, Function(sql, parametros) LeerTablaConsulta(cn, tx, sql, parametros)) Then Throw ConflictoOperacion()
        Dim sinInicio As Boolean
        Using cmd = ComandoOperacion(cn, tx, "SELECT intento_id FROM ra_integracion_intento WHERE lote_id=@lote AND archivo_id=@archivo AND fase='ALMACENAR' LIMIT 1", "@lote", IdOperacion(loteId), "@archivo", IdOperacion(archivoId))
            sinInicio = cmd.ExecuteScalar() Is Nothing
        End Using
        Return New VistaReevaluacionValoresImportacion With {.Valores = v, .HistorialSinInicio = sinInicio}
    End Function

    Public Function ConsultarResultadoReevaluacionValores(c As ContextoImportacionCarpetas, s As ConsultarResultadoReevaluacionValoresSolicitud) As ConsultaResultadoReevaluacionValoresResultado Implements IReevaluacionValoresImportacionRepository.ConsultarResultadoReevaluacionValores
        AutorizarOperacion(c) : ReevaluacionValoresImportacion.ValidarConsulta(s)
        If Not RecuperacionRecepcionImportacion.ClaveValida(s.claveOperacion) Then Throw SolicitudInvalida()
        Return Operar(Function(cn, tx)
                          Dim vista = CargarVistaReevaluacionValores(cn, tx, c, s.loteId, s.archivoId)
                          Dim registro = LeerRegistroReevaluacionValores(cn, tx, vista, s.claveOperacion)
                          Return New ConsultaResultadoReevaluacionValoresResultado With {.loteId = s.loteId, .archivoId = s.archivoId, .claveOperacion = s.claveOperacion, .estado = If(registro Is Nothing, "SIN_RESULTADO_CONFIRMADO", "REGISTRADO"), .resultado = If(registro Is Nothing, Nothing, ClonarResultadoReevaluacion(registro.Resultado))}
                      End Function)
    End Function

    Public Function GuardarReevaluacionValores(c As ContextoImportacionCarpetas, esperada As VistaReevaluacionValoresImportacion, s As ReevaluarValoresArchivoSolicitud, valores As ResultadoEnsayoPerfilImportacion) As ReevaluacionValoresArchivoResultado Implements IReevaluacionValoresImportacionRepository.GuardarReevaluacionValores
        AutorizarOperacion(c) : ReevaluacionValoresImportacion.ValidarOperacion(s)
        If esperada Is Nothing OrElse esperada.Valores Is Nothing Then Throw SolicitudInvalida()
        Return Operar(Function(cn, tx)
                          Dim actual = CargarVistaReevaluacionValores(cn, tx, c, s.loteId, s.archivoId)
                          Dim hash = RecuperacionRecepcionImportacion.Huella(s)
                          Dim anterior = LeerRegistroReevaluacionValores(cn, tx, actual, s.claveOperacion)
                          If anterior IsNot Nothing Then
                              If anterior.SolicitudHash <> hash Then Throw ConflictoOperacion()
                              Return ClonarResultadoReevaluacion(anterior.Resultado)
                          End If
                          If valores Is Nothing OrElse ReevaluacionValoresImportacion.Motivo(esperada) IsNot Nothing OrElse ReevaluacionValoresImportacion.Motivo(actual) IsNot Nothing OrElse actual.Valores.Lote.Revision <> s.revisionLoteEsperada OrElse actual.Valores.Archivo.Revision <> s.revisionArchivoEsperada OrElse PerfilImportacionJson.Escribir(esperada) <> PerfilImportacionJson.Escribir(actual) Then Throw ConflictoOperacion()
                          Dim instante = Ahora(), codigo As String = Nothing
                          Dim archivo = PersistirValoresArchivoNucleo(c, esperada.Valores, actual.Valores, valores, instante,
                              Function(sql, parametros)
                                  Using cmd = ComandoOperacion(cn, tx, sql, parametros)
                                      Return cmd.ExecuteNonQuery()
                                  End Using
                              End Function, Sub(valor) codigo = valor, True)
                          If _observadorConfirmacion IsNot Nothing Then _observadorConfirmacion("REEVALUACION_VALORES_CHECKPOINT", cn, tx)
                          ConsolidarEnTransaccion(cn, tx, c, s.loteId, instante)
                          If _observadorConfirmacion IsNot Nothing Then _observadorConfirmacion("REEVALUACION_VALORES_CONSOLIDADA", cn, tx)
                          Dim lote = BuscarLote(cn, tx, c, "lote_id", IdOperacion(s.loteId))
                          Dim resultado As New ReevaluacionValoresArchivoResultado With {.loteId = s.loteId, .archivoId = s.archivoId, .claveOperacion = s.claveOperacion, .estado = If(archivo.ValoresEfectivosFijados, "FIJADOS", "RECHAZADO"), .codigo = codigo, .revisionLote = lote.Revision, .revisionArchivo = archivo.Revision}
                          Dim registro As New RegistroReevaluacionValoresImportacion With {.LoteId = s.loteId, .RaizId = actual.Valores.Raiz.RaizId, .ArchivoId = s.archivoId, .ClaveOperacion = s.claveOperacion, .SolicitudHash = hash, .ContextoHash = RecuperacionRecepcionImportacion.Huella(c), .SnapshotHash = lote.Snapshot.Huella, .RevisionLoteAnterior = s.revisionLoteEsperada, .RevisionArchivoAnterior = s.revisionArchivoEsperada, .Resultado = resultado}
                          Dim auditada As New VistaReevaluacionValoresImportacion With {.Valores = New VistaValoresImportacion With {.Lote = lote, .Raiz = actual.Valores.Raiz, .Archivo = archivo}}
                          ValidarRegistroReevaluacionValores(registro, auditada, s.claveOperacion)
                          Using cmd = ComandoOperacion(cn, tx, "INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,NULL,'ARCHIVO',@archivo,@accion,@codigo,@actor,@ahora,@detalle)", "@lote", IdOperacion(s.loteId), "@archivo", IdOperacion(s.archivoId), "@accion", ReevaluacionValoresImportacion.Evento, "@codigo", codigo, "@actor", c.UsuarioRef, "@ahora", instante, "@detalle", PerfilImportacionJson.Escribir(registro))
                              UnaFila(cmd.ExecuteNonQuery())
                          End Using
                          If _observadorConfirmacion IsNot Nothing Then _observadorConfirmacion("REEVALUACION_VALORES_AUDITADA", cn, tx)
                          Return ClonarResultadoReevaluacion(resultado)
                      End Function)
    End Function

    Private Shared Function LeerRegistroReevaluacionValores(cn As MySqlConnection, tx As MySqlTransaction, v As VistaReevaluacionValoresImportacion, clave As String) As RegistroReevaluacionValoresImportacion
        Dim patron = "%""ClaveOperacion"":""" & clave.Replace("_", "=_") & """%"
        Dim filas = LeerTablaConsulta(cn, tx, "SELECT detalle_doc,codigo,intento_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND accion=@accion AND actor_ref=@actor AND detalle_doc LIKE @patron ESCAPE '=' ORDER BY evento_id LIMIT 2", New Object() {"@lote", IdOperacion(v.Valores.Lote.LoteId), "@archivo", IdOperacion(v.Valores.Archivo.ArchivoId), "@accion", ReevaluacionValoresImportacion.Evento, "@actor", v.Valores.Lote.Contexto.UsuarioRef, "@patron", patron})
        If filas.Rows.Count = 0 Then Return Nothing
        If filas.Rows.Count <> 1 OrElse filas.Rows(0).IsNull("detalle_doc") Then Throw ConflictoOperacion()
        Dim registro = PerfilImportacionJson.Leer(Of RegistroReevaluacionValoresImportacion)(Texto(filas.Rows(0)("detalle_doc")))
        ValidarRegistroReevaluacionValores(registro, v, clave)
        If Not filas.Rows(0).IsNull("intento_id") OrElse Texto(filas.Rows(0)("codigo")) <> registro.Resultado.codigo Then Throw ConflictoOperacion()
        Return registro
    End Function

    Private Shared Sub ValidarRegistroReevaluacionValores(r As RegistroReevaluacionValoresImportacion, v As VistaReevaluacionValoresImportacion, clave As String)
        If r Is Nothing OrElse r.Version <> 1 OrElse r.Resultado Is Nothing OrElse r.LoteId <> v.Valores.Lote.LoteId OrElse r.ArchivoId <> v.Valores.Archivo.ArchivoId OrElse r.RaizId <> v.Valores.Raiz.RaizId OrElse r.ClaveOperacion <> clave OrElse r.ContextoHash <> RecuperacionRecepcionImportacion.Huella(v.Valores.Lote.Contexto) OrElse r.SnapshotHash <> v.Valores.Lote.Snapshot.Huella OrElse Not Regex.IsMatch(If(r.SolicitudHash, ""), "\A[0-9a-f]{64}\z") Then Throw ConflictoOperacion()
        If r.RevisionLoteAnterior = 0UI OrElse r.RevisionLoteAnterior >= UInteger.MaxValue - 2UI OrElse r.RevisionArchivoAnterior = 0UI OrElse r.RevisionArchivoAnterior >= UInteger.MaxValue - 1UI Then Throw ConflictoOperacion()
        Dim solicitud As New ReevaluarValoresArchivoSolicitud With {.loteId = r.LoteId, .archivoId = r.ArchivoId, .claveOperacion = clave, .revisionLoteEsperada = r.RevisionLoteAnterior, .revisionArchivoEsperada = r.RevisionArchivoAnterior}
        If RecuperacionRecepcionImportacion.Huella(solicitud) <> r.SolicitudHash Then Throw ConflictoOperacion()
        Dim o = r.Resultado
        If o.revisionArchivo <> r.RevisionArchivoAnterior + 1UI OrElse o.revisionLote <= r.RevisionLoteAnterior OrElse o.revisionArchivo > v.Valores.Archivo.Revision OrElse o.revisionLote > v.Valores.Lote.Revision Then Throw ConflictoOperacion()
        If o.loteId <> r.LoteId OrElse o.archivoId <> r.ArchivoId OrElse o.claveOperacion <> clave OrElse o.revisionArchivo = 0UI OrElse o.revisionLote = 0UI OrElse Not ((o.estado = "FIJADOS" AndAlso o.codigo = "VALORES_FIJADOS") OrElse (o.estado = "RECHAZADO" AndAlso o.codigo = "VALORES_INCOMPATIBLES")) Then Throw ConflictoOperacion()
    End Sub

    Private Shared Function ClonarResultadoReevaluacion(v As ReevaluacionValoresArchivoResultado) As ReevaluacionValoresArchivoResultado
        Return PerfilImportacionJson.Leer(Of ReevaluacionValoresArchivoResultado)(PerfilImportacionJson.Escribir(v))
    End Function
End Class
