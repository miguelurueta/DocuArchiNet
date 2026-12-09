Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.IO
Imports System.Linq
Imports System.Security.Cryptography
Imports System.Text
Imports System.Text.RegularExpressions

'Contrato interno separado del plan y de la recepción. Nunca se acepta por HTTP.
Public Class NombreAlmacenamientoImportacion
    Public Property ArchivoId As String
    Public Property Version As UInteger
    Public Property Nombre As String
    Public Property CamposNombre As New List(Of String)()
    Public Property Huella As String
End Class

Public Class CorreccionNombreRegistroImportacion
    Public Property LoteId As String
    Public Property RaizId As String
    Public Property ArchivoId As String
    Public Property NombreOriginal As String
    Public Property NombreAnterior As String
    Public Property Nombre As NombreAlmacenamientoImportacion
    Public Property UsuarioRef As String
    Public Property AmbitoRef As String
    Public Property NivelRef As String
    Public Property SelloDestino As String
    Public Property Motivo As String
    Public Property ClaveOperacion As String
    Public Property SolicitudHash As String
    Public Property RevisionArchivoAnterior As UInteger
    Public Property RevisionLoteAnterior As UInteger
    Public Property RevisionArchivo As UInteger
    Public Property RevisionLote As UInteger
    Public Property FechaUtc As String
End Class

Public Class VinculoNombreIntentoImportacion
    Public Property IntentoId As String
    Public Property ArchivoId As String
    Public Property Nombre As NombreAlmacenamientoImportacion
    Public Property ValoresHistoricosHash As String
    Public Property ValoresAlmacenamiento As New List(Of ValorReglaPerfilImportacion)()
    Public Property Huella As String
    Public Property SolicitudBaseHash As String
    Public Property SolicitudHash As String
End Class

Public Class VistaCorreccionNombreImportacion
    Public Property Lote As LoteImportacionCarpetas
    Public Property Raiz As RaizImportacionCarpetas
    Public Property Archivo As ArchivoImportacionCarpetas
    Public Property Vigente As CorreccionNombreRegistroImportacion
    Public Property ResultadoOperacion As CorreccionNombreRegistroImportacion
    Public Property EsquemaDisponible As Boolean
    Public Property HayEscritoresOIncertidumbre As Boolean
    Public Property HistorialSinInicio As Boolean
    'Candidatura de lectura; la escritura mantiene exclusiones físicas actuales.
    Public Property CapacidadIndependiente As Boolean
    Public Property SeguridadIndependienteHash As String
End Class

Public Interface ICorreccionNombreImportacionRepository
    Function ConsultarCorreccion(contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, clave As String) As VistaCorreccionNombreImportacion
    Function CorregirNombre(contexto As ContextoImportacionCarpetas, esperada As VistaCorreccionNombreImportacion, solicitud As CorregirNombreArchivoSolicitud, camposNombre As List(Of String), reautorizar As Action) As CorreccionNombreRegistroImportacion
End Interface

