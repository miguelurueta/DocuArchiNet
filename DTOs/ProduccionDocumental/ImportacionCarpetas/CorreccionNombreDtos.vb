Option Strict On
Imports System.Collections.Generic

Public Class ConsultarCorreccionNombreSolicitud
    Public Property loteId As String
    Public Property archivoId As String
    Public Property claveOperacion As String
End Class

Public Class CorregirNombreArchivoSolicitud
    Public Property loteId As String
    Public Property archivoId As String
    Public Property revisionArchivoEsperada As UInteger
    Public Property revisionLoteEsperada As UInteger
    Public Property versionCorreccionEsperada As UInteger
    Public Property claveOperacion As String
    Public Property nombrePropuesto As String
    Public Property motivo As String
End Class

Public Class CorreccionNombreArchivoResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property nombreOriginal As String
    Public Property nombreEfectivo As String
    Public Property versionCorreccion As UInteger
    Public Property revisionArchivo As UInteger
    Public Property revisionLote As UInteger
    Public Property elegible As Boolean
    Public Property codigo As String
    Public Property requiereIndices As Boolean
    Public Property alcance As String = "La corrección cambia el nombre de almacenamiento. La tipología y los índices del plan se conservan."
    Public Property resultadoOperacion As CorreccionNombreOperacionResultado
End Class

Public Class CorreccionNombreOperacionResultado
    Public Property claveOperacion As String
    Public Property nombre As String
    Public Property versionCorreccion As UInteger
    Public Property revisionArchivo As UInteger
    Public Property revisionLote As UInteger
End Class
