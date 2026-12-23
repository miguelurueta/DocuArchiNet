Option Strict On
Option Compare Binary
Imports System
Imports System.Data
Imports System.Globalization
Imports System.Text.RegularExpressions
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Implements IResultadoRecuperacionRecepcionRepository

    Public Function ConsultarResultadoRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As ConsultarResultadoRecuperacionRecepcionSolicitud) As ConsultaResultadoRecuperacionRecepcionResultado Implements IResultadoRecuperacionRecepcionRepository.ConsultarResultadoRecuperacionRecepcion
        RecuperacionRecepcionImportacion.ValidarConsultaResultado(solicitud)
        AutorizarOperacion(contexto)
        Return Operar(Function(conexion, tx)
                          Dim lote = BuscarLote(conexion, tx, contexto, "lote_id", IdOperacion(solicitud.loteId))
                          If lote Is Nothing Then Throw New PerfilImportacionException("ACCESO_DENEGADO", "El resultado no está disponible para este contexto.")
                          Dim archivo = CargarArchivoRecepcion(conexion, tx, contexto, lote.LoteId, solicitud.archivoId, False)
                          Dim registro = LeerHistorialRecuperacionRecepcion(lote, archivo, solicitud.claveOperacion, Nothing,
                              Function(sql, parametros) LeerTablaConsulta(conexion, tx, sql, parametros))
                          Dim resultado As New ConsultaResultadoRecuperacionRecepcionResultado With {.loteId = solicitud.loteId, .archivoId = solicitud.archivoId, .claveOperacion = solicitud.claveOperacion}
                          If registro IsNot Nothing Then
                              resultado.estado = "REGISTRADO"
                              resultado.resultado = PerfilImportacionJson.Leer(Of RecuperacionRecepcionResultado)(PerfilImportacionJson.Escribir(registro.Resultado))
                          End If
                          Return resultado
                      End Function)
    End Function

    'Puerto puro del lector: permite probar filtros y auditoría sin una conexión real.
    Friend Shared Function LeerHistorialRecuperacionRecepcion(lote As LoteImportacionCarpetas, archivo As ArchivoImportacionCarpetas, clave As String, solicitudHash As String, leer As Func(Of String, Object(), DataTable)) As RegistroRecuperacionRecepcionImportacion
        If lote Is Nothing OrElse lote.Contexto Is Nothing OrElse lote.Snapshot Is Nothing OrElse archivo Is Nothing OrElse leer Is Nothing OrElse Not RecuperacionRecepcionImportacion.ClaveValida(clave) Then Throw SolicitudInvalida()
        Dim filtro = "%" & ChrW(34) & "ClaveOperacion" & ChrW(34) & ":" & ChrW(34) & clave.Replace("_", "=_") & ChrW(34) & "%"
        Dim filas = leer("SELECT codigo,intento_id,detalle_doc FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND intento_id IS NOT NULL AND accion=@accion AND actor_ref=@actor AND detalle_doc LIKE @filtro ESCAPE '=' ORDER BY evento_id LIMIT 2",
            New Object() {"@lote", IdOperacion(lote.LoteId), "@archivo", IdOperacion(archivo.ArchivoId), "@accion", RecuperacionRecepcionImportacion.Evento, "@actor", lote.Contexto.UsuarioRef, "@filtro", filtro})
        If filas Is Nothing Then Throw NoDisponible()
        If filas.Rows.Count = 0 Then Return Nothing
        If filas.Rows.Count <> 1 Then Throw ConflictoOperacion()
        Dim fila = filas.Rows(0)
        Dim registro = LeerPersistido(Of RegistroRecuperacionRecepcionImportacion)(Texto(fila, "detalle_doc"))
        ValidarRegistroRecuperacionRecepcion(registro, lote, archivo, clave, solicitudHash)
        If Texto(fila, "codigo") <> registro.Resultado.codigo OrElse Texto(fila, "intento_id") <> registro.IntentoId Then Throw ConflictoOperacion()
        Return registro
    End Function

    Friend Shared Sub ValidarRegistroRecuperacionRecepcion(registro As RegistroRecuperacionRecepcionImportacion, lote As LoteImportacionCarpetas, archivo As ArchivoImportacionCarpetas, clave As String, solicitudHash As String)
        If registro Is Nothing OrElse lote Is Nothing OrElse lote.Contexto Is Nothing OrElse lote.Snapshot Is Nothing OrElse archivo Is Nothing Then Throw ConflictoOperacion()
        If registro.Version <> 1 OrElse registro.LoteId <> lote.LoteId OrElse registro.ArchivoId <> archivo.ArchivoId OrElse Not ValidadorPerfilImportacion.ReferenciaValida(registro.IntentoId) OrElse registro.ClaveOperacion <> clave Then Throw ConflictoOperacion()
        If registro.ContextoHash <> RecuperacionRecepcionImportacion.Huella(lote.Contexto) OrElse registro.SnapshotHash <> lote.Snapshot.Huella OrElse Not HexExacto(registro.SolicitudHash, 64) Then Throw ConflictoOperacion()
        If solicitudHash IsNot Nothing AndAlso registro.SolicitudHash <> solicitudHash Then Throw ConflictoOperacion()
        If registro.RevisionLoteAnterior = 0UI OrElse registro.RevisionArchivoAnterior = 0UI OrElse CULng(registro.RevisionLoteNueva) <> CULng(registro.RevisionLoteAnterior) + 1UL OrElse CULng(registro.RevisionArchivoNueva) <> CULng(registro.RevisionArchivoAnterior) + 1UL Then Throw ConflictoOperacion()
        If registro.RevisionLoteNueva > lote.Revision OrElse registro.RevisionArchivoNueva > archivo.Revision Then Throw ConflictoOperacion()
        Dim r = registro.Resultado
        If r Is Nothing OrElse r.loteId <> registro.LoteId OrElse r.archivoId <> registro.ArchivoId OrElse r.intentoId <> registro.IntentoId OrElse r.claveOperacion <> clave OrElse r.accion <> registro.Accion OrElse r.revisionLote <> registro.RevisionLoteNueva OrElse r.revisionArchivo <> registro.RevisionArchivoNueva OrElse r.estadoEfecto <> "NO_INICIADO" Then Throw ConflictoOperacion()
        Select Case registro.Accion
            Case RecuperacionRecepcionImportacion.AccionVerificar
                If r.estado <> "VERIFICADA" OrElse r.codigo <> "ARCHIVO_RECIBIDO" OrElse r.estadoRecepcion <> "RECIBIDO" Then Throw ConflictoOperacion()
            Case RecuperacionRecepcionImportacion.AccionCerrar
                If r.estado <> "CERRADA_SIN_EFECTOS" OrElse r.codigo <> "RECEPCION_CERRADA_SIN_EFECTOS" OrElse r.estadoRecepcion <> "RECHAZADO" Then Throw ConflictoOperacion()
            Case Else
                Throw ConflictoOperacion()
        End Select
    End Sub
End Class
