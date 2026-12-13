Option Strict On
Public Class VerificarCerrarLoteSolicitud
    Public Property loteId As String
    Public Property revisionEsperada As UInteger
    Public Property claveOperacion As String
End Class
Public Class ConsultarResultadoCierreLoteSolicitud
    Public Property loteId As String
    Public Property claveOperacion As String
End Class
Public Class CierreLoteImportacionResultado
    Public Property loteId As String
    Public Property claveOperacion As String
    Public Property revisionLote As UInteger
    Public Property estado As String
    Public Property cerrado As Boolean
    Public Property repeticion As Boolean
    Public Property archivosVerificados As Integer
    Public Property totalArchivos As Integer
    Public Property codigo As String
    Public Property raizId As String
    Public Property archivoId As String
End Class