Public NotInheritable Class CorreccionNombreImportacion
    Private Sub New()
    End Sub

    Public Shared Function Huella(valor As Object) As String
        Using sha = SHA256.Create()
            Return BitConverter.ToString(sha.ComputeHash(Encoding.ASCII.GetBytes(PerfilImportacionJson.Escribir(valor)))).Replace("-", "").ToLowerInvariant()
        End Using
    End Function

    Public Shared Function NombreEfectivo(archivo As ArchivoImportacionCarpetas) As String
        If archivo Is Nothing Then Throw Invalida()
        If archivo.NombreAlmacenamiento Is Nothing Then Return archivo.NombreOriginal
        ValidarNombre(archivo.NombreAlmacenamiento, archivo.ArchivoId)
        Return archivo.NombreAlmacenamiento.Nombre
    End Function

    Public Shared Function MismoNombre(a As NombreAlmacenamientoImportacion, b As NombreAlmacenamientoImportacion) As Boolean
        If a Is Nothing OrElse b Is Nothing Then Return a Is Nothing AndAlso b Is Nothing
        Return PerfilImportacionJson.Escribir(a) = PerfilImportacionJson.Escribir(b)
    End Function

    Public Shared Function ClonarArchivo(archivo As ArchivoImportacionCarpetas) As ArchivoImportacionCarpetas
        If archivo Is Nothing Then Return Nothing
        Dim copia = PerfilImportacionJson.Leer(Of ArchivoImportacionCarpetas)(PerfilImportacionJson.Escribir(archivo))
        copia.ProcedenciaVerificada = archivo.ProcedenciaVerificada
        If archivo.NombreAlmacenamiento IsNot Nothing Then copia.NombreAlmacenamiento = PerfilImportacionJson.Leer(Of NombreAlmacenamientoImportacion)(PerfilImportacionJson.Escribir(archivo.NombreAlmacenamiento))
        If archivo.IndicesAlmacenamiento IsNot Nothing Then copia.IndicesAlmacenamiento = PerfilImportacionJson.Leer(Of IndicesAlmacenamientoImportacion)(PerfilImportacionJson.Escribir(archivo.IndicesAlmacenamiento))
        Return copia
    End Function

    Public Shared Function CrearNombre(archivoId As String, version As UInteger, nombre As String, campos As List(Of String)) As NombreAlmacenamientoImportacion
        If Not ValidadorPerfilImportacion.ReferenciaValida(archivoId) OrElse version = 0 OrElse campos Is Nothing OrElse campos.Count > 1 OrElse campos.Any(Function(c) Not ValidadorPerfilImportacion.ReferenciaValida(c)) Then Throw Invalida()
        ValidarPropuesto(nombre)
        Dim resultado As New NombreAlmacenamientoImportacion With {.ArchivoId = archivoId, .Version = version, .Nombre = nombre, .CamposNombre = campos.ToList()}
        resultado.Huella = Huella(New With {resultado.ArchivoId, resultado.Version, resultado.Nombre, resultado.CamposNombre})
        Return resultado
    End Function

    Public Shared Sub ValidarNombre(nombre As NombreAlmacenamientoImportacion, archivoId As String)
        If nombre Is Nothing Then Throw Invalida()
        Dim esperado = CrearNombre(archivoId, nombre.Version, nombre.Nombre, nombre.CamposNombre)
        If nombre.ArchivoId <> archivoId OrElse nombre.Huella <> esperado.Huella Then Throw Invalida()
    End Sub

    'La clasificación y los valores históricos se conservan. Solo NOMBRE
    'automático, resuelto por metadatos autorizados, tiene proyección propia.
    Public Shared Function ValoresAlmacenamiento(archivo As ArchivoImportacionCarpetas) As List(Of ValorReglaPerfilImportacion)
        If archivo Is Nothing OrElse archivo.ValoresEfectivos Is Nothing Then Throw Invalida()
        Dim valores = PerfilImportacionJson.Leer(Of List(Of ValorReglaPerfilImportacion))(PerfilImportacionJson.Escribir(archivo.ValoresEfectivos))
        If archivo.NombreAlmacenamiento Is Nothing Then Return valores
        ValidarNombre(archivo.NombreAlmacenamiento, archivo.ArchivoId)
        For Each campo In archivo.NombreAlmacenamiento.CamposNombre
            Dim coincidentes = valores.Where(Function(v) v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = campo).ToList()
            If coincidentes.Count <> 1 OrElse coincidentes(0).Diferido OrElse Not String.Equals(coincidentes(0).Valor, archivo.NombreOriginal, StringComparison.Ordinal) Then Throw Invalida()
            coincidentes(0).Valor = archivo.NombreAlmacenamiento.Nombre
        Next
        Return valores
    End Function

    Public Shared Function HashReclamacion(archivo As ArchivoImportacionCarpetas, baseHash As String) As String
        If baseHash Is Nothing OrElse Not Regex.IsMatch(baseHash, "\A[a-f0-9]{64}\z", RegexOptions.CultureInvariant) OrElse archivo Is Nothing OrElse archivo.NombreAlmacenamiento Is Nothing Then Throw Invalida()
        Return Huella(New With {.original = baseHash, .nombre = archivo.NombreAlmacenamiento, .valores = Huella(ValoresAlmacenamiento(archivo))})
    End Function

    Public Shared Function CrearVinculo(archivo As ArchivoImportacionCarpetas, intentoId As String, baseHash As String) As VinculoNombreIntentoImportacion
        If archivo Is Nothing OrElse archivo.NombreAlmacenamiento Is Nothing OrElse Not archivo.ValoresEfectivosFijados OrElse Not ValidadorPerfilImportacion.ReferenciaValida(intentoId) Then Throw Invalida()
        Dim vinculo As New VinculoNombreIntentoImportacion With {.ArchivoId = archivo.ArchivoId, .IntentoId = intentoId,
            .Nombre = PerfilImportacionJson.Leer(Of NombreAlmacenamientoImportacion)(PerfilImportacionJson.Escribir(archivo.NombreAlmacenamiento)),
            .ValoresHistoricosHash = Huella(archivo.ValoresEfectivos), .ValoresAlmacenamiento = ValoresAlmacenamiento(archivo),
            .SolicitudBaseHash = baseHash, .SolicitudHash = HashReclamacion(archivo, baseHash)}
        vinculo.Huella = Huella(New With {vinculo.ArchivoId, vinculo.IntentoId, vinculo.Nombre, vinculo.ValoresHistoricosHash, vinculo.ValoresAlmacenamiento, vinculo.SolicitudBaseHash, vinculo.SolicitudHash})
        Return vinculo
    End Function

    Public Shared Sub ValidarVinculo(archivo As ArchivoImportacionCarpetas, vinculo As VinculoNombreIntentoImportacion)
        If archivo Is Nothing OrElse vinculo Is Nothing Then Throw Invalida()
        ValidarNombre(vinculo.Nombre, archivo.ArchivoId)
        Dim anterior = archivo.NombreAlmacenamiento
        Try
            archivo.NombreAlmacenamiento = vinculo.Nombre
            If PerfilImportacionJson.Escribir(CrearVinculo(archivo, vinculo.IntentoId, vinculo.SolicitudBaseHash)) <> PerfilImportacionJson.Escribir(vinculo) Then Throw Invalida()
        Finally
            archivo.NombreAlmacenamiento = anterior
        End Try
    End Sub

    Public Shared Sub ValidarPropuesto(nombre As String)
        If String.IsNullOrEmpty(nombre) OrElse nombre.Length > 160 OrElse nombre.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 OrElse nombre.Any(Function(c) Char.IsControl(c) OrElse Char.IsSurrogate(c)) OrElse nombre <> Path.GetFileName(nombre) OrElse nombre.Contains("|") OrElse nombre.Contains("'") OrElse nombre.Contains("""") OrElse nombre.EndsWith(".", StringComparison.Ordinal) OrElse nombre.EndsWith(" ", StringComparison.Ordinal) OrElse Not String.Equals(Path.GetExtension(nombre), ".pdf", StringComparison.OrdinalIgnoreCase) Then Throw NombreInvalido()
        Dim principal = nombre.Split("."c)(0).TrimEnd(" "c)
        If Regex.IsMatch(principal, "\A(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|COM[1-9¹²³]|LPT[1-9¹²³])\z", RegexOptions.IgnoreCase Or RegexOptions.CultureInvariant) Then Throw NombreInvalido()
    End Sub

    Public Shared Sub ValidarSolicitud(s As CorregirNombreArchivoSolicitud)
        If s Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.archivoId) OrElse Not RevisionValida(s.revisionArchivoEsperada) OrElse Not RevisionValida(s.revisionLoteEsperada) OrElse s.versionCorreccionEsperada >= UInteger.MaxValue - 1UI OrElse Not ClaveValida(s.claveOperacion) OrElse String.IsNullOrWhiteSpace(s.motivo) OrElse s.motivo.Length > 500 OrElse s.motivo.Any(Function(c) Char.IsControl(c)) Then Throw Invalida()
        ValidarPropuesto(s.nombrePropuesto)
    End Sub

    Public Shared Function ClaveValida(clave As String) As Boolean
        Return clave IsNot Nothing AndAlso Regex.IsMatch(clave, "\A[A-Za-z0-9_-]{1,64}\z", RegexOptions.CultureInvariant)
    End Function

    Public Shared Function RevisionValida(revision As UInteger) As Boolean
        Return revision > 0 AndAlso revision < UInteger.MaxValue - 1UI
    End Function

    Public Shared Function MotivoBloqueo(v As VistaCorreccionNombreImportacion) As String
        If v Is Nothing OrElse v.Lote Is Nothing OrElse v.Raiz Is Nothing OrElse v.Archivo Is Nothing Then Return "RECURSO_NO_DISPONIBLE"
        If Not v.EsquemaDisponible Then Return "ESQUEMA_NO_DISPONIBLE"
        Dim independiente = v.CapacidadIndependiente AndAlso v.Lote.ControlArchivos IsNot Nothing AndAlso v.Archivo.ProcedenciaVerificada AndAlso v.SeguridadIndependienteHash IsNot Nothing AndAlso Regex.IsMatch(v.SeguridadIndependienteHash, "\A[a-f0-9]{64}\z", RegexOptions.CultureInvariant)
        If Not ({"EN_CURSO", "DETENIDO", "PARCIAL"}.Contains(v.Lote.Estado) OrElse independiente AndAlso v.Lote.Estado = "PENDIENTE_VERIFICACION") OrElse Not ({"EXPEDIENTE_CONFIRMADO", "PARCIAL"}.Contains(v.Raiz.Estado) OrElse independiente AndAlso v.Raiz.Estado = "INCIERTO") OrElse v.Raiz.IdentidadExpediente Is Nothing Then Return "EXPEDIENTE_NO_DISPONIBLE"
        If (v.HayEscritoresOIncertidumbre AndAlso Not independiente) OrElse v.Raiz.IntentoActivoId IsNot Nothing OrElse v.Archivo.IntentoActivoId IsNot Nothing Then Return "OPERACION_EN_CURSO"
        If v.Archivo.EstadoRecepcion <> "RECIBIDO" OrElse v.Archivo.EstadoEfecto <> "NO_INICIADO" OrElse v.Archivo.Resultado IsNot Nothing OrElse Not v.HistorialSinInicio Then Return "CORRECCION_NO_PERMITIDA"
        If Not RevisionValida(v.Archivo.Revision) OrElse Not RevisionValida(v.Lote.Revision) OrElse v.Archivo.BytesRecibidos <> v.Archivo.BytesPrevistos OrElse String.IsNullOrEmpty(v.Archivo.StagingRef) OrElse String.IsNullOrEmpty(v.Archivo.ContenidoHash) Then Return "ORIGINAL_NO_COMPROBADO"
        Return Nothing
    End Function

    Public Shared Function SolicitudHash(s As CorregirNombreArchivoSolicitud, contexto As ContextoImportacionCarpetas) As String
        Return Huella(New With {.solicitud = s, contexto.UsuarioRef, contexto.AmbitoRef, contexto.NivelRef, contexto.SelloDestino})
    End Function

    Public Shared Function Invalida() As PerfilImportacionException
        Return New PerfilImportacionException("CORRECCION_NO_PERMITIDA", "El archivo no admite esta corrección. Actualiza su estado y revisa sus intentos.")
    End Function
    Private Shared Function NombreInvalido() As PerfilImportacionException
        Return New PerfilImportacionException("NOMBRE_ARCHIVO_INVALIDO", "Usa un nombre PDF válido, sin rutas, comillas ni caracteres incompatibles.")
    End Function
End Class
