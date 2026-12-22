Option Strict On
Option Compare Binary
Imports System
Imports System.IO

Public NotInheritable Partial Class AlmacenStagingImportacion
    Implements IAlmacenRecepcionProtegidaImportacion

    Public Function ConsultarTemporalRecepcion(contexto As ContextoImportacionCarpetas, intento As IntentoImportacionCarpetas) As PruebaTemporalRecepcionImportacion Implements IAlmacenRecepcionProtegidaImportacion.ConsultarTemporalRecepcion
        Dim referencia = ReferenciaIntento(contexto, intento)
        Try
            Dim carpeta = CarpetaLote(contexto)
            ExigirDirectoriosConsulta(carpeta)
            Try
                File.GetAttributes(carpeta)
            Catch ex As FileNotFoundException
                Return New PruebaTemporalRecepcionImportacion(ClaseTemporalRecepcionImportacion.AUSENTE)
            Catch ex As DirectoryNotFoundException
                Return New PruebaTemporalRecepcionImportacion(ClaseTemporalRecepcionImportacion.AUSENTE)
            End Try
            Dim archivoBloqueo = Path.Combine(carpeta, "recepcion.lock")
            ExigirSinEnlaces(archivoBloqueo)
            'Open, nunca OpenOrCreate: consultar no fabrica evidencia física.
            Using bloqueo As New FileStream(archivoBloqueo, FileMode.Open, FileAccess.ReadWrite, FileShare.None)
                Using exclusion As New ExclusionRecepcion(Me, contexto, intento, referencia, bloqueo)
                    Return exclusion.Examinar()
                End Using
            End Using
        Catch ex As IOException When (ex.HResult And &HFFFF) = 32 OrElse (ex.HResult And &HFFFF) = 33
            Return New PruebaTemporalRecepcionImportacion(ClaseTemporalRecepcionImportacion.OCUPADO)
        Catch ex As PerfilImportacionException When ex.Codigo <> "ACCESO_DENEGADO"
            DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="VERIFICACION_ORIGINAL")
        Catch ex As IOException
            DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="VERIFICACION_ORIGINAL")
        Catch ex As UnauthorizedAccessException
            DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="VERIFICACION_ORIGINAL")
        End Try
        Return New PruebaTemporalRecepcionImportacion(ClaseTemporalRecepcionImportacion.NO_COMPROBADO)
    End Function

    Private Shared Sub ExigirDirectoriosConsulta(ruta As String)
        Dim actual = Path.GetFullPath(ruta)
        Do While Not String.IsNullOrEmpty(actual)
            Try
                Dim atributos = File.GetAttributes(actual)
                If (atributos And FileAttributes.Directory) = 0 OrElse (atributos And FileAttributes.ReparsePoint) <> 0 Then Throw NoDisponible()
            Catch ex As FileNotFoundException
            Catch ex As DirectoryNotFoundException
            End Try
            actual = Path.GetDirectoryName(actual)
        Loop
    End Sub

    Public Function AbrirExclusionRecepcion(contexto As ContextoImportacionCarpetas, intento As IntentoImportacionCarpetas) As IExclusionRecepcionImportacion Implements IAlmacenRecepcionProtegidaImportacion.AbrirExclusionRecepcion
        Dim referencia = ReferenciaIntento(contexto, intento)
        Dim punto = "RECEPCION_DIRECTORIO", bloqueo As FileStream = Nothing
        Try
            Dim carpeta = CarpetaLote(contexto)
            AsegurarDirectorio(carpeta)
            punto = "RECEPCION_EXCLUSION"
            bloqueo = BloquearLote(carpeta, True)
            Dim guardia As New ExclusionRecepcion(Me, contexto, intento, referencia, bloqueo)
            bloqueo = Nothing
            Return guardia
        Catch ex As UnauthorizedAccessException
            Dim fallo = NoDisponible(ex)
            DiagnosticoOperacionImportacion.Registrar(fallo, "RECEPCION", punto:=punto)
            Throw fallo
        Catch ex As IOException
            Dim fallo = NoDisponible(ex)
            DiagnosticoOperacionImportacion.Registrar(fallo, "RECEPCION", punto:=punto)
            Throw fallo
        Catch ex As PerfilImportacionException
            DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:=punto)
            Throw
        Finally
            If bloqueo IsNot Nothing Then bloqueo.Dispose()
        End Try
    End Function

    Private NotInheritable Class ExclusionRecepcion
        Implements IExclusionRecepcionImportacion
        Private ReadOnly _almacen As AlmacenStagingImportacion
        Private ReadOnly _contexto As ContextoImportacionCarpetas
        Private ReadOnly _intento As IntentoImportacionCarpetas
        Private ReadOnly _referencia As String
        Private _bloqueo As FileStream
        Private _ultimaPrueba As PruebaTemporalRecepcionImportacion

        Public Sub New(almacen As AlmacenStagingImportacion, contexto As ContextoImportacionCarpetas, intento As IntentoImportacionCarpetas, referencia As String, bloqueo As FileStream)
            _almacen = almacen
            _contexto = PerfilImportacionJson.Leer(Of ContextoImportacionCarpetas)(PerfilImportacionJson.Escribir(contexto))
            _intento = PerfilImportacionJson.Leer(Of IntentoImportacionCarpetas)(PerfilImportacionJson.Escribir(intento))
            _referencia = referencia : _bloqueo = bloqueo
        End Sub

        Public Sub Validar() Implements IExclusionRecepcionImportacion.Validar
            If _bloqueo Is Nothing OrElse _bloqueo.SafeFileHandle.IsClosed Then Throw New ObjectDisposedException("ExclusionRecepcion")
            _almacen.Autorizar(_contexto)
            ExigirSinEnlaces(_almacen.CarpetaLote(_contexto))
        End Sub

        Public Sub ValidarPrueba(contexto As ContextoImportacionCarpetas, intento As IntentoImportacionCarpetas, prueba As PruebaTemporalRecepcionImportacion) Implements IExclusionRecepcionImportacion.ValidarPrueba
            Validar()
            If prueba Is Nothing OrElse Not Object.ReferenceEquals(prueba, _ultimaPrueba) OrElse _almacen.ReferenciaIntento(contexto, intento) <> _referencia Then Throw New PerfilImportacionException("CONFLICTO_REVISION", "La comprobación no corresponde a esta guardia o al intento actual.")
        End Sub

        Private Function Observar(clase As ClaseTemporalRecepcionImportacion, Optional recepcion As RecepcionVerificadaImportacion = Nothing) As PruebaTemporalRecepcionImportacion
            _ultimaPrueba = New PruebaTemporalRecepcionImportacion(clase, recepcion)
            Return _ultimaPrueba
        End Function

        Public Function Prestar() As IDisposable
            Validar()
            Return New PrestamoExclusion()
        End Function

        Public Function Recibir(contenido As Stream, bytesPrevistos As String, comprobarReclamacion As Action) As RecepcionVerificadaImportacion Implements IExclusionRecepcionImportacion.Recibir
            Validar()
            If comprobarReclamacion Is Nothing Then Throw New ArgumentNullException("comprobarReclamacion")
            _ultimaPrueba = Nothing
            Return _almacen.RecibirNucleo(_contexto, _intento, contenido, bytesPrevistos, Me, comprobarReclamacion)
        End Function

        Public Function Verificar() As RecepcionVerificadaImportacion Implements IExclusionRecepcionImportacion.Verificar
            Validar()
            _ultimaPrueba = Nothing
            Dim rutaCompleta = Ruta(_almacen.CarpetaArchivo(_contexto), _referencia & ".bin")
            Dim recepcion = _almacen.VerificarCompleto(rutaCompleta, _referencia, _almacen.ExigirArchivo())
            Dim archivo = _almacen._archivo
            If archivo.EstadoRecepcion = "RECIBIDO" AndAlso (archivo.StagingRef <> recepcion.StagingRef OrElse archivo.BytesRecibidos <> recepcion.BytesRecibidos OrElse archivo.ContenidoHash <> recepcion.ContenidoHash) Then Throw New OriginalNoComprobadoImportacionException("ORIGINAL_ALTERADO")
            Return recepcion
        End Function

        Public Function VerificarReenvio(contenido As Stream) As RecepcionVerificadaImportacion Implements IExclusionRecepcionImportacion.VerificarReenvio
            Return _almacen.VerificarReenvioNucleo(Verificar(), contenido)
        End Function

        Public Function Examinar() As PruebaTemporalRecepcionImportacion Implements IExclusionRecepcionImportacion.Examinar
            Validar()
            Try
                Dim carpeta = _almacen.CarpetaArchivo(_contexto)
                ExigirSinEnlaces(carpeta)
                If File.Exists(carpeta) Then Throw NoDisponible()
                Dim parte = ExisteTemporal(Ruta(carpeta, _referencia & ".part"))
                Dim completo = ExisteTemporal(Ruta(carpeta, _referencia & ".bin"))
                If parte AndAlso completo Then Return Observar(ClaseTemporalRecepcionImportacion.AMBIGUO)
                If completo Then Return Observar(ClaseTemporalRecepcionImportacion.COMPLETO_VERIFICADO, Verificar())
                If parte Then Return Observar(ClaseTemporalRecepcionImportacion.PARCIAL)
                Return Observar(ClaseTemporalRecepcionImportacion.AUSENTE)
            Catch ex As PerfilImportacionException When ex.Codigo <> "ACCESO_DENEGADO"
                DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="VERIFICACION_ORIGINAL")
            Catch ex As IOException
                DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="VERIFICACION_ORIGINAL")
            Catch ex As UnauthorizedAccessException
                DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="VERIFICACION_ORIGINAL")
            End Try
            Return Observar(ClaseTemporalRecepcionImportacion.NO_COMPROBADO)
        End Function

        Private Shared Function ExisteTemporal(ruta As String) As Boolean
            Try
                Dim atributos = File.GetAttributes(ruta)
                If (atributos And (FileAttributes.Directory Or FileAttributes.ReparsePoint)) <> 0 Then Throw NoDisponible()
                Return True
            Catch ex As FileNotFoundException
                Return False
            Catch ex As DirectoryNotFoundException
                Return False
            End Try
        End Function

        Public Sub Dispose() Implements IDisposable.Dispose
            Dim anterior = _bloqueo : _bloqueo = Nothing
            _ultimaPrueba = Nothing
            If anterior IsNot Nothing Then anterior.Dispose()
        End Sub

        Private NotInheritable Class PrestamoExclusion
            Implements IDisposable
            Public Sub Dispose() Implements IDisposable.Dispose
                'El dueño conserva la exclusión hasta terminar su decisión/commit.
            End Sub
        End Class
    End Class
End Class
