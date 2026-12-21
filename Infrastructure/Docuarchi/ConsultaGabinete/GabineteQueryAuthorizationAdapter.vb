Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq
Imports System.Web

Public Class GabineteQueryAuthorizationAdapter
    Private ReadOnly repository As GabineteQueryRepository
    Public Sub New()
        Me.New(New GabineteQueryRepository())
    End Sub
    Public Sub New(repository As GabineteQueryRepository)
        If repository Is Nothing Then Throw New ArgumentNullException(NameOf(repository))
        Me.repository = repository
    End Sub

    Private Shared Function ReadIdentity(ByRef groupId As Integer) As Integer
        Dim session = HttpContext.Current?.Session
        Dim userId As Integer
        If session Is Nothing OrElse Not Integer.TryParse(Convert.ToString(session("ID_USUARIO_DOCUARCHI"), CultureInfo.InvariantCulture), userId) OrElse userId <= 0 Then Throw New GabineteQueryException("GAB_QUERY_SESSION_EXPIRED")
        If session("DA_gruposusu") IsNot Nothing AndAlso (Not Integer.TryParse(Convert.ToString(session("DA_gruposusu"), CultureInfo.InvariantCulture), groupId) OrElse groupId < 0) Then Throw New GabineteQueryException("GAB_QUERY_SESSION_EXPIRED")
        Return userId
    End Function

    Protected Overridable Function ReadAllowedCabinets(userId As Integer, groupId As Integer) As List(Of CDGabinetesPermitidos)
        Dim allowed As List(Of CDGabinetesPermitidos) = Nothing
        If New ClassDaGabinete().SolicitaListaGabinetesPermitidos(groupId, userId, allowed) <> "YES" OrElse allowed Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        Return allowed
    End Function

    Protected Overridable Function ReadCabinetName(idGabinete As Integer) As String
        Dim table As String = Nothing
        If New Class_system1().SolicitaNombreGabinetePorId(idGabinete, table) <> "YES" Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        Return table
    End Function

    Protected Overridable Function ReadPermissions(table As String, userId As Integer, groupId As Integer) As stru_permiso_gabinete
        Dim permissions As stru_permiso_gabinete
        ' Preserve the existing group precedence and its user fallback; never use cached cabinet flags.
        If New ClassDaGabinete().SolicitaPermisosGeneralesGabinete(table, userId, groupId, permissions) <> "YES" Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        Return permissions
    End Function

    Protected Overridable Sub ReadMetadata(idGabinete As Integer, ByRef cabinetStructure() As estructura_gabinete, ByRef tableColumns As List(Of class_campos_table_bostra_table))
        Dim metadata As New Class_DETALLE_GABIENETE()
        If metadata.SolicitaEstructuraCamposGabinetePorId(idGabinete, cabinetStructure) <> "YES" OrElse cabinetStructure Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        If metadata.SolicitaEstructuraCamposConsultaGabineteBootStra(cabinetStructure, tableColumns) <> "YES" OrElse tableColumns Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
    End Sub

    Public Overridable Function Resolve(idGabinete As Integer, Optional action As String = "Read") As GabineteQueryContext
        Dim diagnosticStage = "AUTHORIZE"
        Try
            Dim groupId As Integer
            Dim userId = ReadIdentity(groupId)
            If idGabinete <= 0 OrElse Not {"Read", "Export", "Delete", "Update"}.Contains(action) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            Dim allowed = ReadAllowedCabinets(userId, groupId)
            If allowed Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
            Dim candidates = allowed.Where(Function(c) c IsNot Nothing AndAlso c.IdGabinete = idGabinete).ToList()
            If candidates.Count = 0 Then Throw New GabineteQueryException("GAB_QUERY_FORBIDDEN")
            If candidates.Count <> 1 Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
            Dim table = ReadCabinetName(idGabinete)
            GabineteQueryContext.QuoteIdentifier(table)
            Dim permissions = ReadPermissions(table, userId, groupId)
            Dim permission As Object
            Select Case action
                Case "Read" : permission = permissions.CONSULTA_IMAGEN
                Case "Export" : permission = permissions.EXPORTAR_LISTA_REGISTRO
                Case "Delete" : permission = permissions.ELIMINAR_REGISTRO
                Case "Update" : permission = permissions.ACTUALIZA_BATCH_REGISTRO
                Case Else : Throw New GabineteQueryException("GAB_QUERY_INVALID")
            End Select
            If Convert.ToInt32(If(permission, 0), CultureInfo.InvariantCulture) <> 1 Then Throw New GabineteQueryException("GAB_QUERY_FORBIDDEN")
            diagnosticStage = "METADATA"
            Dim cabinetStructure() As estructura_gabinete = Nothing
            Dim tableColumns As List(Of class_campos_table_bostra_table) = Nothing
            ReadMetadata(idGabinete, cabinetStructure, tableColumns)
            If cabinetStructure Is Nothing OrElse tableColumns Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
            Dim physical = repository.ReadPhysicalColumns(table)
            Dim columns As New List(Of GabineteQueryColumn)
            For Each pair In physical
                Dim field = pair.Key
                Dim tableColumn = tableColumns.FirstOrDefault(Function(c) String.Equals(c.field, field, StringComparison.OrdinalIgnoreCase) AndAlso c.viisble_sql = 1)
                Dim configured = cabinetStructure.FirstOrDefault(Function(c) String.Equals(c.CAMPO, field, StringComparison.OrdinalIgnoreCase))
                Dim filterable = configured.VISIBLE = 1 AndAlso configured.SISTEMA = 0 AndAlso configured.ESTADO = 0
                Dim editable = filterable AndAlso configured.CAMPO_ENABLE_DISABLE = 1 AndAlso configured.CAMPO_RADICADO <> 1 AndAlso Not String.Equals(field, "ENLASE", StringComparison.OrdinalIgnoreCase)
                ' These two storage criteria are explicitly offered by the legacy advanced form.
                If String.Equals(field, "ID", StringComparison.OrdinalIgnoreCase) OrElse String.Equals(field, "DATE1", StringComparison.OrdinalIgnoreCase) Then filterable = True
                If tableColumn IsNot Nothing OrElse filterable Then
                    Dim column As New GabineteQueryColumn(If(tableColumn IsNot Nothing, tableColumn.field, field), pair.Value.DataType, tableColumn IsNot Nothing AndAlso tableColumn.visible_like_sql = 1, pair.Value.Nullable, filterable, tableColumn IsNot Nothing, pair.Value.MaximumLength, editable, pair.Value.PhysicalColumnType, pair.Value.HasFullLeadingIndex, pair.Value.TextOrderMatchesConnection)
                    If tableColumn IsNot Nothing AndAlso Not column.CanSort Then
                        tableColumn.sortable = "false"
                        tableColumn.data_sortable = False
                    End If
                    columns.Add(column)
                End If
            Next
            If tableColumns.Where(Function(c) c.viisble_sql = 1).Any(Function(c) Not physical.ContainsKey(c.field)) Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
            Return New GabineteQueryContext(userId, idGabinete, table, columns.OrderBy(Function(c) c.Name, StringComparer.OrdinalIgnoreCase), tableColumns, Convert.ToInt32(If(permissions.MASTER_ELIMINAR_REGISTRO, 0), CultureInfo.InvariantCulture))
        Catch ex As Exception
            GabineteQueryDiagnostics.Mark(ex, diagnosticStage)
            Throw
        End Try
    End Function

    Public Overridable Function ResolveByName(table As String, action As String) As GabineteQueryContext
        Dim groupId As Integer
        Dim userId = ReadIdentity(groupId)
        GabineteQueryContext.QuoteIdentifier(table)
        Dim allowed = ReadAllowedCabinets(userId, groupId)
        If allowed Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        Dim candidates = allowed.Where(Function(c) c IsNot Nothing AndAlso String.Equals(c.NombreGabinete, table, StringComparison.OrdinalIgnoreCase)).ToList()
        If candidates.Count = 0 Then Throw New GabineteQueryException("GAB_QUERY_FORBIDDEN")
        If candidates.Count <> 1 Then Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        Dim cabinet = candidates(0)
        Dim result = Resolve(cabinet.IdGabinete, action)
        If Not String.Equals(result.TableName, table, StringComparison.OrdinalIgnoreCase) Then Throw New GabineteQueryException("GAB_QUERY_FORBIDDEN")
        Return result
    End Function
End Class
