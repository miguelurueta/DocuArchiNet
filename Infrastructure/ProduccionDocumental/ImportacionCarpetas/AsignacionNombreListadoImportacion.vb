Option Strict On
Option Compare Binary
Imports System

'Coordina la fase del mismo intento; no contiene un puerto para el escritor.
Friend NotInheritable Class AsignacionNombreListadoImportacion
    Friend Shared Function Crear(repositorio As MySqlImportacionCarpetasRepository, catalogos As PerfilImportacionCatalogAdapter, autorizar As Action(Of ComandoAlmacenamientoCarpetas)) As AsignacionNombreListadoImportacion
        If repositorio Is Nothing OrElse catalogos Is Nothing OrElse autorizar Is Nothing Then Throw New ArgumentNullException()
        Return New AsignacionNombreListadoImportacion(
            Function(c)
                autorizar(c)
                Return catalogos.CapacidadNombreListado(c)
            End Function,
            AddressOf repositorio.LeerIntencionNombreListado, AddressOf repositorio.RegistrarIntencionNombreListado,
            Sub(c, d, r, i)
                catalogos.AsignarNombreListado(c, d, r, i, Sub() autorizar(c))
            End Sub,
            AddressOf repositorio.RegistrarResultadoNombreListado, AddressOf catalogos.ComprobarRetornoOriginalNombreListado, AddressOf catalogos.ComprobarAlmacenamiento, AddressOf repositorio.ObservarRetornoNombreListadoV1)
    End Function
    Private ReadOnly _capacidad As Func(Of ComandoAlmacenamientoCarpetas, String)
    Private ReadOnly _leer As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, IntencionNombreListadoDocumental)
    Private ReadOnly _intencion As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, String, IntencionNombreListadoDocumental)
    Private ReadOnly _asignar As Action(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, IntencionNombreListadoDocumental)
    Private ReadOnly _resultado As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, IntencionNombreListadoDocumental, Boolean)
    Private ReadOnly _original As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, Boolean)
    Private ReadOnly _final As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, Boolean)
    Private ReadOnly _retornoV1 As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, Boolean)

    Friend Sub New(capacidad As Func(Of ComandoAlmacenamientoCarpetas, String), leer As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, IntencionNombreListadoDocumental), intencion As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, String, IntencionNombreListadoDocumental), asignar As Action(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, IntencionNombreListadoDocumental), resultado As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, IntencionNombreListadoDocumental, Boolean), original As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, Boolean), verificacionFinal As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, Boolean), retornoV1 As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, Boolean))
        If capacidad Is Nothing OrElse leer Is Nothing OrElse intencion Is Nothing OrElse asignar Is Nothing OrElse resultado Is Nothing OrElse original Is Nothing OrElse verificacionFinal Is Nothing OrElse retornoV1 Is Nothing Then Throw New ArgumentNullException()
        _capacidad = capacidad : _leer = leer : _intencion = intencion : _asignar = asignar : _resultado = resultado : _original = original : _final = verificacionFinal : _retornoV1 = retornoV1
    End Sub

    Friend Sub ValidarCapacidad(comando As ComandoAlmacenamientoCarpetas)
        If comando.NombreListadoDocumental Is Nothing Then Return
        If Not ControlArchivoIndependienteImportacion.EsHash(_capacidad(comando)) Then Throw Conflicto()
    End Sub

    Friend Sub ObservarRetornoV1(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion)
        If comando.NombreListadoDocumental Is Nothing Then Return
        NombreListadoDocumentalImportacion.HuellaRetorno(comando, resultado)
        If Not _retornoV1(comando, resultado) Then Throw Conflicto()
    End Sub

    Friend Sub Completar(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion)
        If comando.NombreListadoDocumental Is Nothing Then Return
        Dim sello = _capacidad(comando)
        If Not ControlArchivoIndependienteImportacion.EsHash(sello) Then Throw Conflicto()
        Dim intencion = _leer(comando, resultado)
        If intencion Is Nothing Then
            'La lectura anterior ya acredita retorno/objetivo del mismo intento.
            'Al verificar, el listado puede coincidir antes de crear su intención.
            'Se registra y comprueba el resultado sin reescribir ese valor.
            If Not _original(comando, datos, resultado) AndAlso Not (comando.EsVerificacion AndAlso _final(comando, datos, resultado)) Then Throw Conflicto()
            intencion = _intencion(comando, resultado, sello)
        Else
            NombreListadoDocumentalImportacion.ValidarIntencion(intencion, comando, resultado)
            If Not _original(comando, datos, resultado) AndAlso Not _final(comando, datos, resultado) Then Throw Conflicto()
        End If
        NombreListadoDocumentalImportacion.ValidarIntencion(intencion, comando, resultado)
        If intencion.SelloOrigen <> sello Then Throw Conflicto()
        _asignar(comando, datos, resultado, intencion)
        If Not _final(comando, datos, resultado) Then Throw Conflicto()
        If Not _resultado(comando, resultado, intencion) Then Throw Conflicto()
    End Sub

    Private Shared Function Conflicto() As PerfilImportacionException
        Return DiagnosticoOperacionImportacion.Fallo("CONFLICTO_REVISION", "almacenamiento", "NOMBRE_LISTADO_NO_CONFIRMADO")
    End Function
End Class
