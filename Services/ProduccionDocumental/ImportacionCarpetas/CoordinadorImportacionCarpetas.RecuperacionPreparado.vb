Option Strict On
Imports System

Public Partial Class CoordinadorImportacionCarpetas
    Public Function ConsultarRecuperacionDocumentoV2(solicitud As RecuperarDocumentoV2ImportacionSolicitud) As ConsultaRecuperacionDocumentoImportacionResultado
        ValidarSolicitudRecuperacionV2(solicitud)
        Dim puerto = _recuperacionDocumentoV2
        If puerto Is Nothing Then Throw New PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE", "La recuperación documental no está compuesta.")
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw Denegado()
        Dim referencia = _repositorio.ObtenerContextoLote(identidad, solicitud.loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef Then Throw Denegado()
        Dim contexto = _destino(referencia.NivelRef)
        If Not MismoContextoControl(contexto, referencia) OrElse Not contexto.PuedeImportar Then Throw Denegado()
        Dim vista = CopiarVistaRecuperacionV2(puerto.Leer(contexto, solicitud.loteId, solicitud.intentoId)), o = vista.Operacion
        ValidarVistaRecuperacionV2(vista, contexto, solicitud.loteId, solicitud.intentoId)
        ReautorizarFase(contexto, o.Lote.Snapshot.Configuracion)
        Dim salida As New ConsultaRecuperacionDocumentoImportacionResultado With {.loteId = o.Lote.LoteId, .raizId = o.Raiz.RaizId, .archivoId = o.Archivo.ArchivoId, .intentoId = o.Intento.IntentoId, .revisionLote = o.Lote.Revision, .revisionArchivo = o.Archivo.Revision, .faseObservada = "DESCONOCIDA", .creacionConfirmada = vista.CreacionVerificada, .cierreDisponible = False, .motivo = "EVIDENCIA_INSUFICIENTE"}
        Dim cerrado = MySqlImportacionCarpetasRepository.LeerHistorialPreparado(vista)
        If cerrado IsNot Nothing Then
            salida.faseObservada = "RESULTADO" : salida.motivo = "INTENTO_CERRADO"
            Return salida
        End If
        Dim confirmado = MySqlImportacionCarpetasRepository.LeerHistorialRecuperacionV2(vista)
        If confirmado IsNot Nothing Then
            salida.faseObservada = "RESULTADO"
            If confirmado.Estado = "CONFIRMADO" AndAlso confirmado.Codigo = "DOCUMENTO_CONFIRMADO" AndAlso ValidadorPerfilImportacion.ReferenciaValida(confirmado.DocumentoId) AndAlso ValidadorPerfilImportacion.ReferenciaValida(confirmado.InventarioId) Then
                salida.motivo = "DOCUMENTO_YA_CONFIRMADO"
            ElseIf confirmado.Estado = "RECHAZADO" AndAlso confirmado.Codigo = "EJECUCION_CERRADA_SIN_INVOCACION" AndAlso confirmado.DocumentoId Is Nothing AndAlso confirmado.InventarioId Is Nothing Then
                salida.motivo = "INTENTO_CERRADO"
            Else
                Throw NoPermitida()
            End If
            Return salida
        End If
        If o.Lote.Revision <> solicitud.revisionLoteEsperada OrElse o.Archivo.Revision <> solicitud.revisionArchivoEsperada Then Throw NoPermitida()
        Try
            Dim documento = DocumentosAlmacenamientoV2Importacion.Leer(o.Evidencia)
            salida.faseObservada = documento.Fase
            If documento.Fase = "AUTORIZADO" Then
                salida.motivo = "INVOCACION_AUTORIZADA_SIN_RETORNO"
            ElseIf documento.Fase = "RETORNO_OBSERVADO" Then
                MySqlImportacionCarpetasRepository.ClasificarRecuperacionV2(vista)
                If vista.CreacionVerificada Then
                    salida.confirmacionDisponible = True : salida.motivo = "RETORNO_CANDIDATO"
                End If
            ElseIf documento.Fase = "PREPARADO" Then
                If puerto.Preparado Is Nothing Then
                    salida.motivo = "CAPACIDAD_NO_DISPONIBLE"
                    Return salida
                End If
                MySqlImportacionCarpetasRepository.ClasificarPreparado(vista)
                salida.cierreDisponible = True : salida.motivo = "PREPARADO_CANDIDATO"
            End If
        Catch ex As PerfilImportacionException
            salida.cierreDisponible = False : salida.motivo = "EVIDENCIA_INSUFICIENTE"
        Catch ex As ConfiguracionPerfilImportacionException
            salida.cierreDisponible = False : salida.motivo = "EVIDENCIA_INSUFICIENTE"
        End Try
        Return salida
    End Function

    Private Function CerrarPreparado(vista As VistaRecuperacionDocumentoV2Importacion, puerto As RecuperacionPreparadoImportacion) As ResultadoReconciliacionImportacion
        Dim documento = MySqlImportacionCarpetasRepository.ClasificarPreparado(vista), o = vista.Operacion
        Dim resultado = ResultadoRecuperacionV2(vista, documento)
        Using guardia = puerto.Guardia(CopiarVistaRecuperacionV2(vista), documento)
            If guardia Is Nothing Then Throw NoPermitida()
            guardia.Validar()
            ReautorizarFase(o.Lote.Contexto, o.Lote.Snapshot.Configuracion)
            Dim guardado = puerto.Guardar(CopiarVistaRecuperacionV2(vista), resultado, guardia)
            If guardado Is Nothing OrElse PerfilImportacionJson.Escribir(guardado) <> PerfilImportacionJson.Escribir(resultado) Then Throw NoPermitida()
            Return ProyectarRecuperacionV2(vista, guardado, False)
        End Using
    End Function
End Class
