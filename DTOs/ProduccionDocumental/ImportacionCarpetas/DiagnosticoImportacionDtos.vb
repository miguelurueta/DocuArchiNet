Option Strict On

Public Class ConsultarDiagnosticosImportacionSolicitud
    Public Property nivelRef As String
    Public Property loteId As String
    Public Property planId As String
    Public Property tipoRecurso As String
    Public Property recursoId As String
    Public Property operacionId As String
    Public Property antesDeId As String
    Public Property hastaId As String
    Public Property tamanoPagina As Integer = 20
End Class

Public Class PersistenciaDiagnosticoImportacionResultado
    Public Property operacionId As String
    Public Property estadoPersistencia As String
End Class
