Option Strict On
Imports System.Collections.Generic

Public Class DiferenciaRevisionDocumentoImportacion
    Public Property clave As String
    Public Property campo As String
    Public Property actual As String
    Public Property esperado As String
End Class
Public Class RevisionDocumentoImportacionResultado
    Public Property loteId As String
    Public Property raizId As String
    Public Property archivoId As String
    Public Property intentoId As String
    Public Property revisionLote As UInteger
    Public Property revisionRaiz As UInteger
    Public Property revisionArchivo As UInteger
    Public Property completa As Boolean
    Public Property coincide As Boolean
    Public Property codigo As String
    Public Property capacidadMetadatos As Boolean
    Public Property motivoCapacidad As String
    Public Property diferencias As New List(Of DiferenciaRevisionDocumentoImportacion)
    Public Property observacion As String
    Public Property caducaUtc As String
End Class
