Option Strict On
Option Compare Binary
Imports System

Public Partial Class CoordinadorImportacionCarpetas
    Private Function LeerReevaluacionValores(s As ConsultarReevaluacionValoresSolicitud) As VistaReevaluacionValoresImportacion
        ReevaluacionValoresImportacion.ValidarConsulta(s)
        Dim puerto = TryCast(_repositorio, IReevaluacionValoresImportacionRepository)
        If puerto Is Nothing OrElse _vistaValores Is Nothing OrElse _resolvedorValores Is Nothing OrElse _catalogosValores Is Nothing Then Throw New PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE", "La reevaluación de índices no está compuesta.")
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw Denegado()
        Dim referencia = _repositorio.ObtenerContextoLote(identidad, s.loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef Then Throw Denegado()
        Dim contexto = _destino(referencia.NivelRef)
        If Not MismoContextoControl(contexto, referencia) OrElse Not contexto.PuedeImportar Then Throw Denegado()
        Dim vista = puerto.ObtenerVistaReevaluacionValores(contexto, s.loteId, s.archivoId)
        If vista Is Nothing OrElse vista.Valores Is Nothing Then Throw NoPermitida()
        ValidarVistaValores(contexto, vista.Valores)
        If vista.Valores.Lote.LoteId <> s.loteId OrElse vista.Valores.Archivo.ArchivoId <> s.archivoId Then Throw NoPermitida()
        ReautorizarFase(contexto, vista.Valores.Lote.Snapshot.Configuracion)
        Return vista
    End Function

    Public Function ConsultarReevaluacionValoresArchivo(s As ConsultarReevaluacionValoresSolicitud) As ConsultaReevaluacionValoresResultado
        Dim v = LeerReevaluacionValores(s), motivo = ReevaluacionValoresImportacion.Motivo(v)
        Return New ConsultaReevaluacionValoresResultado With {.loteId = s.loteId, .archivoId = s.archivoId, .raizId = v.Valores.Raiz.RaizId, .revisionLote = v.Valores.Lote.Revision, .revisionArchivo = v.Valores.Archivo.Revision, .elegible = motivo Is Nothing, .motivoCodigo = If(motivo, "REEVALUACION_DISPONIBLE")}
    End Function

    Public Function ConsultarResultadoReevaluacionValoresArchivo(s As ConsultarResultadoReevaluacionValoresSolicitud) As ConsultaResultadoReevaluacionValoresResultado
        ReevaluacionValoresImportacion.ValidarConsulta(s)
        If Not RecuperacionRecepcionImportacion.ClaveValida(s.claveOperacion) Then Throw ReevaluacionValoresImportacion.Invalida()
        Dim v = LeerReevaluacionValores(s)
        Return DirectCast(_repositorio, IReevaluacionValoresImportacionRepository).ConsultarResultadoReevaluacionValores(v.Valores.Lote.Contexto, s)
    End Function

    Public Function ReevaluarValoresArchivo(s As ReevaluarValoresArchivoSolicitud) As ReevaluacionValoresArchivoResultado
        ReevaluacionValoresImportacion.ValidarOperacion(s)
        Dim vista = LeerReevaluacionValores(s), contexto = vista.Valores.Lote.Contexto
        Dim puerto = DirectCast(_repositorio, IReevaluacionValoresImportacionRepository)
        Dim anterior = puerto.ConsultarResultadoReevaluacionValores(contexto, New ConsultarResultadoReevaluacionValoresSolicitud With {.loteId = s.loteId, .archivoId = s.archivoId, .claveOperacion = s.claveOperacion})
        If anterior.estado = "REGISTRADO" Then
            'El repositorio vuelve a comprobar la identidad de la petición bajo
            'la misma serialización. No se consulta otra vez al proveedor.
            Return puerto.GuardarReevaluacionValores(contexto, vista, s, Nothing)
        End If
        If anterior.estado <> "SIN_RESULTADO_CONFIRMADO" OrElse ReevaluacionValoresImportacion.Motivo(vista) IsNot Nothing OrElse vista.Valores.Lote.Revision <> s.revisionLoteEsperada OrElse vista.Valores.Archivo.Revision <> s.revisionArchivoEsperada Then Throw NoPermitida()
        'Solo la copia de cálculo representa la fase de materialización. El
        'rechazo persistido se conserva hasta la comparación transaccional.
        Dim calculo = CopiarValores(vista.Valores)
        calculo.Archivo.EstadoEfecto = "NO_INICIADO" : calculo.Archivo.Resultado = Nothing
        Dim guardado As ReevaluacionValoresArchivoResultado = Nothing
        MaterializarValoresArchivo(contexto, calculo, _resolvedorValores, _catalogosValores,
            Sub()
                If Not MismoContextoControl(contexto, _destino(contexto.NivelRef)) Then Throw Denegado()
                ReautorizarFase(contexto, vista.Valores.Lote.Snapshot.Configuracion)
            End Sub,
            Function(ignorada, valores)
                guardado = puerto.GuardarReevaluacionValores(contexto, vista, s, valores)
                Return CopiarValores(calculo.Archivo)
            End Function)
        If guardado Is Nothing Then Throw NoPermitida()
        Return guardado
    End Function
End Class
