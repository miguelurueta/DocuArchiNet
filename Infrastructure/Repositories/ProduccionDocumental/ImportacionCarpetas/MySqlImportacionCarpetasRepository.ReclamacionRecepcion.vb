Option Strict On
Option Compare Binary
Imports System
Imports System.Linq

Public Partial Class MySqlImportacionCarpetasRepository
    Implements IReclamacionRecepcionProtegidaRepository

    Public Sub ComprobarReclamacionRecepcion(contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, intentoId As String, token As String, revisionArchivo As UInteger) Implements IReclamacionRecepcionProtegidaRepository.ComprobarReclamacionRecepcion
        AutorizarOperacion(contexto) : IdOperacion(loteId) : IdOperacion(archivoId) : IdOperacion(intentoId)
        If Not HexExacto(token, 32) OrElse revisionArchivo = 0UI Then Throw SolicitudInvalida()
        Operar(Function(conexion, tx)
                   'El servicio ya conserva el handle exclusivo. Nunca esperar por
                   'un archivo mientras esta transacción retiene filas de control.
                   Dim lote = BloquearLoteRecepcion(conexion, tx, contexto, loteId)
                   Dim archivo = CargarArchivoRecepcion(conexion, tx, contexto, loteId, archivoId, True)
                   If lote.ControlArchivos IsNot Nothing Then VerificarArchivoFocal(conexion, tx, lote, CargarRaizControl(conexion, tx, lote.LoteId, archivo.RaizId), archivo)
                   Dim intento = CargarIntentoRecepcion(conexion, tx, contexto, loteId, archivoId, intentoId, Nothing)
                   ValidarReclamacionRecepcionProtegida(lote, archivo, intento, intentoId, token, revisionArchivo)
                   Dim instante = Ahora()
                   RegistrarEventoRecepcion(conexion, tx, contexto, loteId, archivoId, intentoId, ProtocoloRecepcionProtegidaImportacion.CodigoInicio,
                       New ResultadoEfectoImportacion With {.Estado = "EN_CURSO", .Codigo = ProtocoloRecepcionProtegidaImportacion.CodigoInicio, .Mensaje = "Escritor de recepción acreditado bajo exclusión física."}, instante)
                   ActualizarRevisionRecepcion(conexion, tx, loteId, instante)
                   Return True
               End Function)
    End Sub

    Friend Shared Sub ValidarReclamacionRecepcionProtegida(lote As LoteImportacionCarpetas, archivo As ArchivoImportacionCarpetas, intento As IntentoImportacionCarpetas, intentoId As String, token As String, revisionArchivo As UInteger)
        If lote Is Nothing OrElse archivo Is Nothing OrElse intento Is Nothing OrElse Not ProtocoloRecepcionProtegidaImportacion.EsCompatible(intento) Then Throw ConflictoOperacion()
        If intento.IntentoId <> intentoId OrElse intento.LoteId <> lote.LoteId OrElse intento.ArchivoId <> archivo.ArchivoId OrElse intento.RaizId <> archivo.RaizId OrElse intento.TokenReclamacion <> token Then Throw ConflictoOperacion()
        If archivo.Revision <> revisionArchivo OrElse archivo.IntentoActivoId <> intentoId OrElse archivo.EstadoRecepcion <> "RECIBIENDO" OrElse archivo.EstadoEfecto <> "NO_INICIADO" OrElse intento.Estado <> "EN_CURSO" OrElse Not String.IsNullOrEmpty(intento.FinUtc) Then Throw ConflictoOperacion()
        If lote.DetencionSolicitada Then Throw ConflictoOperacion()
        If lote.Estado = "PENDIENTE_VERIFICACION" Then
            If lote.ControlArchivos Is Nothing OrElse Not archivo.ProcedenciaVerificada Then Throw ConflictoOperacion()
        ElseIf Not {"RECIBIENDO", "LISTO", "EN_CURSO", "PARCIAL"}.Contains(lote.Estado) Then
            Throw ConflictoOperacion()
        End If
    End Sub
End Class
