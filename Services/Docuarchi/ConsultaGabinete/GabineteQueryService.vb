Imports System.Collections.Generic
Imports System.Diagnostics
Imports System.Globalization
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Class GabineteQueryService
    Private ReadOnly authorization As GabineteQueryAuthorizationAdapter
    Private ReadOnly repository As GabineteQueryRepository
    Private ReadOnly builder As New GabineteQuerySqlBuilder()
    Private ReadOnly cursors As New GabineteQueryCursorProtector()
    Private ReadOnly diagnosticSink As IGabineteQueryDiagnosticSink
    Private ReadOnly clockMilliseconds As Func(Of Double)

    Public Sub New()
        Me.New(New GabineteQueryAuthorizationAdapter(), New GabineteQueryRepository())
    End Sub
    Public Sub New(authorization As GabineteQueryAuthorizationAdapter, repository As GabineteQueryRepository)
        Me.New(authorization, repository, Function() CDbl(Stopwatch.GetTimestamp()) * 1000.0 / Stopwatch.Frequency)
    End Sub
    Public Sub New(authorization As GabineteQueryAuthorizationAdapter, repository As GabineteQueryRepository, clockMilliseconds As Func(Of Double))
        Me.New(authorization, repository, clockMilliseconds, Nothing)
    End Sub
    Public Sub New(authorization As GabineteQueryAuthorizationAdapter, repository As GabineteQueryRepository, clockMilliseconds As Func(Of Double), diagnosticSink As IGabineteQueryDiagnosticSink)
        If clockMilliseconds Is Nothing Then Throw New ArgumentNullException(NameOf(clockMilliseconds))
        Me.authorization = authorization
        Me.repository = repository
        Me.clockMilliseconds = clockMilliseconds
        Me.diagnosticSink = diagnosticSink
    End Sub

    Private Function ReadRows(plan As GabineteQueryPlan, maximumRows As Integer) As List(Of Dictionary(Of String, Object))
        Return GabineteQueryDiagnostics.AtStage("EXECUTE", Function() repository.Read(plan, maximumRows))
    End Function

    Private Function ReadWithinBudget(plan As GabineteQueryPlan, maximumRows As Integer, started As Double) As List(Of Dictionary(Of String, Object))
        Dim remaining = 10000.0 - (clockMilliseconds() - started)
        If remaining <= 0 Then Throw GabineteQueryDiagnostics.Mark(New GabineteQueryException("GAB_QUERY_TIMEOUT"), "BUDGET")
        plan.TimeoutSeconds = Math.Min(10, Math.Max(1, CInt(Math.Ceiling(remaining / 1000.0))))
        Dim rows = ReadRows(plan, maximumRows)
        If clockMilliseconds() - started >= 10000 Then Throw GabineteQueryDiagnostics.Mark(New GabineteQueryException("GAB_QUERY_TIMEOUT"), "BUDGET")
        Return rows
    End Function

    Public Function Query(request As GabineteQueryRequestDto) As GabineteQueryResponseDto
        Dim response As New GabineteQueryResponseDto With {.Correlacion = Guid.NewGuid().ToString("N")}
        Dim elapsed = Stopwatch.StartNew()
        Dim diagnosticStage = "REQUEST"
        Dim budgetStarted = clockMilliseconds()
        Try
            If request Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            diagnosticStage = "AUTHORIZE"
            Dim context = authorization.Resolve(request.IdGabinete)
            diagnosticStage = "BUILD"
            Dim normalized = builder.Normalize(request, context)
            diagnosticStage = "CURSOR"
            Dim fingerprint = cursors.Fingerprint(normalized, context)
            Dim after As GabineteQueryCursorData = Nothing
            If Not String.IsNullOrEmpty(normalized.Cursor) Then after = cursors.Unprotect(normalized.Cursor, fingerprint, DateTime.UtcNow)
            diagnosticStage = "BUILD"
            Dim scan = builder.BuildContainsScan(normalized, context, after)
            Dim rows As List(Of Dictionary(Of String, Object))
            If scan Is Nothing Then
                rows = ReadRows(builder.Build(normalized, context, after), normalized.TamanoPagina + 1)
            Else
                ' Common matches retain the cheap early-ID path. Partial windows are discarded;
                ' the fallback is one complete SQL statement, not an IN list from stale probes.
                rows = ReadWithinBudget(builder.BuildContainsWindow(normalized, context, after), normalized.TamanoPagina + 1, budgetStarted)
                If rows.Count <= normalized.TamanoPagina Then rows = ReadWithinBudget(scan, normalized.TamanoPagina + 1, budgetStarted)
            End If
            diagnosticStage = "PROJECT"
            response.TieneMas = rows.Count > normalized.TamanoPagina
            response.Filas = rows.Take(normalized.TamanoPagina).ToList()
            response.Columnas = context.TableColumns
            diagnosticStage = "CURSOR"
            If response.TieneMas Then response.CursorSiguiente = cursors.NextCursor(response.Filas.Last(), normalized.Orden.Campo, fingerprint)
            diagnosticStage = "PROJECT"
            response.Fechas = DatePresentation(context, response.Filas)
            response.Estado = If(response.Filas.Count = 0, "Empty", "Ready")
        Catch ex As Exception
            GabineteQueryDiagnostics.TryRecord("Query", response.Correlacion, diagnosticStage, elapsed.ElapsedMilliseconds, ex, diagnosticSink)
            response.Estado = "Error"
            response.Filas.Clear()
            response.Fechas.Clear()
            response.Columnas = New List(Of class_campos_table_bostra_table)()
            response.TieneMas = False
            response.CursorSiguiente = Nothing
            response.Error = PublicError(ex)
        Finally
            Try
                Trace.TraceInformation("GabineteQuery correlation={0} status={1} elapsedMs={2}", response.Correlacion, response.Estado, elapsed.ElapsedMilliseconds)
            Catch
                ' Diagnostic listeners must not replace a functional result.
            End Try
        End Try
        Return response
    End Function

    Private Shared Function DatePresentation(context As GabineteQueryContext, rows As IEnumerable(Of Dictionary(Of String, Object))) As Dictionary(Of String, Dictionary(Of String, GabineteQueryDateDto))
        Dim result As New Dictionary(Of String, Dictionary(Of String, GabineteQueryDateDto))(StringComparer.Ordinal)
        Dim columns = context.Columns.Where(Function(column) column.Projected AndAlso {"date", "datetime", "timestamp"}.Contains(column.DataType)).ToArray()
        For Each row In rows
            Dim id As Object = Nothing
            If Not row.TryGetValue("ID", id) OrElse id Is Nothing Then Continue For
            Dim values As New Dictionary(Of String, GabineteQueryDateDto)(StringComparer.Ordinal)
            For Each column In columns
                Dim value As Object = Nothing
                If Not row.TryGetValue(column.Name, value) Then Continue For
                Dim text As String = Nothing
                If value IsNot Nothing AndAlso value IsNot DBNull.Value Then
                    text = String.Empty
                    Dim calendar As DateTime = DateTime.MinValue
                    If TypeOf value Is DateTime Then
                        calendar = DirectCast(value, DateTime)
                    ElseIf TypeOf value Is MySql.Data.Types.MySqlDateTime Then
                        Dim mysqlDate = DirectCast(value, MySql.Data.Types.MySqlDateTime)
                        If mysqlDate.IsValidDateTime Then calendar = mysqlDate.GetDateTime()
                    End If
                    If calendar <> DateTime.MinValue Then text = calendar.ToString(If(column.DataType = "date", "yyyy-MM-dd", "yyyy-MM-dd'T'HH:mm:ss.FFFFFFF"), CultureInfo.InvariantCulture)
                End If
                Dim metadata = context.TableColumns.FirstOrDefault(Function(item) String.Equals(item.field, column.Name, StringComparison.OrdinalIgnoreCase))
                Dim field = If(metadata Is Nothing, column.Name, metadata.field)
                values(field) = New GabineteQueryDateDto With {.Tipo = column.DataType, .Valor = text}
            Next
            If values.Count > 0 Then result(Convert.ToString(id, CultureInfo.InvariantCulture)) = values
        Next
        Return result
    End Function

    Public Function Suggestions(request As GabineteQueryRequestDto) As GabineteSuggestionsResponseDto
        Dim response As New GabineteSuggestionsResponseDto With {.Correlacion = Guid.NewGuid().ToString("N")}
        Dim elapsed = Stopwatch.StartNew()
        Dim diagnosticStage = "REQUEST"
        Dim budgetStarted = clockMilliseconds()
        Try
            If request Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            diagnosticStage = "AUTHORIZE"
            Dim context = authorization.Resolve(request.IdGabinete)
            diagnosticStage = "BUILD"
            Dim original = builder.BuildSuggestions(request, context)
            Dim columns = If(String.IsNullOrEmpty(request.CampoTexto), context.Columns.Where(Function(c) c.Searchable), {context.FindColumn(request.CampoTexto, True)}.AsEnumerable()).ToList()
            ' Merge parameters use the connection collation. Preserve the original UNION
            ' for the whole scope if any field cannot safely participate in that ordering.
            If Not String.IsNullOrEmpty(request.ModoTexto) AndAlso request.ModoTexto <> "Contiene" Then
                Dim column = context.FindColumn(request.CampoTexto, True)
                Dim plan = If(request.ModoTexto = "Prefijo" AndAlso GabineteQuerySqlBuilder.CanCoverInteger(column), builder.BuildNumericSuggestions(request, context, column.Name), original)
                response.Sugerencias = SuggestionValues(ReadWithinBudget(plan, 15, budgetStarted))
            ElseIf columns.Any(Function(c) Not GabineteQuerySqlBuilder.CanCoverInteger(c) AndAlso Not (GabineteQuerySqlBuilder.CanCoverText(c) AndAlso c.TextOrderMatchesConnection)) Then
                response.Sugerencias = SuggestionValues(ReadRows(original, 15))
            Else
                Dim merged As New List(Of String)
                For Each column In columns
                    Dim values As List(Of String)
                    If GabineteQuerySqlBuilder.CanCoverInteger(column) Then
                        values = SuggestionValues(ReadWithinBudget(builder.BuildNumericSuggestions(request, context, column.Name), 15, budgetStarted))
                    ElseIf GabineteQuerySqlBuilder.CanCoverText(column) AndAlso column.TextOrderMatchesConnection Then
                        values = ReadTextSuggestions(request, context, column.Name, budgetStarted)
                    Else
                        Dim fieldRequest As New GabineteQueryRequestDto With {.IdGabinete = request.IdGabinete, .Termino = request.Termino, .TipoConsulta = request.TipoConsulta, .CampoTexto = column.Name}
                        values = SuggestionValues(ReadWithinBudget(builder.BuildSuggestions(fieldRequest, context), 15, budgetStarted))
                    End If
                    If values.Count > 0 Then
                        If merged.Count = 0 Then
                            merged = values
                        Else
                            merged = SuggestionValues(ReadWithinBudget(builder.BuildSuggestionMerge(merged.Concat(values)), 15, budgetStarted))
                        End If
                    End If
                Next
                response.Sugerencias = merged
            End If
            diagnosticStage = "PROJECT"
            response.Estado = If(response.Sugerencias.Count = 0, "Empty", "Ready")
        Catch ex As Exception
            GabineteQueryDiagnostics.TryRecord("Suggestions", response.Correlacion, diagnosticStage, elapsed.ElapsedMilliseconds, ex, diagnosticSink)
            response.Error = PublicError(ex)
        End Try
        Return response
    End Function

    Private Shared Function SuggestionValues(rows As List(Of Dictionary(Of String, Object))) As List(Of String)
        Return GabineteQueryDiagnostics.AtStage("PROJECT", Function() rows.Select(Function(r) Convert.ToString(r("sugerencia"), CultureInfo.InvariantCulture)).Distinct(StringComparer.Ordinal).ToList())
    End Function

    Private Function ReadTextSuggestions(request As GabineteQueryRequestDto, context As GabineteQueryContext, field As String, started As Double) As List(Of String)
        Dim values As New List(Of String)
        Dim afterValue As String = Nothing
        Do
            Dim candidates = ReadWithinBudget(builder.BuildTextSuggestionCandidates(request, context, field, afterValue), 32, started)
            If candidates.Count = 0 Then Exit Do
            Dim raw = candidates.Select(Function(r) Convert.ToString(r("candidate_value"), CultureInfo.InvariantCulture)).ToArray()
            values.AddRange(SuggestionValues(ReadWithinBudget(builder.BuildTextSuggestionEligibility(request, context, field, raw), 15, started)))
            If values.Count >= 15 OrElse candidates.Count < 32 Then Exit Do
            Dim nextValue = raw.Last()
            If String.Equals(afterValue, nextValue, StringComparison.Ordinal) Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
            afterValue = nextValue
        Loop
        If values.Count = 0 Then Return values
        ' Recheck the small final set together: never expose an unverified index candidate.
        Return SuggestionValues(ReadWithinBudget(builder.BuildTextSuggestionEligibility(request, context, field, values.Take(15)), 15, started))
    End Function

    Public Function QueryLegacy(request As GabineteQueryRequestDto, ByRef columns As List(Of class_campos_table_bostra_table)) As List(Of Dictionary(Of String, Object))
        Dim context = authorization.Resolve(request.IdGabinete)
        columns = context.TableColumns
        Return repository.Read(builder.Build(request, context, Nothing, 5000), 5000)
    End Function

    Public Shared Function FromLegacy(kind As Integer, term As String, cabinet As Integer, filters As List(Of Class_config_general_service)) As GabineteQueryRequestDto
        Dim request As New GabineteQueryRequestDto With {.IdGabinete = cabinet, .TipoConsulta = If(kind = 2, "General", "Avanzada"), .Termino = term}
        If kind <> 1 AndAlso kind <> 2 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        If kind = 1 Then
            If filters Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            For Each criterion In filters
                If criterion Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                Dim lower = Convert.ToString(criterion.value_campo, CultureInfo.InvariantCulture)
                Dim upper = Convert.ToString(criterion.value_campo_beetwen, CultureInfo.InvariantCulture)
                If String.IsNullOrWhiteSpace(lower) AndAlso String.IsNullOrWhiteSpace(upper) Then Continue For
                Dim isRange = Not String.IsNullOrEmpty(upper) OrElse {"DATE", "INT"}.Contains(Convert.ToString(criterion.tipo_campo, CultureInfo.InvariantCulture).ToUpperInvariant())
                request.Filtros.Add(New GabineteQueryFilterDto With {.Campo = criterion.name_campo, .Desde = lower, .Hasta = upper, .Operador = If(isRange, "Rango", "Igual")})
            Next
        End If
        Return request
    End Function

    Private Shared Function IsTimeout(ex As Exception) As Boolean
        For depth As Integer = 0 To 7
            If ex Is Nothing Then Exit For
            If TypeOf ex Is TimeoutException Then Return True
            If TypeOf ex Is MySqlException AndAlso {3024, -2}.Contains(DirectCast(ex, MySqlException).Number) Then Return True
            ex = ex.InnerException
        Next
        Return False
    End Function

    Public Shared Function PublicError(ex As Exception) As GabineteQueryErrorDto
        Dim code = If(TypeOf ex Is GabineteQueryException, DirectCast(ex, GabineteQueryException).Code, "GAB_QUERY_UNAVAILABLE")
        If Not TypeOf ex Is GabineteQueryException AndAlso IsTimeout(ex) Then code = "GAB_QUERY_TIMEOUT"
        Dim message As String
        Select Case code
            Case "GAB_QUERY_INVALID" : message = "Revise el criterio de búsqueda, los rangos y el orden seleccionado."
            Case "GAB_QUERY_FORBIDDEN" : message = "No tiene permiso para consultar o realizar esta operación en el gabinete."
            Case "GAB_QUERY_SESSION_EXPIRED" : message = "Su sesión ha terminado. Inicie sesión nuevamente."
            Case "GAB_QUERY_CURSOR_EXPIRED" : message = "El recorrido venció o cambió la consulta. Inicie la búsqueda nuevamente."
            Case "GAB_QUERY_TIMEOUT" : message = "La consulta superó el tiempo permitido. Use un criterio más preciso o un rango menor."
            Case "GAB_QUERY_INVALID_RESPONSE" : message = "No fue posible interpretar los resultados. Intente nuevamente."
            Case "GAB_EXPORT_LIMIT" : message = "La exportación supera los límites de tiempo, tamaño o formato. Use un filtro más preciso. No se descargó un archivo parcial."
            Case "GAB_EXPORT_BUSY" : message = "Ya hay una exportación en curso o se alcanzó la capacidad disponible. Espere e intente nuevamente."
            Case "GAB_EXPORT_EXPIRED" : message = "La exportación venció o el servicio se reinició. Iníciela nuevamente."
            Case "GAB_EXPORT_UNAVAILABLE" : message = "No fue posible preparar el archivo de exportación. Contacte soporte con la referencia."
            Case Else
                code = "GAB_QUERY_UNAVAILABLE"
                message = "No fue posible completar la consulta. Intente nuevamente o contacte soporte con la referencia."
        End Select
        Return New GabineteQueryErrorDto With {.Codigo = code, .MensajeVisible = message, .EsReintentable = code = "GAB_QUERY_TIMEOUT" OrElse code = "GAB_QUERY_UNAVAILABLE"}
    End Function

    Public Function AuthorizeAction(parameter As CDParamenterGabinete, action As String) As GabineteQueryContext
        If parameter Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim cabinetId As Integer
        Dim documentId As Long
        If Not Integer.TryParse(Convert.ToString(parameter.IdGabinete, CultureInfo.InvariantCulture), cabinetId) OrElse Not Long.TryParse(Convert.ToString(parameter.IdImagen, CultureInfo.InvariantCulture), documentId) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim context = authorization.Resolve(cabinetId, action)
        If Not String.Equals(context.TableName, Convert.ToString(parameter.NombreGabinete, CultureInfo.InvariantCulture), StringComparison.OrdinalIgnoreCase) OrElse Not repository.ContainsDocument(context, documentId) Then Throw New GabineteQueryException("GAB_QUERY_FORBIDDEN")
        Return context
    End Function

    Public Shared Sub ValidateIndexFields(context As GabineteQueryContext, fields As IEnumerable(Of Class_config_general_service))
        If context Is Nothing OrElse fields Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim selected As New HashSet(Of String)(StringComparer.OrdinalIgnoreCase)
        For Each field In fields
            If field Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            If field.atrib_chek <> 1 Then Continue For
            Dim column = context.FindEditableColumn(field.name_campo)
            If Not selected.Add(column.Name) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Next
    End Sub
End Class
