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

    Public Sub New()
        Me.New(New GabineteQueryAuthorizationAdapter(), New GabineteQueryRepository())
    End Sub
    Public Sub New(authorization As GabineteQueryAuthorizationAdapter, repository As GabineteQueryRepository)
        Me.authorization = authorization
        Me.repository = repository
    End Sub

    Public Function Query(request As GabineteQueryRequestDto) As GabineteQueryResponseDto
        Dim response As New GabineteQueryResponseDto With {.Correlacion = Guid.NewGuid().ToString("N")}
        Dim elapsed = Stopwatch.StartNew()
        Try
            If request Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            Dim context = authorization.Resolve(request.IdGabinete)
            Dim normalized = builder.Normalize(request, context)
            Dim fingerprint = cursors.Fingerprint(normalized, context)
            Dim after As GabineteQueryCursorData = Nothing
            If Not String.IsNullOrEmpty(normalized.Cursor) Then after = cursors.Unprotect(normalized.Cursor, fingerprint, DateTime.UtcNow)
            Dim rows = repository.Read(builder.Build(normalized, context, after), normalized.TamanoPagina + 1)
            response.TieneMas = rows.Count > normalized.TamanoPagina
            response.Filas = rows.Take(normalized.TamanoPagina).ToList()
            response.Columnas = context.TableColumns
            If response.TieneMas Then response.CursorSiguiente = cursors.NextCursor(response.Filas.Last(), normalized.Orden.Campo, fingerprint)
            response.Estado = If(response.Filas.Count = 0, "Empty", "Ready")
        Catch ex As Exception
            response.Estado = "Error"
            response.Filas.Clear()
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

    Public Function Suggestions(request As GabineteQueryRequestDto) As GabineteSuggestionsResponseDto
        Dim response As New GabineteSuggestionsResponseDto With {.Correlacion = Guid.NewGuid().ToString("N")}
        Try
            If request Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            Dim context = authorization.Resolve(request.IdGabinete)
            Dim rows = repository.Read(builder.BuildSuggestions(request, context), 15)
            response.Sugerencias = rows.Select(Function(r) Convert.ToString(r("sugerencia"), CultureInfo.InvariantCulture)).Distinct(StringComparer.Ordinal).ToList()
            response.Estado = If(response.Sugerencias.Count = 0, "Empty", "Ready")
        Catch ex As Exception
            response.Error = PublicError(ex)
        End Try
        Return response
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

    Public Shared Function PublicError(ex As Exception) As GabineteQueryErrorDto
        Dim code = If(TypeOf ex Is GabineteQueryException, DirectCast(ex, GabineteQueryException).Code, "GAB_QUERY_UNAVAILABLE")
        If TypeOf ex Is MySqlException AndAlso {3024, -2}.Contains(DirectCast(ex, MySqlException).Number) Then code = "GAB_QUERY_TIMEOUT"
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
