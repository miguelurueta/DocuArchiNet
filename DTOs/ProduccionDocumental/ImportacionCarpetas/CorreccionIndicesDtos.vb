Option Strict On
Imports System.Collections.Generic

Public Class ConsultarCorreccionIndicesSolicitud
    Public Property loteId As String
    Public Property archivoId As String
    Public Property claveOperacion As String
End Class

Public Class CambioIndiceImportacion
    Public Property destinoRef As String
    Public Property capacidadEsperada As String
    Public Property valorAnteriorEsperado As String
    Public Property valorPropuesto As String
End Class

Public Class CorregirIndicesArchivoSolicitud
    Public Property loteId As String
    Public Property archivoId As String
    Public Property revisionArchivoEsperada As UInteger
    Public Property revisionLoteEsperada As UInteger
    Public Property versionIndicesEsperada As UInteger
    Public Property versionNombreEsperada As UInteger
    Public Property claveOperacion As String
    Public Property motivo As String
    Public Property cambios As New List(Of CambioIndiceImportacion)()
    Public Property nombrePropuesto As String
End Class

Public Class CampoCorreccionIndiceImportacion
    Public Property destinoRef As String
    Public Property capacidadHash As String
    Public Property etiqueta As String
    Public Property tipo As String = "TEXTO"
    Public Property longitudMaxima As Integer
    Public Property obligatorio As Boolean
    Public Property charset As String
    Public Property valorHistorico As String
    Public Property valorEfectivo As String
End Class

Public Class CorreccionIndicesArchivoResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property nombreOriginal As String
    Public Property nombreEfectivo As String
    Public Property revisionArchivo As UInteger
    Public Property revisionLote As UInteger
    Public Property versionIndices As UInteger
    Public Property versionNombre As UInteger
    Public Property elegible As Boolean
    Public Property codigo As String
    Public Property campos As New List(Of CampoCorreccionIndiceImportacion)()
    Public Property resultadoOperacion As CorreccionIndicesOperacionResultado
End Class

Public Class CorreccionIndicesOperacionResultado
    Public Property claveOperacion As String
    Public Property archivoId As String
    Public Property versionIndices As UInteger
    Public Property versionNombre As UInteger
    Public Property revisionArchivo As UInteger
    Public Property revisionLote As UInteger
End Class
