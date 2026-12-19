Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq
Imports System.Text.RegularExpressions
Imports MySql.Data.MySqlClient

Public NotInheritable Class GabineteQueryPlan
    Public Property CommandText As String
    Public Property Parameters As New List(Of MySqlParameter)
    Public Property TimeoutSeconds As Integer = 10
End Class

Public NotInheritable Class GabineteQuerySqlBuilder
    Private Shared Function AddParameter(plan As GabineteQueryPlan, value As Object, kind As MySqlDbType) As String
        Dim name = "@q" & plan.Parameters.Count.ToString(CultureInfo.InvariantCulture)
        plan.Parameters.Add(New MySqlParameter(name, kind) With {.Value = value})
        Return name
    End Function

    Private Shared Function DbType(column As GabineteQueryColumn) As MySqlDbType
        Select Case column.DataType
            Case "tinyint", "smallint", "mediumint", "int", "integer", "bigint", "bit" : Return MySqlDbType.Int64
            Case "decimal", "numeric", "float", "double", "real" : Return MySqlDbType.Decimal
            Case "date" : Return MySqlDbType.Date
            Case "datetime", "timestamp" : Return MySqlDbType.DateTime
            Case Else : Return MySqlDbType.VarChar
        End Select
    End Function

    Public Shared Function LiteralPattern(term As String, mode As String) As String
        Dim literal = term.Replace("!", "!!").Replace("%", "!%").Replace("_", "!_")
        If mode = "Contiene" Then Return "%" & literal & "%"
        If mode = "Prefijo" Then Return literal & "%"
        Return term
    End Function

    Public Function BuildIndexUpdate(context As GabineteQueryContext, documentId As Long, fields As IEnumerable(Of stru_campos_docuarchi)) As GabineteQueryPlan
        If context Is Nothing OrElse documentId <= 0 OrElse fields Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan
        Dim assignments As New List(Of String)
        Dim used As New HashSet(Of String)(StringComparer.OrdinalIgnoreCase)
        For Each field In fields
            Dim column = context.FindEditableColumn(field.nombre_campo)
            If Not used.Add(column.Name) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            Dim raw = If(field.valor_campo, String.Empty)
            Dim value As Object = DBNull.Value
            If raw.Length > 0 Then
                If {"date", "datetime", "timestamp"}.Contains(column.DataType) Then
                    Dim dateValue As DateTime
                    Dim formats = {"yyyy-MM-dd", "yyyy/MM/dd", "yyyyMMdd", "yyyy-MM-ddTHH:mm:ss", "yyyy-MM-dd HH:mm:ss", "yyyy-MM-ddTHH:mm:ss.fffffff"}
                    If Not DateTime.TryParseExact(raw.Trim(), formats, CultureInfo.InvariantCulture, DateTimeStyles.None, dateValue) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                    value = If(column.DataType = "date", dateValue.Date, dateValue)
                Else
                    If column.MaximumLength > 0 AndAlso raw.Length > column.MaximumLength Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                    value = If({"tinyint", "smallint", "mediumint", "int", "integer", "bigint", "bit", "decimal", "numeric", "float", "double", "real"}.Contains(column.DataType), column.ParseValue(raw), CObj(raw))
                End If
            End If
            assignments.Add(GabineteQueryContext.QuoteIdentifier(column.Name) & "=" & AddParameter(plan, value, DbType(column)))
        Next
        If assignments.Count = 0 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        plan.CommandText = "UPDATE " & GabineteQueryContext.QuoteIdentifier(context.TableName) & " SET " & String.Join(",", assignments) & " WHERE `ID`=" & AddParameter(plan, documentId, MySqlDbType.Int64) & " AND `DBT`<=1"
        Return plan
    End Function

    Public Function BuildIndexInventory(context As GabineteQueryContext, documentId As Long, fullText As String) As GabineteQueryPlan
        If context Is Nothing OrElse documentId <= 0 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan
        plan.CommandText = "UPDATE registro_producion_documental SET FULTEXT_DOCUMENTO=" & AddParameter(plan, If(fullText, String.Empty), MySqlDbType.LongText) & " WHERE ID_DOCUMENTO_DOCUARCHI_ALMACEN=" & AddParameter(plan, documentId, MySqlDbType.Int64) & " AND NOMBRE_GABINETE=" & AddParameter(plan, context.TableName, MySqlDbType.VarChar)
        Return plan
    End Function

    Public Function BuildIndexAudit(context As GabineteQueryContext, documentId As Long, audit As GabineteIndexAuditData) As GabineteQueryPlan
        If context Is Nothing OrElse documentId <= 0 OrElse audit Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan
        Dim values As New List(Of String) From {
            AddParameter(plan, documentId, MySqlDbType.Int64), AddParameter(plan, "EditarIndice", MySqlDbType.VarChar),
            AddParameter(plan, If(audit.UserName, String.Empty), MySqlDbType.VarChar), AddParameter(plan, audit.OccurredAt.Date, MySqlDbType.Date),
            AddParameter(plan, If(audit.DocumentPath, String.Empty), MySqlDbType.Text), AddParameter(plan, context.TableName, MySqlDbType.VarChar),
            AddParameter(plan, If(audit.Changes, String.Empty), MySqlDbType.LongText), AddParameter(plan, If(audit.HostAddress, String.Empty), MySqlDbType.VarChar),
            AddParameter(plan, audit.OccurredAt.ToString("H:m:s", CultureInfo.InvariantCulture), MySqlDbType.VarChar), AddParameter(plan, If(audit.ModuleName, String.Empty), MySqlDbType.VarChar),
            AddParameter(plan, If(audit.Receipt, String.Empty), MySqlDbType.VarChar), AddParameter(plan, audit.TaskId, MySqlDbType.Int64),
            AddParameter(plan, If(audit.RouteId.HasValue, CObj(audit.RouteId.Value), DBNull.Value), MySqlDbType.Int64),
            AddParameter(plan, If(String.IsNullOrEmpty(audit.Owner), CObj(DBNull.Value), audit.Owner), MySqlDbType.VarChar),
            AddParameter(plan, If(String.IsNullOrEmpty(audit.DocumentType), CObj(DBNull.Value), audit.DocumentType), MySqlDbType.VarChar)}
        plan.CommandText = "INSERT INTO logdocuarchi (id_tran,desc_op,USER_OPER,DATE_TRANS,RUT_DOCU,GABINETE,CAMPOS,IP_TRANS,HORA_REGISTRO,MODULO_REGISTRO,RADICADO,ID_TAREA_WF,ID_RUTA_WF,USER_PROPIETARIO,TIPOLOGIA_DOCUMENTAL) VALUES (" & String.Join(",", values) & ")"
        Return plan
    End Function

    ''' <summary>Indica si el limite superior incluye el dia completo de una columna con hora.</summary>
    Private Shared Function IncludesUpperDay(column As GabineteQueryColumn, upper As String) As Boolean
        Return {"datetime", "timestamp"}.Contains(column.DataType) AndAlso upper.Length = 10
    End Function

    Public Function Normalize(request As GabineteQueryRequestDto, context As GabineteQueryContext) As GabineteQueryRequestDto
        If request Is Nothing OrElse request.IdGabinete <> context.GabineteId Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        If request.TamanoPagina <> 50 AndAlso request.TamanoPagina <> 100 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        If request.Orden Is Nothing OrElse request.Filtros Is Nothing OrElse request.Filtros.Count > 64 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim direction = If(request.Orden.Direccion, "").ToUpperInvariant()
        If direction <> "ASC" AndAlso direction <> "DESC" Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim order = context.FindColumn(request.Orden.Campo)
        If Not order.CanSort Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim result As New GabineteQueryRequestDto With {.IdGabinete = request.IdGabinete, .TipoConsulta = request.TipoConsulta, .ModoTexto = request.ModoTexto, .CampoTexto = request.CampoTexto, .Termino = If(request.Termino, "").Trim(), .TamanoPagina = request.TamanoPagina, .Cursor = request.Cursor, .Orden = New GabineteQueryOrderDto With {.Campo = order.Name, .Direccion = direction}}
        If result.TipoConsulta = "General" Then
            If result.Termino.Length < 1 OrElse result.Termino.Length > 256 OrElse Not {"Contiene", "Prefijo", "Exacto"}.Contains(result.ModoTexto) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            If result.ModoTexto <> "Contiene" OrElse Not String.IsNullOrEmpty(result.CampoTexto) Then result.CampoTexto = context.FindColumn(result.CampoTexto, True).Name
            If Not context.Columns.Any(Function(c) c.Searchable) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        ElseIf result.TipoConsulta = "Avanzada" Then
            Dim used As New HashSet(Of String)(StringComparer.OrdinalIgnoreCase)
            For Each criterion In request.Filtros
                If criterion Is Nothing OrElse Not used.Add(If(criterion.Campo, "")) OrElse Not {"Igual", "Rango", "Contiene"}.Contains(criterion.Operador) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                Dim column = context.FindFilterColumn(criterion.Campo)
                If criterion.Operador = "Contiene" AndAlso Not {"char", "varchar", "tinytext", "text", "mediumtext", "longtext", "enum", "set"}.Contains(column.DataType) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                If criterion.Operador = "Rango" AndAlso Not {"tinyint", "smallint", "mediumint", "int", "integer", "bigint", "decimal", "numeric", "float", "double", "real", "date", "datetime", "timestamp"}.Contains(column.DataType) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                Dim lower = If(criterion.Desde, "").Trim()
                Dim upper = If(criterion.Hasta, "").Trim()
                If lower.Length = 0 AndAlso upper.Length = 0 Then Continue For
                If lower.Length > 256 OrElse upper.Length > 256 OrElse (criterion.Operador <> "Rango" AndAlso (upper.Length > 0 OrElse lower.Length = 0)) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                If lower.Length > 0 Then column.ParseValue(lower)
                If upper.Length > 0 Then column.ParseValue(upper, True)
                If lower.Length > 0 AndAlso upper.Length > 0 Then
                    Dim comparison = DirectCast(column.ParseValue(lower), IComparable).CompareTo(column.ParseValue(upper, True))
                    If comparison > 0 OrElse (comparison = 0 AndAlso IncludesUpperDay(column, upper)) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                End If
                result.Filtros.Add(New GabineteQueryFilterDto With {.Campo = column.Name, .Operador = criterion.Operador, .Desde = lower, .Hasta = upper})
            Next
            If result.Filtros.Count = 0 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            result.Filtros = result.Filtros.OrderBy(Function(f) f.Campo, StringComparer.OrdinalIgnoreCase).ToList()
        Else
            Throw New GabineteQueryException("GAB_QUERY_INVALID")
        End If
        Return result
    End Function

    ' Numeric LIKE converts each row to text. Known non-ZEROFILL integer types up to
    ' 32 bits have a canonical decimal representation, whose prefix is a finite
    ' union of native ranges. Wider/unknown/formatted types keep their existing LIKE.
    Private Shared Function IntegerPrefix(plan As GabineteQueryPlan, column As GabineteQueryColumn, name As String, term As String) As String
        Dim typeName = If(column.DataType = "integer", "int", column.DataType)
        If Not {"tinyint", "smallint", "mediumint", "int"}.Contains(typeName) Then Return Nothing
        If Not Regex.IsMatch(column.PhysicalColumnType, "^" & typeName & "(?:\([0-9]+\))?(?: unsigned)?$", RegexOptions.IgnoreCase Or RegexOptions.CultureInvariant) Then Return Nothing
        ' Non-ASCII digits/symbols may have collation-specific behavior: do not normalize them.
        If Not Regex.IsMatch(term, "^(?:[0-9]+|-[0-9]*)$", RegexOptions.CultureInvariant) Then Return Nothing
        Dim unsignedType = column.PhysicalColumnType.EndsWith(" unsigned", StringComparison.OrdinalIgnoreCase)
        Dim minimum As Long, maximum As Long
        Select Case typeName
            Case "tinyint" : minimum = -128L : maximum = If(unsignedType, 255L, 127L)
            Case "smallint" : minimum = -32768L : maximum = If(unsignedType, 65535L, 32767L)
            Case "mediumint" : minimum = -8388608L : maximum = If(unsignedType, 16777215L, 8388607L)
            Case Else : minimum = -2147483648L : maximum = If(unsignedType, 4294967295L, 2147483647L)
        End Select
        If unsignedType Then minimum = 0
        Dim negative = term.StartsWith("-", StringComparison.Ordinal)
        Dim digits = If(negative, term.Substring(1), term)
        If negative AndAlso minimum = 0 Then Return "1=0"
        If negative AndAlso digits.Length = 0 Then Return "(" & name & " >= " & AddParameter(plan, minimum, MySqlDbType.Int64) & " AND " & name & " <= " & AddParameter(plan, -1L, MySqlDbType.Int64) & ")"
        If digits.StartsWith("0", StringComparison.Ordinal) Then
            If digits.Length <> 1 OrElse negative Then Return "1=0"
            Return name & " = " & AddParameter(plan, 0L, MySqlDbType.Int64)
        End If
        Dim prefix As Long
        Dim bound = If(negative, -minimum, maximum)
        If Not Long.TryParse(digits, NumberStyles.None, CultureInfo.InvariantCulture, prefix) OrElse prefix <= 0 OrElse prefix > bound Then Return "1=0"
        Dim ranges As New List(Of String)
        Dim factor As Long = 1
        Do While factor <= bound \ prefix
            Dim lower = prefix * factor
            Dim upper = Math.Min(bound, (prefix + 1L) * factor - 1L)
            Dim first = If(negative, -upper, lower)
            Dim last = If(negative, -lower, upper)
            If first = last Then
                ranges.Add(name & " = " & AddParameter(plan, first, MySqlDbType.Int64))
            Else
                ranges.Add("(" & name & " >= " & AddParameter(plan, first, MySqlDbType.Int64) & " AND " & name & " <= " & AddParameter(plan, last, MySqlDbType.Int64) & ")")
            End If
            factor *= 10L
        Loop
        Return "(" & String.Join(" OR ", ranges) & ")"
    End Function

    Private Function Predicates(plan As GabineteQueryPlan, request As GabineteQueryRequestDto, context As GabineteQueryContext) As String
        Dim conditions As New List(Of String)
        If request.TipoConsulta = "General" Then
            Dim columns = context.Columns.Where(Function(c) c.Searchable AndAlso (String.IsNullOrEmpty(request.CampoTexto) OrElse String.Equals(c.Name, request.CampoTexto, StringComparison.OrdinalIgnoreCase)))
            For Each column In columns
                Dim name = "da." & GabineteQueryContext.QuoteIdentifier(column.Name)
                If request.ModoTexto = "Exacto" Then
                    conditions.Add(name & " = " & AddParameter(plan, column.ParseValue(request.Termino), DbType(column)))
                Else
                    Dim integerRanges = If(request.ModoTexto = "Prefijo", IntegerPrefix(plan, column, name, request.Termino), Nothing)
                    If integerRanges IsNot Nothing Then
                        conditions.Add(integerRanges)
                    Else
                        conditions.Add(name & " LIKE " & AddParameter(plan, LiteralPattern(request.Termino, request.ModoTexto), MySqlDbType.VarChar) & " ESCAPE '!' ")
                    End If
                End If
            Next
            Return "(" & String.Join(" OR ", conditions) & ")"
        End If
        For Each criterion In request.Filtros
            Dim column = context.FindFilterColumn(criterion.Campo)
            Dim name = "da." & GabineteQueryContext.QuoteIdentifier(column.Name)
            If criterion.Operador = "Contiene" Then
                conditions.Add(name & " LIKE " & AddParameter(plan, LiteralPattern(criterion.Desde, "Contiene"), MySqlDbType.VarChar) & " ESCAPE '!' ")
            Else
                If criterion.Desde.Length > 0 Then conditions.Add(name & If(criterion.Operador = "Igual", " = ", " >= ") & AddParameter(plan, column.ParseValue(criterion.Desde), DbType(column)))
            End If
            If criterion.Hasta.Length > 0 Then
                Dim exclusiveDay = IncludesUpperDay(column, criterion.Hasta)
                conditions.Add(name & If(exclusiveDay, " < ", " <= ") & AddParameter(plan, column.ParseValue(criterion.Hasta, True), DbType(column)))
            End If
        Next
        Return "(" & String.Join(" AND ", conditions) & ")"
    End Function

    Public Function Build(request As GabineteQueryRequestDto, context As GabineteQueryContext, Optional after As GabineteQueryCursorData = Nothing, Optional internalLimit As Integer = 0) As GabineteQueryPlan
        Dim normalized = Normalize(request, context)
        If internalLimit <> 0 AndAlso internalLimit <> 1000 AndAlso internalLimit <> 5000 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan
        Dim predicate = Predicates(plan, normalized, context)
        Dim ordered = context.FindColumn(normalized.Orden.Campo)
        Dim orderColumn = "da." & GabineteQueryContext.QuoteIdentifier(ordered.Name)
        If after IsNot Nothing Then
            Dim id = AddParameter(plan, after.UltimoId, MySqlDbType.Int64)
            Dim comparison = If(normalized.Orden.Direccion = "ASC", " > ", " < ")
            Dim nextRow As String
            If String.Equals(ordered.Name, "ID", StringComparison.OrdinalIgnoreCase) Then
                nextRow = "da.`ID`" & comparison & id
            ElseIf after.EsNulo Then
                nextRow = "(" & orderColumn & " IS NULL AND da.`ID`" & comparison & id & ")"
                If normalized.Orden.Direccion = "ASC" Then nextRow = "(" & nextRow & " OR " & orderColumn & " IS NOT NULL)"
            Else
                Dim value = AddParameter(plan, ordered.ParseValue(after.UltimoValor), DbType(ordered))
                nextRow = "(" & orderColumn & comparison & value & " OR (" & orderColumn & " = " & value & " AND da.`ID`" & comparison & id & "))"
                If normalized.Orden.Direccion = "DESC" Then nextRow = "(" & nextRow & " OR " & orderColumn & " IS NULL)"
            End If
            predicate &= " AND (" & nextRow & ")"
        End If
        Dim projection = String.Join(",", context.Columns.Where(Function(c) c.Projected).Select(Function(c) "da." & GabineteQueryContext.QuoteIdentifier(c.Name) & " AS " & GabineteQueryContext.QuoteIdentifier(c.Name)))
        Dim limit = If(internalLimit > 0, internalLimit, normalized.TamanoPagina + 1)
        plan.CommandText = "SELECT " & projection & " FROM " & GabineteQueryContext.QuoteIdentifier(context.TableName) & " AS da WHERE da.`DBT` <= 1 AND " & predicate & " ORDER BY " & orderColumn & " " & normalized.Orden.Direccion
        If Not String.Equals(ordered.Name, "ID", StringComparison.OrdinalIgnoreCase) Then plan.CommandText &= ", da.`ID` " & normalized.Orden.Direccion
        plan.CommandText &= " LIMIT " & AddParameter(plan, limit, MySqlDbType.Int32)
        Return plan
    End Function

    Public Shared Function CanCoverInteger(column As GabineteQueryColumn) As Boolean
        Dim kind = If(column.DataType = "integer", "int", column.DataType)
        Return column.HasFullLeadingIndex AndAlso {"tinyint", "smallint", "mediumint", "int"}.Contains(kind) AndAlso Regex.IsMatch(column.PhysicalColumnType, "^" & kind & "(?:\([0-9]+\))?(?: unsigned)?$", RegexOptions.IgnoreCase Or RegexOptions.CultureInvariant)
    End Function

    Public Shared Function CanCoverText(column As GabineteQueryColumn) As Boolean
        Return column.HasFullLeadingIndex AndAlso {"char", "varchar"}.Contains(column.DataType) AndAlso column.MaximumLength > 0 AndAlso column.MaximumLength <= 256
    End Function

    Private Function ContainsColumns(request As GabineteQueryRequestDto, context As GabineteQueryContext) As List(Of GabineteQueryColumn)
        If request.Orden.Campo <> "ID" OrElse request.Orden.Direccion <> "ASC" OrElse Not CanCoverInteger(context.FindColumn("ID")) Then Return Nothing
        Dim columns As List(Of GabineteQueryColumn)
        If request.TipoConsulta = "General" AndAlso request.ModoTexto = "Contiene" Then
            columns = context.Columns.Where(Function(c) c.Searchable AndAlso (String.IsNullOrEmpty(request.CampoTexto) OrElse String.Equals(c.Name, request.CampoTexto, StringComparison.OrdinalIgnoreCase))).ToList()
        ElseIf request.TipoConsulta = "Avanzada" AndAlso request.Filtros.Count = 1 AndAlso request.Filtros(0).Operador = "Contiene" Then
            columns = New List(Of GabineteQueryColumn) From {context.FindFilterColumn(request.Filtros(0).Campo)}
        Else
            Return Nothing
        End If
        If columns.Count = 0 OrElse columns.Count > 8 OrElse columns.Any(Function(c) Not CanCoverInteger(c) AndAlso Not CanCoverText(c)) Then Return Nothing
        Return columns
    End Function

    Public Function BuildContainsScan(request As GabineteQueryRequestDto, context As GabineteQueryContext, Optional after As GabineteQueryCursorData = Nothing) As GabineteQueryPlan
        Dim normalized = Normalize(request, context)
        Dim columns = ContainsColumns(normalized, context)
        If columns Is Nothing Then Return Nothing
        Dim plan = Build(normalized, context, after)
        Dim table = GabineteQueryContext.QuoteIdentifier(context.TableName)
        Dim term = If(normalized.TipoConsulta = "General", normalized.Termino, normalized.Filtros(0).Desde)
        Dim branches As New List(Of String)
        For Each column In columns
            Dim field = GabineteQueryContext.QuoteIdentifier(column.Name)
            Dim pattern = AddParameter(plan, LiteralPattern(term, "Contiene"), MySqlDbType.VarChar)
            ' Expressions prevent a loose DISTINCT scan from doing one random seek per value.
            ' CONCAT keeps the text column collation; +0 is exact only for our known <=32-bit integers.
            Dim value = If(CanCoverInteger(column), "(" & field & "+0)", "CONCAT(" & field & ",'')")
            Dim branch = "SELECT DISTINCT e.`ID` AS hit_id FROM (SELECT DISTINCT " & value & " AS candidate_value FROM " & table & " WHERE " & field & " LIKE " & pattern & " ESCAPE '!') AS c STRAIGHT_JOIN " & table & " AS e ON e." & field & "=c.candidate_value WHERE e.`DBT`<=1 AND e." & field & " LIKE " & pattern & " ESCAPE '!'"
            If after IsNot Nothing Then branch &= " AND e.`ID`>" & AddParameter(plan, after.UltimoId, MySqlDbType.Int64)
            ' Top N+1 of a union is contained in the union of each branch's top N+1.
            ' Bound hit-ID materialization before retrieving full document rows.
            branch &= " ORDER BY e.`ID` ASC LIMIT " & AddParameter(plan, normalized.TamanoPagina + 1, MySqlDbType.Int32)
            branches.Add("(" & branch & ")")
        Next
        Dim fromIndex = plan.CommandText.IndexOf(" FROM ", StringComparison.Ordinal)
        Dim whereIndex = plan.CommandText.IndexOf(" WHERE ", StringComparison.Ordinal)
        plan.CommandText = plan.CommandText.Substring(0, fromIndex) & " FROM (" & String.Join(" UNION ", branches) & ") AS hits STRAIGHT_JOIN " & table & " AS da ON da.`ID`=hits.hit_id" & plan.CommandText.Substring(whereIndex)
        Return plan
    End Function

    Public Function BuildContainsWindow(request As GabineteQueryRequestDto, context As GabineteQueryContext, Optional after As GabineteQueryCursorData = Nothing) As GabineteQueryPlan
        Dim normalized = Normalize(request, context)
        If ContainsColumns(normalized, context) Is Nothing Then Return Nothing
        Dim plan = Build(normalized, context, after)
        Dim nextId = If(after Is Nothing, String.Empty, " WHERE w.`ID`>" & AddParameter(plan, after.UltimoId, MySqlDbType.Int64))
        Dim condition = " AND da.`ID`<=(SELECT CAST(MIN(w.`ID`) AS SIGNED)+8191 FROM " & GabineteQueryContext.QuoteIdentifier(context.TableName) & " AS w" & nextId & ")"
        Dim orderIndex = plan.CommandText.IndexOf(" ORDER BY ", StringComparison.Ordinal)
        plan.CommandText = plan.CommandText.Insert(orderIndex, condition)
        Return plan
    End Function

    Private Function SuggestionField(request As GabineteQueryRequestDto, context As GabineteQueryContext, field As String) As GabineteQueryColumn
        ' Keep the existing minimum, maximum, cabinet and searchable-field checks.
        BuildSuggestions(New GabineteQueryRequestDto With {.IdGabinete = request.IdGabinete, .Termino = request.Termino, .TipoConsulta = request.TipoConsulta, .CampoTexto = field}, context)
        Return context.FindColumn(field, True)
    End Function

    Public Function BuildNumericSuggestions(request As GabineteQueryRequestDto, context As GabineteQueryContext, field As String) As GabineteQueryPlan
        Dim column = SuggestionField(request, context, field)
        If Not CanCoverInteger(column) Then Return Nothing
        Dim plan As New GabineteQueryPlan
        Dim name = GabineteQueryContext.QuoteIdentifier(column.Name), table = GabineteQueryContext.QuoteIdentifier(context.TableName)
        Dim predicate = If(request.ModoTexto = "Prefijo", IntegerPrefix(plan, column, name, request.Termino.Trim()), Nothing)
        If predicate Is Nothing Then predicate = "CAST(" & name & " AS CHAR) LIKE " & AddParameter(plan, LiteralPattern(request.Termino.Trim(), If(request.ModoTexto = "Prefijo", "Prefijo", "Contiene")), MySqlDbType.VarChar) & " ESCAPE '!'"
        plan.CommandText = "SELECT DISTINCT CAST(c.candidate_value AS CHAR) AS sugerencia FROM (SELECT DISTINCT (" & name & "+0) AS candidate_value FROM " & table & " WHERE " & predicate & ") AS c WHERE EXISTS(SELECT 1 FROM " & table & " AS e WHERE e." & name & "=c.candidate_value AND e.`DBT`<=1) ORDER BY sugerencia LIMIT 15"
        Return plan
    End Function

    Public Function BuildTextSuggestionCandidates(request As GabineteQueryRequestDto, context As GabineteQueryContext, field As String, Optional afterValue As String = Nothing) As GabineteQueryPlan
        Dim column = SuggestionField(request, context, field)
        If Not CanCoverText(column) OrElse Not column.TextOrderMatchesConnection Then Return Nothing
        Dim plan As New GabineteQueryPlan
        Dim name = GabineteQueryContext.QuoteIdentifier(column.Name)
        plan.CommandText = "SELECT " & name & " AS candidate_value FROM " & GabineteQueryContext.QuoteIdentifier(context.TableName) & " WHERE " & name & " LIKE " & AddParameter(plan, LiteralPattern(request.Termino.Trim(), "Contiene"), MySqlDbType.VarChar) & " ESCAPE '!'"
        If afterValue IsNot Nothing Then plan.CommandText &= " AND " & name & ">" & AddParameter(plan, afterValue, MySqlDbType.VarChar)
        plan.CommandText &= " GROUP BY " & name & " HAVING COUNT(*)>0 ORDER BY " & name & " LIMIT 32"
        Return plan
    End Function

    Public Function BuildTextSuggestionEligibility(request As GabineteQueryRequestDto, context As GabineteQueryContext, field As String, values As IEnumerable(Of String)) As GabineteQueryPlan
        Dim column = SuggestionField(request, context, field)
        Dim candidates = values.ToArray()
        If Not CanCoverText(column) OrElse Not column.TextOrderMatchesConnection OrElse candidates.Length = 0 OrElse candidates.Length > 32 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan
        Dim name = GabineteQueryContext.QuoteIdentifier(column.Name)
        Dim parameters = candidates.Select(Function(value) AddParameter(plan, value, MySqlDbType.VarChar)).ToArray()
        plan.CommandText = "SELECT DISTINCT CAST(" & name & " AS CHAR) AS sugerencia FROM " & GabineteQueryContext.QuoteIdentifier(context.TableName) & " WHERE `DBT`<=1 AND " & name & " IN (" & String.Join(",", parameters) & ") AND CAST(" & name & " AS CHAR) LIKE " & AddParameter(plan, LiteralPattern(request.Termino.Trim(), "Contiene"), MySqlDbType.VarChar) & " ESCAPE '!' ORDER BY sugerencia LIMIT 15"
        Return plan
    End Function

    Public Function BuildSuggestionMerge(values As IEnumerable(Of String)) As GabineteQueryPlan
        Dim candidates = values.ToArray()
        If candidates.Length = 0 OrElse candidates.Length > 30 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan
        Dim branches = candidates.Select(Function(value) "SELECT CAST(" & AddParameter(plan, value, MySqlDbType.VarChar) & " AS CHAR) AS sugerencia").ToArray()
        plan.CommandText = "SELECT DISTINCT sugerencia FROM (" & String.Join(" UNION ALL ", branches) & ") AS merged ORDER BY sugerencia LIMIT 15"
        Return plan
    End Function

    Public Function BuildSuggestions(request As GabineteQueryRequestDto, context As GabineteQueryContext) As GabineteQueryPlan
        If request Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim normalized = Normalize(New GabineteQueryRequestDto With {.IdGabinete = request.IdGabinete, .Termino = request.Termino, .TipoConsulta = request.TipoConsulta}, context)
        Dim mode = If(String.IsNullOrEmpty(request.ModoTexto), "Contiene", request.ModoTexto)
        If Not {"Contiene", "Prefijo", "Exacto"}.Contains(mode) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        If mode <> "Contiene" AndAlso String.IsNullOrEmpty(request.CampoTexto) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        If normalized.TipoConsulta <> "General" OrElse normalized.Termino.Length < 4 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan
        Dim branches As New List(Of String)
        Dim allowedColumns = If(String.IsNullOrEmpty(request.CampoTexto), context.Columns.Where(Function(c) c.Searchable), {context.FindColumn(request.CampoTexto, True)}.AsEnumerable())
        For Each column In allowedColumns
            Dim name = GabineteQueryContext.QuoteIdentifier(column.Name)
            Dim formatted = If({"date", "datetime", "timestamp"}.Contains(column.DataType), "DATE_FORMAT(" & name & ",'%Y-%m-%d')", "CAST(" & name & " AS CHAR)")
            Dim textual = {"char", "varchar", "tinytext", "text", "mediumtext", "longtext", "enum", "set"}.Contains(column.DataType)
            If textual AndAlso mode <> "Contiene" Then formatted = name
            Dim predicate = If(mode = "Prefijo", IntegerPrefix(plan, column, name, normalized.Termino), Nothing)
            If predicate Is Nothing Then
                Dim target = If(textual AndAlso (mode <> "Contiene" OrElse column.TextOrderMatchesConnection), name, formatted)
                Dim parameter = AddParameter(plan, LiteralPattern(normalized.Termino, mode), MySqlDbType.VarChar)
                predicate = target & If(mode = "Exacto", " = ", " LIKE ") & parameter & If(mode = "Exacto", "", " ESCAPE '!'")
            End If
            branches.Add("(SELECT DISTINCT " & formatted & " AS sugerencia FROM " & GabineteQueryContext.QuoteIdentifier(context.TableName) & " WHERE `DBT` <= 1 AND " & predicate & " ORDER BY sugerencia LIMIT 15)")
        Next
        plan.CommandText = "SELECT DISTINCT sugerencia FROM (" & String.Join(" UNION ALL ", branches) & ") AS suggestions ORDER BY sugerencia LIMIT 15"
        Return plan
    End Function
End Class
