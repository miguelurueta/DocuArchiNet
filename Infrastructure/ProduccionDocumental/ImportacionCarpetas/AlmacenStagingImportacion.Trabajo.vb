Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.IO
Imports System.Runtime.InteropServices
Imports System.Text
Imports Microsoft.Win32.SafeHandles

Public NotInheritable Partial Class AlmacenStagingImportacion
    Implements IAlmacenTrabajoPrivadoImportacion

    Private Const MarcadorTrabajo As String = "owner.lock"

    <DllImport("kernel32.dll", CharSet:=CharSet.Unicode, SetLastError:=True)>
    Private Shared Function CreateDirectoryW(ruta As String, seguridad As IntPtr) As <MarshalAs(UnmanagedType.Bool)> Boolean
    End Function

    Private Function RaizTrabajo() As String
        Return Path.GetFullPath(Path.Combine(Path.GetDirectoryName(_raiz), "ICWork"))
    End Function

    'Sólo cálculo: la revisión aún no tiene lote, staging ni intento.
    Friend Shared Sub ValidarNombrePreparacion(raizAplicacion As String, nombre As String)
        If String.IsNullOrWhiteSpace(nombre) Then Throw New PerfilImportacionException("NOMBRE_ARCHIVO_INVALIDO", "Revise el nombre completo del archivo.")
        If nombre.Length > 160 Then Throw LimiteNombrePreparacion("NOMBRE_ARCHIVO_INVALIDO", nombre.Length, 160)
        Try
            ExigirNombre(nombre)
            ComandoAlmacenamientoCarpetas.ValidarNombreDocumento(nombre)
        Catch ex As PerfilImportacionException
            Throw New PerfilImportacionException("NOMBRE_ARCHIVO_INVALIDO", "Revise el nombre completo del archivo y sus caracteres compatibles.")
        End Try
        Try
            If String.IsNullOrWhiteSpace(raizAplicacion) OrElse Not Path.IsPathRooted(raizAplicacion) Then Throw New PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE", "No se pudo comprobar la ubicación de trabajo.")
            Dim raiz = Path.GetFullPath(Path.Combine(raizAplicacion, "App_Data", "ICWork"))
            Dim directorio = Path.GetFullPath(Path.Combine(raiz, New String("0"c, 32)))
            If directorio.Length >= 248 Then Throw RutaTrabajoNoAdmitida()
            Dim maximo = Math.Min(160, 259 - directorio.Length - 1)
            If nombre.Length > maximo Then Throw LimiteNombrePreparacion("RUTA_TRABAJO_NO_ADMITIDA", nombre.Length, Math.Max(0, maximo))
            ValidarLongitudTrabajo(raiz, nombre)
        Catch ex As PathTooLongException
            Throw RutaTrabajoNoAdmitida()
        Catch ex As ArgumentException
            Throw RutaTrabajoNoAdmitida()
        Catch ex As NotSupportedException
            Throw RutaTrabajoNoAdmitida()
        End Try
    End Sub

    Friend Shared Function LimiteNombrePreparacion(codigo As String, actual As Integer, maximo As Integer) As PerfilImportacionException
        Return New PerfilImportacionException(codigo, DiagnosticoOperacionImportacion.Incidencia("nombre", codigo, actual, maximo).Mensaje)
    End Function

    Private Sub ValidarRutaTrabajo(contexto As ContextoImportacionCarpetas, nombre As String) Implements IAlmacenTrabajoPrivadoImportacion.ValidarRutaTrabajo
        Autorizar(contexto)
        ExigirNombre(nombre)
        ValidarLongitudTrabajo(RaizTrabajo(), nombre)
    End Sub

    Friend Shared Function ValidarLongitudTrabajo(raiz As String, nombre As String) As String
        ExigirNombre(nombre)
        Try
            Dim directorio = Path.GetFullPath(Path.Combine(raiz, New String("0"c, 32)))
            Dim archivo = Path.Combine(directorio, nombre)
            If directorio.Length >= 248 OrElse archivo.Length >= 260 Then Throw RutaTrabajoNoAdmitida()
            Path.GetFullPath(archivo)
            Return archivo
        Catch ex As PathTooLongException
            Throw RutaTrabajoNoAdmitida()
        End Try
    End Function

    Private Shared Function RutaTrabajoNoAdmitida() As PerfilImportacionException
        Return New PerfilImportacionException("RUTA_TRABAJO_NO_ADMITIDA", "La ubicación temporal no admite la longitud del nombre documental.")
    End Function

    Private Function AbrirCopiaTrabajo(contexto As ContextoImportacionCarpetas, stagingRef As String, nombre As String) As ICopiaTrabajoImportacion Implements IAlmacenTrabajoPrivadoImportacion.AbrirCopiaTrabajo
        ValidarRutaTrabajo(contexto, nombre)
        If nombre <> CorreccionNombreImportacion.NombreEfectivo(_archivo) OrElse stagingRef <> _archivo.StagingRef OrElse Not HexadecimalValido(stagingRef, 32) OrElse _archivo.EstadoRecepcion <> "RECIBIDO" OrElse _archivo.BytesRecibidos <> _archivo.BytesPrevistos OrElse Not HexadecimalValido(_archivo.ContenidoHash, 64) Then Throw Invalida()
        Dim raiz = RaizTrabajo(), dueno = Guid.NewGuid().ToString("N")
        Dim carpeta = Path.Combine(raiz, dueno), copia = Path.Combine(carpeta, nombre)
        Dim retenidos As List(Of SafeFileHandle) = Nothing, marcador As FileStream = Nothing
        Dim trabajo As TrabajoPrivado = Nothing
        Try
            ExigirProveedorLocalV2(raiz)
            AsegurarDirectorio(raiz)
            'Fijar el padre antes de crear una carpeta nueva de propiedad exclusiva.
            retenidos = FijarDirectoriosV2(raiz)
            If Not CreateDirectoryW(carpeta, IntPtr.Zero) Then Throw Conflicto()
            Dim nuevos = FijarDirectoriosV2(carpeta)
            If IdentidadNativaV2(InformacionV2(retenidos(retenidos.Count - 1), True)) <> IdentidadNativaV2(InformacionV2(nuevos(nuevos.Count - 2), True)) Then
                For Each h In nuevos
                    h.Dispose()
                Next
                Throw Incierto()
            End If
            For Each h In retenidos
                h.Dispose()
            Next
            retenidos = nuevos
            marcador = New FileStream(Path.Combine(carpeta, MarcadorTrabajo), FileMode.CreateNew, FileAccess.ReadWrite, FileShare.None)
            Dim identidad = IdentidadNativaV2(InformacionV2(retenidos(retenidos.Count - 1), True))
            Dim identidadRaiz = IdentidadNativaV2(InformacionV2(retenidos(retenidos.Count - 2), True))
            Dim meta = String.Join(vbLf, {"DOC133-WORK-V1", dueno, nombre, identidad, identidadRaiz, _archivo.ContenidoHash, _archivo.BytesPrevistos})
            Dim datos = Encoding.UTF8.GetBytes(meta)
            marcador.Write(datos, 0, datos.Length) : marcador.Flush(True)
            trabajo = New TrabajoPrivado(carpeta, copia, marcador, retenidos)
            marcador = Nothing : retenidos = Nothing
            Dim originales = CarpetaLote(contexto)
            ExigirSinEnlaces(originales)
            If Not Directory.Exists(originales) Then Throw Incierto()
            Using bloqueo = BloquearLote(originales)
                Dim original = Ruta(CarpetaArchivo(contexto), stagingRef & ".bin")
                Dim esperado = ExigirArchivo(), prueba = VerificarCompleto(original, stagingRef, esperado)
                If prueba.ContenidoHash <> _archivo.ContenidoHash Then Throw Incierto()
                trabajo.Validar()
                ExigirEspacio(carpeta, esperado)
                Using entrada As New FileStream(original, FileMode.Open, FileAccess.Read, FileShare.Read),
                    salida As New FileStream(copia, FileMode.CreateNew, FileAccess.Write, FileShare.None)
                    If CopiarAcotado(entrada, salida, esperado) <> _archivo.ContenidoHash Then Throw Incierto()
                    salida.Flush(True)
                End Using
                trabajo.Validar()
            End Using
            Return trabajo
        Catch ex As PathTooLongException
            If trabajo IsNot Nothing Then trabajo.Dispose()
            Throw RutaTrabajoNoAdmitida()
        Catch
            If trabajo IsNot Nothing Then trabajo.Dispose()
            Throw
        Finally
            If marcador IsNot Nothing Then marcador.Dispose()
            If retenidos IsNot Nothing Then
                For Each h In retenidos
                    h.Dispose()
                Next
            End If
        End Try
    End Function

    'Retiro local de UN GUID explícito. Nunca enumera ni borra árboles de staging.
    Friend Shared Function RetirarTrabajoHuerfano(raizAplicacion As String, dueno As String, ahora As DateTime) As Boolean
        If Not HexadecimalValido(dueno, 32) OrElse Not Path.IsPathRooted(raizAplicacion) OrElse ahora.Kind <> DateTimeKind.Utc Then Throw Invalida()
        Dim raiz = Path.GetFullPath(Path.Combine(raizAplicacion, "App_Data", "ICWork")), carpeta = Path.Combine(raiz, dueno)
        If Not Directory.Exists(carpeta) Then Return False
        ExigirProveedorLocalV2(carpeta)
        Dim retenidos = FijarDirectoriosV2(carpeta), marcador As FileStream = Nothing
        Dim trabajo As TrabajoPrivado = Nothing
        Try
            Dim rutaMarcador = Path.Combine(carpeta, MarcadorTrabajo)
            ExigirSinEnlaces(rutaMarcador)
            marcador = New FileStream(rutaMarcador, FileMode.Open, FileAccess.ReadWrite, FileShare.None)
            InformacionV2(marcador.SafeFileHandle, False)
            If marcador.Length <= 0 OrElse marcador.Length > 1024 OrElse File.GetCreationTimeUtc(rutaMarcador) > ahora.AddHours(-24) Then Return False
            Dim datos(CInt(marcador.Length) - 1) As Byte
            Dim leidos = 0
            While leidos < datos.Length
                Dim n = marcador.Read(datos, leidos, datos.Length - leidos)
                If n = 0 Then Throw Incierto()
                leidos += n
            End While
            Dim meta = Encoding.UTF8.GetString(datos).Split(ChrW(10))
            If meta.Length <> 7 OrElse meta(0) <> "DOC133-WORK-V1" OrElse meta(1) <> dueno OrElse meta(3) <> IdentidadNativaV2(InformacionV2(retenidos(retenidos.Count - 1), True)) OrElse meta(4) <> IdentidadNativaV2(InformacionV2(retenidos(retenidos.Count - 2), True)) OrElse Not HexadecimalValido(meta(5), 64) Then Throw Incierto()
            ExigirNombre(meta(2))
            Dim bytes As ULong
            If Not ULong.TryParse(meta(6), NumberStyles.None, CultureInfo.InvariantCulture, bytes) OrElse bytes = 0 OrElse bytes >= CULng(Long.MaxValue) Then Throw Incierto()
            Dim copia = Path.Combine(carpeta, meta(2))
            ExigirSinEnlaces(copia)
            If File.Exists(copia) Then
                Using entrada As New FileStream(copia, FileMode.Open, FileAccess.Read, FileShare.None)
                    InformacionV2(entrada.SafeFileHandle, False)
                    If CULng(entrada.Length) <> bytes OrElse CopiarAcotado(entrada, Stream.Null, bytes) <> meta(5) Then Throw Incierto()
                End Using
            End If
            trabajo = New TrabajoPrivado(carpeta, copia, marcador, retenidos)
            marcador = Nothing : retenidos = Nothing
            trabajo.Dispose()
            Return Not Directory.Exists(carpeta)
        Finally
            If marcador IsNot Nothing Then marcador.Dispose()
            If retenidos IsNot Nothing Then
                For Each h In retenidos
                    h.Dispose()
                Next
            End If
        End Try
    End Function

    Private NotInheritable Class TrabajoPrivado
        Implements ICopiaTrabajoImportacion
        Private ReadOnly _carpeta As String, _copia As String, _marcadorIdentidad As String
        Private _marcador As FileStream, _handles As List(Of SafeFileHandle)
        Public Sub New(carpeta As String, copia As String, marcador As FileStream, retenidos As List(Of SafeFileHandle))
            _carpeta = carpeta : _copia = copia : _marcador = marcador : _handles = retenidos
            _marcadorIdentidad = IdentidadNativaV2(InformacionV2(marcador.SafeFileHandle, False))
        End Sub
        Public ReadOnly Property Ruta As String Implements ICopiaTrabajoImportacion.Ruta
            Get
                Validar()
                Return _copia
            End Get
        End Property
        Public Sub Validar() Implements ICopiaTrabajoImportacion.Validar
            If _marcador Is Nothing OrElse _handles Is Nothing Then Throw Conflicto()
            ExigirRutaHandleV2(_marcador.SafeFileHandle, Path.Combine(_carpeta, MarcadorTrabajo))
            If IdentidadNativaV2(InformacionV2(_marcador.SafeFileHandle, False)) <> _marcadorIdentidad Then Throw Incierto()
            For Each h In _handles
                InformacionV2(h, True)
            Next
            ExigirRutaHandleV2(_handles(_handles.Count - 1), _carpeta)
        End Sub
        Public Sub Dispose() Implements IDisposable.Dispose
            If _marcador Is Nothing Then Return
            Dim retirar As Boolean = False
            Try
                Validar()
                ExigirSinEnlaces(_copia)
                File.Delete(_copia)
                retirar = True
            Catch ex As Exception When TypeOf ex Is IOException OrElse TypeOf ex Is UnauthorizedAccessException OrElse TypeOf ex Is PerfilImportacionException
                'La limpieza de una copia no degrada un resultado ya confirmado.
                DiagnosticoOperacionImportacion.RegistrarTecnico(ex, "ALMACENAMIENTO", punto:="OPERACION_CONTROL")
            Finally
                _marcador.Dispose() : _marcador = Nothing
            End Try
            Try
                If retirar Then
                    ExigirSinEnlaces(Path.Combine(_carpeta, MarcadorTrabajo))
                    File.Delete(Path.Combine(_carpeta, MarcadorTrabajo))
                End If
            Catch ex As IOException
                retirar = False
            Catch ex As UnauthorizedAccessException
                retirar = False
            Finally
                For Each h In _handles
                    h.Dispose()
                Next
                _handles = Nothing
            End Try
            If retirar Then
                Try
                    ExigirSinEnlaces(_carpeta)
                    Directory.Delete(_carpeta, False)
                Catch ex As IOException
                Catch ex As UnauthorizedAccessException
                End Try
            End If
        End Sub
    End Class
End Class
