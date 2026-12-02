Option Strict On
Imports System
Imports System.Collections.Generic

'Observabilidad separada de las entidades y del diario documental.
Public Class RegistroDiagnosticoImportacion
    Public Property Contexto As ContextoImportacionCarpetas
    Public Property Observacion As New DiagnosticoPublicoImportacion()
End Class

Public Class DiagnosticoPublicoImportacion
    Public Property diagnosticoId As String
    Public Property operacionId As String
    Public Property ocurridoUtc As String
    Public Property fase As String
    Public Property codigo As String
    Public Property clasificacion As String
    Public Property certezaObservada As String
    Public Property planId As String
    Public Property loteId As String
    Public Property raizId As String
    Public Property archivoId As String
    Public Property intentoId As String
    Public Property detalleLimitado As Boolean
    Public Property puntos As New List(Of String)()
    Public Property incidencias As New List(Of IncidenciaPerfilImportacion)()
End Class

Public Class PaginaDiagnosticosImportacion
    Public Property disponible As Boolean
    Public Property hastaId As String
    Public Property siguienteCursor As String
    Public Property elementos As New List(Of DiagnosticoPublicoImportacion)()
End Class

Public Interface IDiagnosticoImportacionRepository
    Function GuardarDiagnostico(registro As RegistroDiagnosticoImportacion) As String
    Function ConsultarDiagnosticos(contexto As ContextoImportacionCarpetas, filtro As ConsultarDiagnosticosImportacionSolicitud) As PaginaDiagnosticosImportacion
End Interface
