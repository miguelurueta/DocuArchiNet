Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.IO
Imports System.Security.Cryptography

'Una llamada documental bajo una reserva nueva. Nunca reintenta el escritor.
Public Partial Class AdaptadorDocumentoImportacion
    Implements IAlmacenamientoDocumentoImportacion
    Private ReadOnly _autorizar As Action(Of ComandoAlmacenamientoCarpetas)
    Private ReadOnly _datos As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion)
    Private ReadOnly _iniciar As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, Boolean)
    Private ReadOnly _invocar As Action(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, String, SalidaAlmacenamientoLegacy)
    Private ReadOnly _verificar As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, Boolean)
    Private ReadOnly _registrar As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, ResultadoEfectoImportacion)
    Private ReadOnly _staging As IAlmacenStagingImportacion
    Private ReadOnly _nombreListado As AsignacionNombreListadoImportacion

    Friend Sub New(autorizar As Action(Of ComandoAlmacenamientoCarpetas), datos As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion), iniciar As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, Boolean), invocar As Action(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, String, SalidaAlmacenamientoLegacy), verificar As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, Boolean), registrar As Func(Of ComandoAlmacenamientoCarpetas, ResultadoEfectoImportacion, ResultadoEfectoImportacion), staging As IAlmacenStagingImportacion)
        If autorizar Is Nothing OrElse datos Is Nothing OrElse iniciar Is Nothing OrElse invocar Is Nothing OrElse verificar Is Nothing OrElse registrar Is Nothing OrElse staging Is Nothing Then Throw New ArgumentNullException()
        _autorizar = autorizar : _datos = datos : _iniciar = iniciar : _invocar = invocar : _verificar = verificar : _registrar = registrar : _staging = staging
    End Sub

    Public Function Almacenar(contexto As ContextoImportacionCarpetas, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas, snapshot As SnapshotPerfilImportacionOperativa, intento As IntentoImportacionCarpetas) As ResultadoEfectoImportacion Implements IAlmacenamientoDocumentoImportacion.Almacenar
        Dim comando = ComandoAlmacenamientoCarpetas.Preparar(contexto, raiz, archivo, snapshot, intento)
        contexto = comando.Contexto : raiz = comando.Raiz : archivo = comando.Archivo
        _autorizar(comando)
        Dim datos = Copiar(_datos(comando))
        comando.ValidarDatos(datos)
        If comando.NombreListadoDocumental IsNot Nothing Then
            If _nombreListado Is Nothing Then Throw New PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE", "La asignación del nombre del listado no está compuesta.")
            _nombreListado.ValidarCapacidad(comando)
        End If
        _autorizar(comando)
        If Not _iniciar(comando, Copiar(datos)) Then Throw New PerfilImportacionException("CONFLICTO_REVISION", "El intento ya no puede iniciar almacenamiento.")
        intento.EsNuevaReserva = False
        Dim resultado As New ResultadoEfectoImportacion With {.Estado = "INCIERTO", .Codigo = "RESULTADO_INCIERTO", .Mensaje = "El almacenamiento requiere comprobacion antes de cualquier repeticion.", .Expediente = comando.Raiz.IdentidadExpediente, .OrigenGabinete = comando.Snapshot.Configuracion.OrigenGabinete, .GabineteId = comando.Snapshot.Configuracion.GabineteId.Value.ToString(CultureInfo.InvariantCulture), .ValoresEfectivos = comando.ValoresAlmacenamiento}
        Dim retenido As IRetencionVerificadaImportacion = Nothing
        Dim salida As New SalidaAlmacenamientoLegacy()
        Dim concluida As Boolean = False
        Try
            Try
                _autorizar(comando)
                retenido = _staging.ConservarVerificado(contexto)
                If retenido Is Nothing OrElse retenido.Recepcion Is Nothing OrElse retenido.Recepcion.StagingRef <> archivo.StagingRef OrElse retenido.Recepcion.ContenidoHash <> archivo.ContenidoHash OrElse retenido.Recepcion.BytesRecibidos <> archivo.BytesPrevistos Then Throw New IOException()
                Dim copia = _staging.CrearCopiaTrabajo(contexto, archivo.StagingRef, comando.NombreEfectivo)
                VerificarCopia(comando, copia)
                _autorizar(comando)
                _invocar(comando, Copiar(datos), copia, salida)
                concluida = True
            Catch ex As Exception
                DiagnosticoOperacionImportacion.Registrar(ex, "ALMACENAMIENTO", punto:="ESCRITOR_DOCUMENTO")
                'Sin mensajes legacy, SQL o paths en evidencia publica.
            End Try
            If salida.DocumentoId > 0 Then resultado.DocumentoId = salida.DocumentoId.ToString(CultureInfo.InvariantCulture)
            If salida.InventarioId > 0 Then resultado.InventarioId = salida.InventarioId.ToString(CultureInfo.InvariantCulture)
            If RetornoDocumentalConfirmable(comando, datos, salida, concluida) Then
                Try
                    _autorizar(comando)
                    If comando.NombreListadoDocumental IsNot Nothing Then
                        'El retorno propio y el checkpoint INCIERTO quedan en
                        'el mismo commit RA, recuperable por la interfaz V1.
                        _nombreListado.ObservarRetornoV1(comando, Copiar(resultado))
                        _nombreListado.Completar(comando, Copiar(datos), Copiar(resultado))
                    End If
                    If _verificar(comando, Copiar(datos), Copiar(resultado)) Then
                        resultado.Estado = "CONFIRMADO" : resultado.Codigo = "DOCUMENTO_CONFIRMADO"
                        resultado.Mensaje = "Documento, gabinete e incorporacion comprobados en el expediente confirmado."
                    Else
                        DiagnosticoOperacionImportacion.Registrar(DiagnosticoOperacionImportacion.Fallo("RESULTADO_INCIERTO", "almacenamiento", "COMPROBACION_DOCUMENTO_NO_COINCIDE"), "ALMACENAMIENTO", punto:="VERIFICACION_DOCUMENTO")
                    End If
                Catch ex As Exception
                    DiagnosticoOperacionImportacion.Registrar(ex, "ALMACENAMIENTO", punto:="VERIFICACION_DOCUMENTO")
                    'Mantener evidencia y estado incierto si no se puede verificar.
                End Try
            End If
            Try
                Dim guardado = _registrar(comando, Copiar(resultado))
                If guardado IsNot Nothing AndAlso PerfilImportacionJson.Escribir(guardado) = PerfilImportacionJson.Escribir(resultado) Then Return guardado
                'DIAG-IC-09: observar el acuse sin modificar el resultado durable.
                DiagnosticoOperacionImportacion.RegistrarMotivo(If(guardado Is Nothing, "ACUSE_DOCUMENTO_AUSENTE", "ACUSE_DOCUMENTO_INCOMPATIBLE"), "ALMACENAMIENTO", "CHECKPOINT_DOCUMENTO", "almacenamiento")
            Catch ex As Exception
                DiagnosticoOperacionImportacion.Registrar(ex, "ALMACENAMIENTO", punto:="CHECKPOINT_DOCUMENTO")
                'Un checkpoint sin respuesta puede haber confirmado; consultar.
            End Try
            resultado.Estado = "INCIERTO" : resultado.Codigo = "RESULTADO_INCIERTO"
            resultado.Mensaje = "El almacenamiento requiere comprobacion antes de cualquier repeticion."
            Return resultado
        Finally
            If retenido IsNot Nothing Then retenido.Dispose()
        End Try
    End Function
    Private Shared Function RetornoDocumentalConfirmable(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, salida As SalidaAlmacenamientoLegacy, concluida As Boolean) As Boolean
        Dim motivo As String = Nothing
        If Not concluida OrElse salida.Respuesta <> "YES" Then
            motivo = "RETORNO_DOCUMENTAL_NO_CONFIRMADO"
        ElseIf salida.DocumentoId <= 0 OrElse salida.InventarioId <= 0 OrElse salida.NombreArchivo <> comando.NombreEfectivo OrElse salida.GabineteNombre <> datos.GabineteNombre Then
            motivo = "RETORNO_DOCUMENTAL_INCOMPLETO"
        End If
        If motivo Is Nothing Then Return True
        DiagnosticoOperacionImportacion.Registrar(DiagnosticoOperacionImportacion.Fallo("RESULTADO_INCIERTO", "almacenamiento", motivo), "ALMACENAMIENTO", punto:="ESCRITOR_DOCUMENTO")
        ObservarRetornoLegacy(salida)
        Return False
    End Function
    Private Shared Sub ObservarRetornoLegacy(salida As SalidaAlmacenamientoLegacy)
        If salida.Respuesta = "YES" AndAlso salida.DocumentoId > 0 AndAlso salida.InventarioId > 0 Then Return
        Dim motivo As String
        Select Case salida.Respuesta
            Case "PRODUCCION_CARGA_ARCHIVO_NO_DISPONIBLE" : motivo = "LEGACY_ARCHIVO_NO_DISPONIBLE"
            Case "PRODUCCION_CARGA_EXPEDIENTE_INVALIDO" : motivo = "LEGACY_EXPEDIENTE_INVALIDO"
            Case "PRODUCCION_CARGA_CONTEXTO_INVALIDO" : motivo = "LEGACY_CONTEXTO_INVALIDO"
            Case "PRODUCCION_CARGA_CLASE_DOCUMENTAL_INVALIDA" : motivo = "LEGACY_CLASE_DOCUMENTAL_INVALIDA"
            Case "PRODUCCION_CARGA_FECHA_INVALIDA" : motivo = "LEGACY_FECHA_INVALIDA"
            Case "PRODUCCION_CARGA_INDICE_GABINETE_INVALIDO" : motivo = "LEGACY_INDICE_GABINETE_INVALIDO"
            Case "PRODUCCION_CARGA_EXTENSION_INVALIDA" : motivo = "LEGACY_EXTENSION_INVALIDA"
            Case "PRODUCCION_CARGA_PERSISTENCIA_RECHAZADA" : motivo = "LEGACY_PERSISTENCIA_RECHAZADA"
            Case "PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO" : motivo = "LEGACY_ALMACENAMIENTO_RECHAZADO"
            Case Else : motivo = "LIMITE_LEGACY_NO_DETALLADO"
        End Select
        DiagnosticoOperacionImportacion.RegistrarMotivo(motivo, "ALMACENAMIENTO", "ESCRITOR_DOCUMENTO", "almacenamiento")
    End Sub
    Private Shared Sub VerificarCopia(comando As ComandoAlmacenamientoCarpetas, ruta As String)
        If String.IsNullOrWhiteSpace(ruta) OrElse Not Path.IsPathRooted(ruta) OrElse Path.GetFileName(ruta) <> comando.NombreEfectivo Then Throw New IOException()
        Using entrada As New FileStream(ruta, FileMode.Open, FileAccess.Read, FileShare.Read), sha = SHA256.Create()
            If entrada.Length.ToString(CultureInfo.InvariantCulture) <> comando.Archivo.BytesPrevistos OrElse BitConverter.ToString(sha.ComputeHash(entrada)).Replace("-", "").ToLowerInvariant() <> comando.Archivo.ContenidoHash Then Throw New IOException()
        End Using
    End Sub
    Private Shared Function Copiar(Of T)(valor As T) As T
        Return PerfilImportacionJson.Leer(Of T)(PerfilImportacionJson.Escribir(valor))
    End Function
End Class

Public Class SalidaAlmacenamientoLegacy
    Public Property Respuesta As String
    Public Property DocumentoId As Integer
    Public Property InventarioId As Long
    Public Property NombreArchivo As String
    Public Property GabineteNombre As String
End Class
