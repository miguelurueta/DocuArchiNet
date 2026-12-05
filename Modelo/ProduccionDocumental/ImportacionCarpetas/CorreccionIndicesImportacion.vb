Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Linq
Imports System.Text.RegularExpressions

Public Class ValorIndiceCorregidoImportacion
    Public Property DestinoRef As String
    Public Property CapacidadHash As String
    Public Property Valor As String
End Class

'Proyección privada. El plan y sus valores originales no se reescriben.
Public Class IndicesAlmacenamientoImportacion
    Public Property ArchivoId As String
    Public Property Version As UInteger
    Public Property ValoresHistoricosHash As String
    Public Property Valores As New List(Of ValorIndiceCorregidoImportacion)()
    Public Property Huella As String
End Class

Public Class CorreccionIndicesRegistroImportacion
    Public Property LoteId As String
    Public Property RaizId As String
    Public Property ArchivoId As String
    Public Property Contexto As ContextoImportacionCarpetas
    Public Property PlanId As String
    Public Property SnapshotHash As String
    Public Property Indices As IndicesAlmacenamientoImportacion
    Public Property Cambios As New List(Of CambioIndiceImportacion)()
    Public Property Nombre As CorreccionNombreRegistroImportacion
    Public Property VersionNombre As UInteger
    Public Property ClaveOperacion As String
    Public Property SolicitudHash As String
    Public Property Motivo As String
    Public Property RevisionArchivoAnterior As UInteger
    Public Property RevisionLoteAnterior As UInteger
    Public Property RevisionArchivo As UInteger
    Public Property RevisionLote As UInteger
    Public Property FechaUtc As String
End Class

Public Class VinculoIndicesIntentoImportacion
    Public Property IntentoId As String
    Public Property ArchivoId As String
    Public Property Indices As IndicesAlmacenamientoImportacion
    Public Property Nombre As NombreAlmacenamientoImportacion
    Public Property Objetivo As ObjetivoNombreListadoDocumental
    Public Property Valores As New List(Of ValorReglaPerfilImportacion)()
    Public Property SolicitudAnteriorHash As String
    Public Property SolicitudHash As String
    Public Property Huella As String
End Class

Public Class VistaCorreccionIndicesImportacion
    Public Property Base As VistaCorreccionNombreImportacion
    Public Property EsquemaDisponible As Boolean
    Public Property Vigente As CorreccionIndicesRegistroImportacion
    Public Property ResultadoOperacion As CorreccionIndicesRegistroImportacion
End Class

Public Interface ICorreccionIndicesImportacionRepository
    Function ConsultarIndices(contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, clave As String) As VistaCorreccionIndicesImportacion
    Function CorregirIndices(contexto As ContextoImportacionCarpetas, esperada As VistaCorreccionIndicesImportacion, solicitud As CorregirIndicesArchivoSolicitud, propuesta As IndicesAlmacenamientoImportacion, camposNombre As List(Of String), reautorizar As Action) As CorreccionIndicesRegistroImportacion
End Interface

