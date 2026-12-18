Imports System.Collections.Generic

Public Class GabineteQueryRequestDto
    Public Property IdGabinete As Integer
    Public Property TipoConsulta As String = "General"
    Public Property Termino As String
    Public Property ModoTexto As String = "Contiene"
    Public Property CampoTexto As String
    Public Property Filtros As New List(Of GabineteQueryFilterDto)
    Public Property Orden As New GabineteQueryOrderDto
    Public Property TamanoPagina As Integer = 50
    Public Property Cursor As String
End Class

Public Class GabineteQueryFilterDto
    Public Property Campo As String
    Public Property Operador As String = "Igual"
    Public Property Desde As String
    Public Property Hasta As String
End Class

Public Class GabineteQueryOrderDto
    Public Property Campo As String = "ID"
    Public Property Direccion As String = "ASC"
End Class

Public Class GabineteQueryErrorDto
    Public Property Codigo As String
    Public Property MensajeVisible As String
    Public Property EsReintentable As Boolean
End Class

' Display-only calendar values. Filas retains its original provider values and date wire format.
Public Class GabineteQueryDateDto
    Public Property Tipo As String
    Public Property Valor As String
End Class

Public Class GabineteQueryResponseDto
    Public Property Estado As String = "Error"
    Public Property Filas As New List(Of Dictionary(Of String, Object))
    Public Property Fechas As New Dictionary(Of String, Dictionary(Of String, GabineteQueryDateDto))
    Public Property Columnas As New List(Of class_campos_table_bostra_table)
    Public Property TieneMas As Boolean
    Public Property CursorSiguiente As String
    Public Property Correlacion As String
    Public Property [Error] As GabineteQueryErrorDto
End Class

Public Class GabineteSuggestionsResponseDto
    Public Property Estado As String = "Error"
    Public Property Sugerencias As New List(Of String)
    Public Property Correlacion As String
    Public Property [Error] As GabineteQueryErrorDto
End Class

Public Class GabineteExportResponseDto
    Public Property Estado As String = "Error"
    Public Property ExportId As String
    Public Property Correlacion As String
    Public Property Filas As Long
    Public Property [Error] As GabineteQueryErrorDto
End Class
