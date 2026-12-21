Imports System.Collections.Generic
Imports System.Collections.ObjectModel
Imports System.Globalization
Imports System.Linq
Imports System.Text.RegularExpressions

Public NotInheritable Class GabineteIndexAuditData
    Public Property UserName As String
    Public Property OccurredAt As DateTime
    Public Property DocumentPath As String
    Public Property Changes As String
    Public Property HostAddress As String
    Public Property ModuleName As String
    Public Property Receipt As String
    Public Property TaskId As Long
    Public Property RouteId As Long?
    Public Property Owner As String
    Public Property DocumentType As String
End Class

Public NotInheritable Class GabineteQueryException
    Inherits Exception
    Public ReadOnly Property Code As String
    Public Sub New(code As String)
        MyBase.New(code)
        Me.Code = code
    End Sub
End Class

Public NotInheritable Class GabineteQueryColumn
    Public ReadOnly Property Name As String
    Public ReadOnly Property DataType As String
    Public ReadOnly Property Searchable As Boolean
    Public ReadOnly Property Filterable As Boolean
    Public ReadOnly Property Projected As Boolean
    Public ReadOnly Property Nullable As Boolean
    Public ReadOnly Property MaximumLength As Long
    Public ReadOnly Property CanSort As Boolean
    Public ReadOnly Property Editable As Boolean
    Public ReadOnly Property LegacyIndexType As String
        Get
            Return If(DataType = "integer", "INT", DataType.ToUpperInvariant())
        End Get
    End Property
    ' Trusted INFORMATION_SCHEMA.COLUMN_TYPE; unknown metadata retains the legacy predicate.
    Public ReadOnly Property PhysicalColumnType As String
    Public ReadOnly Property HasFullLeadingIndex As Boolean
    Public ReadOnly Property TextOrderMatchesConnection As Boolean
    Public Sub New(name As String, dataType As String, searchable As Boolean, Optional nullable As Boolean = True, Optional filterable As Boolean = True, Optional projected As Boolean = True, Optional maximumLength As Long = 0, Optional editable As Boolean = False)
        Me.New(name, dataType, searchable, nullable, filterable, projected, maximumLength, editable, Nothing)
    End Sub

    Public Sub New(name As String, dataType As String, searchable As Boolean, nullable As Boolean, filterable As Boolean, projected As Boolean, maximumLength As Long, editable As Boolean, physicalColumnType As String)
        Me.New(name, dataType, searchable, nullable, filterable, projected, maximumLength, editable, physicalColumnType, False, False)
    End Sub

    Public Sub New(name As String, dataType As String, searchable As Boolean, nullable As Boolean, filterable As Boolean, projected As Boolean, maximumLength As Long, editable As Boolean, physicalColumnType As String, hasFullLeadingIndex As Boolean, textOrderMatchesConnection As Boolean)
        Me.Name = name
        Me.DataType = dataType.ToLowerInvariant()
        Me.Searchable = searchable
        Me.Filterable = filterable
        Me.Projected = projected
        Me.Nullable = nullable
        Me.MaximumLength = maximumLength
        Me.Editable = editable
        Me.PhysicalColumnType = If(physicalColumnType, String.Empty)
        Me.HasFullLeadingIndex = hasFullLeadingIndex
        Me.TextOrderMatchesConnection = textOrderMatchesConnection
        Me.CanSort = projected AndAlso maximumLength <= 1024 AndAlso Not {"text", "mediumtext", "longtext", "blob", "mediumblob", "longblob", "json", "geometry"}.Contains(Me.DataType)
    End Sub

    Public Function ParseValue(value As String, Optional upperDate As Boolean = False) As Object
        Dim number As Decimal
        Dim integerValue As Long
        Dim day As DateTime
        Select Case DataType
            Case "tinyint", "smallint", "mediumint", "int", "integer", "bigint", "bit"
                If Not Long.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, integerValue) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                Return integerValue
            Case "decimal", "numeric", "float", "double", "real"
                If Not Decimal.TryParse(value, NumberStyles.AllowLeadingSign Or NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, number) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                Return number
            Case "date", "datetime", "timestamp"
                Dim formats = {"yyyy-MM-dd", "yyyy-MM-ddTHH:mm:ss", "yyyy-MM-dd HH:mm:ss", "yyyy-MM-ddTHH:mm:ss.fffffff"}
                If Not DateTime.TryParseExact(value, formats, CultureInfo.InvariantCulture, DateTimeStyles.None, day) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                If upperDate AndAlso DataType <> "date" AndAlso value.Length = 10 Then
                    If day.Date = DateTime.MaxValue.Date Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                    Return day.Date.AddDays(1)
                End If
                Return day
            Case Else
                If value Is Nothing OrElse value.Length > 4096 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                Return value
        End Select
    End Function

End Class

Public NotInheritable Class GabineteQueryContext
    Public ReadOnly Property UserId As Integer
    Public ReadOnly Property GabineteId As Integer
    Public ReadOnly Property TableName As String
    Public ReadOnly Property Columns As ReadOnlyCollection(Of GabineteQueryColumn)
    Public ReadOnly Property TableColumns As List(Of class_campos_table_bostra_table)
    Public ReadOnly Property MasterDelete As Integer

    Public Sub New(userId As Integer, gabineteId As Integer, tableName As String, columns As IEnumerable(Of GabineteQueryColumn), tableColumns As List(Of class_campos_table_bostra_table), Optional masterDelete As Integer = 0)
        If userId <= 0 OrElse gabineteId <= 0 Then Throw New GabineteQueryException("GAB_QUERY_FORBIDDEN")
        QuoteIdentifier(tableName)
        Me.UserId = userId
        Me.GabineteId = gabineteId
        Me.TableName = tableName
        Me.Columns = columns.ToList().AsReadOnly()
        Me.TableColumns = tableColumns
        Me.MasterDelete = If(masterDelete = 1, 1, 0)
        If Me.Columns.Count = 0 OrElse Me.Columns.Select(Function(c) c.Name).Distinct(StringComparer.OrdinalIgnoreCase).Count() <> Me.Columns.Count Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        For Each column In Me.Columns
            QuoteIdentifier(column.Name)
        Next
        FindColumn("ID")
        FindColumn("DBT")
    End Sub

    Public Function FindColumn(name As String, Optional searchableOnly As Boolean = False) As GabineteQueryColumn
        Dim found = Columns.FirstOrDefault(Function(c) String.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase) AndAlso (Not searchableOnly OrElse c.Searchable))
        If found Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Return found
    End Function

    Public Shared Function QuoteIdentifier(name As String) As String
        If String.IsNullOrEmpty(name) OrElse name.Length > 64 OrElse Not Regex.IsMatch(name, "^[\p{L}_][\p{L}\p{Nd}_$]*$") Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Return "`" & name & "`"
    End Function

    Public Function FindFilterColumn(name As String) As GabineteQueryColumn
        Dim found = FindColumn(name)
        If Not found.Filterable Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Return found
    End Function

    Public Function FindEditableColumn(name As String) As GabineteQueryColumn
        Dim found = FindColumn(name)
        If Not found.Editable Then Throw New GabineteQueryException("GAB_QUERY_FORBIDDEN")
        Return found
    End Function
End Class