Public NotInheritable Class CorreccionIndicesImportacion
    Private Sub New()
    End Sub

    Public Shared Function Crear(archivo As ArchivoImportacionCarpetas, version As UInteger, valores As List(Of ValorIndiceCorregidoImportacion)) As IndicesAlmacenamientoImportacion
        If archivo Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(archivo.ArchivoId) OrElse Not archivo.ValoresEfectivosFijados OrElse archivo.ValoresEfectivos Is Nothing OrElse version = 0 OrElse version >= UInteger.MaxValue - 1UI OrElse valores Is Nothing OrElse valores.Count = 0 OrElse valores.Count > archivo.ValoresEfectivos.Count Then Throw Invalida()
        Dim referencias As New HashSet(Of String)(StringComparer.Ordinal)
        For Each valor In valores
            If valor Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(valor.DestinoRef) OrElse Not referencias.Add(valor.DestinoRef) OrElse valor.Valor Is Nothing OrElse valor.Valor.Length > 4096 OrElse Not HashValido(valor.CapacidadHash) Then Throw Invalida()
            Dim originales = archivo.ValoresEfectivos.Where(Function(v) v IsNot Nothing AndAlso v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = valor.DestinoRef).ToList()
            If originales.Count <> 1 OrElse originales(0).Diferido OrElse originales(0).FuenteTipo <> "ARCHIVO" OrElse originales(0).TipoValor <> "TEXTO" Then Throw Invalida()
            If archivo.NombreAlmacenamiento IsNot Nothing AndAlso archivo.NombreAlmacenamiento.CamposNombre.Contains(valor.DestinoRef, StringComparer.Ordinal) Then Throw Invalida()
        Next
        Dim resultado As New IndicesAlmacenamientoImportacion With {.ArchivoId = archivo.ArchivoId, .Version = version,
            .ValoresHistoricosHash = CorreccionNombreImportacion.Huella(archivo.ValoresEfectivos),
            .Valores = valores.OrderBy(Function(v) v.DestinoRef, StringComparer.Ordinal).Select(Function(v) New ValorIndiceCorregidoImportacion With {.DestinoRef = v.DestinoRef, .CapacidadHash = v.CapacidadHash, .Valor = v.Valor}).ToList()}
        resultado.Huella = CorreccionNombreImportacion.Huella(New With {resultado.ArchivoId, resultado.Version, resultado.ValoresHistoricosHash, resultado.Valores})
        Return resultado
    End Function

    Public Shared Sub Validar(archivo As ArchivoImportacionCarpetas, indices As IndicesAlmacenamientoImportacion)
        If indices Is Nothing Then Throw Invalida()
        If PerfilImportacionJson.Escribir(Crear(archivo, indices.Version, indices.Valores)) <> PerfilImportacionJson.Escribir(indices) Then Throw Invalida()
    End Sub

    Public Shared Sub ValidarSolicitud(s As CorregirIndicesArchivoSolicitud)
        If s Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.archivoId) OrElse Not CorreccionNombreImportacion.RevisionValida(s.revisionArchivoEsperada) OrElse Not CorreccionNombreImportacion.RevisionValida(s.revisionLoteEsperada) OrElse s.versionIndicesEsperada >= UInteger.MaxValue - 2UI OrElse s.versionNombreEsperada >= UInteger.MaxValue - 2UI OrElse Not CorreccionNombreImportacion.ClaveValida(s.claveOperacion) OrElse String.IsNullOrWhiteSpace(s.motivo) OrElse s.motivo.Length > 500 OrElse s.motivo.Any(Function(c) Char.IsControl(c)) OrElse s.cambios Is Nothing OrElse s.cambios.Count = 0 OrElse s.cambios.Count > 256 Then Throw Invalida()
        Dim referencias As New HashSet(Of String)(StringComparer.Ordinal)
        For Each cambio In s.cambios
            If cambio Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(cambio.destinoRef) OrElse Not referencias.Add(cambio.destinoRef) OrElse cambio.valorAnteriorEsperado Is Nothing OrElse cambio.valorPropuesto Is Nothing OrElse cambio.valorAnteriorEsperado.Length > 4096 OrElse cambio.valorPropuesto.Length > 4096 OrElse Not HashValido(cambio.capacidadEsperada) OrElse String.Equals(cambio.valorAnteriorEsperado, cambio.valorPropuesto, StringComparison.Ordinal) Then Throw Invalida()
        Next
        If s.nombrePropuesto IsNot Nothing Then CorreccionNombreImportacion.ValidarPropuesto(s.nombrePropuesto)
    End Sub

    Public Shared Function SolicitudHash(s As CorregirIndicesArchivoSolicitud, contexto As ContextoImportacionCarpetas) As String
        ValidarSolicitud(s)
        Return CorreccionNombreImportacion.Huella(New With {s.loteId, s.archivoId, s.revisionArchivoEsperada, s.revisionLoteEsperada, s.versionIndicesEsperada, s.versionNombreEsperada, s.claveOperacion, s.motivo, s.nombrePropuesto,
            .cambios = s.cambios.OrderBy(Function(c) c.destinoRef, StringComparer.Ordinal).ToList(), contexto.UsuarioRef, contexto.AmbitoRef, contexto.NivelRef, contexto.SelloDestino})
    End Function

    Public Shared Function HashReclamacion(archivo As ArchivoImportacionCarpetas, anterior As String) As String
        If archivo Is Nothing OrElse anterior Is Nothing OrElse Not Regex.IsMatch(anterior, "\A[a-f0-9]{64}\z", RegexOptions.CultureInvariant) Then Throw Invalida()
        If archivo.IndicesAlmacenamiento Is Nothing Then Return anterior
        Validar(archivo, archivo.IndicesAlmacenamiento)
        Return CorreccionNombreImportacion.Huella(New With {.version = "INDICES_ALMACENAMIENTO_V1", .anterior = anterior, .indices = archivo.IndicesAlmacenamiento, .valores = CorreccionNombreImportacion.Huella(ProyeccionValoresAlmacenamientoImportacion.Valores(archivo))})
    End Function

    Public Shared Function CrearVinculo(archivo As ArchivoImportacionCarpetas, intentoId As String, anterior As String) As VinculoIndicesIntentoImportacion
        If archivo Is Nothing OrElse archivo.IndicesAlmacenamiento Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(intentoId) Then Throw Invalida()
        Dim vinculo As New VinculoIndicesIntentoImportacion With {.ArchivoId = archivo.ArchivoId, .IntentoId = intentoId,
            .Indices = PerfilImportacionJson.Leer(Of IndicesAlmacenamientoImportacion)(PerfilImportacionJson.Escribir(archivo.IndicesAlmacenamiento)),
            .Nombre = If(archivo.NombreAlmacenamiento Is Nothing, Nothing, PerfilImportacionJson.Leer(Of NombreAlmacenamientoImportacion)(PerfilImportacionJson.Escribir(archivo.NombreAlmacenamiento))),
            .Objetivo = If(archivo.ObjetivoNombreListado Is Nothing, Nothing, PerfilImportacionJson.Leer(Of ObjetivoNombreListadoDocumental)(PerfilImportacionJson.Escribir(archivo.ObjetivoNombreListado))),
            .Valores = ProyeccionValoresAlmacenamientoImportacion.Valores(archivo), .SolicitudAnteriorHash = anterior, .SolicitudHash = HashReclamacion(archivo, anterior)}
        vinculo.Huella = HuellaVinculo(vinculo)
        Return vinculo
    End Function

    Public Shared Function HuellaVinculo(v As VinculoIndicesIntentoImportacion) As String
        If v Is Nothing Then Throw Invalida()
        Return CorreccionNombreImportacion.Huella(New With {v.IntentoId, v.ArchivoId, v.Indices, v.Nombre, v.Objetivo, v.Valores, v.SolicitudAnteriorHash, v.SolicitudHash})
    End Function

    Public Shared Sub ValidarVinculo(archivo As ArchivoImportacionCarpetas, vinculo As VinculoIndicesIntentoImportacion)
        If vinculo Is Nothing OrElse PerfilImportacionJson.Escribir(CrearVinculo(archivo, vinculo.IntentoId, vinculo.SolicitudAnteriorHash)) <> PerfilImportacionJson.Escribir(vinculo) Then Throw Invalida()
    End Sub

    Public Shared Function HashValido(valor As String) As Boolean
        Return valor IsNot Nothing AndAlso Regex.IsMatch(valor, "\A[a-f0-9]{64}\z", RegexOptions.CultureInvariant)
    End Function

    Public Shared Function Invalida() As PerfilImportacionException
        Return New PerfilImportacionException("CORRECCION_NO_PERMITIDA", "El archivo no admite esta corrección de índices. Actualiza su estado y revisa sus intentos.")
    End Function
End Class
