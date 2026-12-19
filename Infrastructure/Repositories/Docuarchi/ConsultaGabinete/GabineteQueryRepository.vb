Imports System.Collections.Generic
Imports System.Globalization
Imports System.Web
Imports MySql.Data.MySqlClient

Public Class GabineteQueryRepository
    Private ReadOnly openConnection As Func(Of MySqlConnection)
    Public Sub New()
        Me.New(AddressOf OpenDAConnection)
    End Sub
    Public Sub New(factory As Func(Of MySqlConnection))
        If factory Is Nothing Then Throw New ArgumentNullException(NameOf(factory))
        openConnection = factory
    End Sub

    Private Shared Function OpenDAConnection() As MySqlConnection
        Dim connection As MySqlConnection = Nothing
        Dim session = HttpContext.Current?.Session
        If session Is Nothing OrElse Not String.Equals(Convert.ToString(session("DA_TYPE_DBMS_MODULO"), CultureInfo.InvariantCulture), "mysql", StringComparison.OrdinalIgnoreCase) Then Throw New GabineteQueryException("GAB_QUERY_SESSION_EXPIRED")
        Dim result = New conect.Dbase_Conction_Mysql_DA().Returna_Conexion_Mysql(connection)
        If result <> "YES" Then
            If connection IsNot Nothing Then connection.Dispose()
            Throw New GabineteQueryException("GAB_QUERY_UNAVAILABLE")
        End If
        Return connection
    End Function

    Private Shared Function ReadCommand(Of T)(factory As Func(Of MySqlCommand), project As Func(Of MySqlDataReader, T)) As T
        Return GabineteQueryDiagnostics.WithResource(Function() GabineteQueryDiagnostics.AtStage("COMMAND", factory),
            Function(command) GabineteQueryDiagnostics.WithResource(Function() GabineteQueryDiagnostics.AtStage("EXECUTE", Function() command.ExecuteReader()),
                Function(reader) GabineteQueryDiagnostics.AtStage("READ", Function() project(reader))))
    End Function

    Private Shared Function MetadataCommand(sql As String, table As String, connection As MySqlConnection) As MySqlCommand
        Dim plan As New GabineteQueryPlan With {.CommandText = sql, .TimeoutSeconds = 10}
        plan.Parameters.Add(New MySqlParameter("@table", MySqlDbType.VarChar) With {.Value = table})
        Return CreateCommand(plan, connection)
    End Function

    Public Overridable Function ReadPhysicalColumns(table As String) As Dictionary(Of String, GabineteQueryColumn)
        Return GabineteQueryDiagnostics.AtStage("METADATA", Function()
            GabineteQueryContext.QuoteIdentifier(table)
            Return GabineteQueryDiagnostics.WithResource(Function() GabineteQueryDiagnostics.AtStage("CONNECTION", openConnection), Function(connection)
                Dim result As New Dictionary(Of String, GabineteQueryColumn)(StringComparer.OrdinalIgnoreCase)
                Dim indexed As New HashSet(Of String)(StringComparer.OrdinalIgnoreCase)
                ReadCommand(Function() MetadataCommand("SELECT DISTINCT COLUMN_NAME FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=@table AND SEQ_IN_INDEX=1 AND SUB_PART IS NULL AND INDEX_TYPE='BTREE'", table, connection), Function(reader)
                    While reader.Read()
                        indexed.Add(reader.GetString(0))
                    End While
                    Return True
                End Function)
                ReadCommand(Function() MetadataCommand("SELECT COLUMN_NAME,DATA_TYPE,IS_NULLABLE,CHARACTER_MAXIMUM_LENGTH,COLUMN_TYPE,COLLATION_NAME,@@collation_connection FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=@table", table, connection), Function(reader)
                    While reader.Read()
                        Dim column = reader.GetString(0)
                        result.Add(column, New GabineteQueryColumn(column, reader.GetString(1), False, reader.GetString(2) = "YES", True, True, If(reader.IsDBNull(3), 0L, Convert.ToInt64(reader.GetValue(3), CultureInfo.InvariantCulture)), False, If(reader.IsDBNull(4), Nothing, reader.GetString(4)), indexed.Contains(column), Not reader.IsDBNull(5) AndAlso Not reader.IsDBNull(6) AndAlso String.Equals(reader.GetString(5), reader.GetString(6), StringComparison.OrdinalIgnoreCase)))
                    End While
                    Return True
                End Function)
                Return result
            End Function)
        End Function)
    End Function

    Public Overridable Function Read(plan As GabineteQueryPlan, maximumRows As Integer) As List(Of Dictionary(Of String, Object))
        If maximumRows < 1 OrElse maximumRows > 5000 Then Throw GabineteQueryDiagnostics.Mark(New GabineteQueryException("GAB_QUERY_INVALID"), "REQUEST")
        Return GabineteQueryDiagnostics.WithResource(Function() GabineteQueryDiagnostics.AtStage("CONNECTION", openConnection), Function(connection)
            Return ReadCommand(Function() CreateCommand(plan, connection), Function(reader)
                Dim rows As New List(Of Dictionary(Of String, Object))
                While reader.Read()
                    If rows.Count >= maximumRows Then Throw New GabineteQueryException("GAB_QUERY_INVALID_RESPONSE")
                    Dim row As New Dictionary(Of String, Object)(StringComparer.OrdinalIgnoreCase)
                    For index = 0 To reader.FieldCount - 1
                        row.Add(reader.GetName(index), If(reader.IsDBNull(index), Nothing, reader.GetValue(index)))
                    Next
                    rows.Add(row)
                End While
                Return rows
            End Function)
        End Function)
    End Function

    Public Shared Function CreateCommand(plan As GabineteQueryPlan, connection As MySqlConnection) As MySqlCommand
        Dim command As New MySqlCommand With {.Connection = connection}
        Try
            BindCommand(command, plan)
            Return command
        Catch
            Try
                command.Dispose()
            Catch
                ' A failed bind remains the primary exception.
            End Try
            Throw
        End Try
    End Function

    Public Shared Sub BindCommand(command As MySqlCommand, plan As GabineteQueryPlan)
        command.CommandText = plan.CommandText
        command.CommandTimeout = plan.TimeoutSeconds
        command.Parameters.Clear()
        For Each parameter In plan.Parameters
            command.Parameters.Add(DirectCast(parameter.Clone(), MySqlParameter))
        Next
    End Sub

    Public Overridable Function ContainsDocument(context As GabineteQueryContext, documentId As Long) As Boolean
        If documentId <= 0 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Dim plan As New GabineteQueryPlan With {.CommandText = "SELECT `ID` FROM " & GabineteQueryContext.QuoteIdentifier(context.TableName) & " WHERE `ID`=@document AND `DBT`<=1 LIMIT 1"}
        plan.Parameters.Add(New MySqlParameter("@document", MySqlDbType.Int64) With {.Value = documentId})
        Return Read(plan, 1).Count = 1
    End Function

    Public Overridable Function ForBackgroundRead() As GabineteQueryRepository
        ' Credentials stay only in this private factory; they are never in a job/file/response.
        Using connection = openConnection(), snapshot = connection.Clone()
            ' After Open, PersistSecurityInfo=false removes credentials from ConnectionString.
            ' An unopened connector clone retains its original settings without changing that policy.
            Dim settings As New MySqlConnectionStringBuilder(snapshot.ConnectionString) With {.ConnectionTimeout = 5}
            Return CreateBackgroundReader(settings.ConnectionString)
        End Using
    End Function

    Protected Overridable Function CreateBackgroundReader(configuration As String) As GabineteQueryRepository
        Return New GabineteQueryRepository(Function()
                                               Dim connection As New MySqlConnection(configuration)
                                               Try
                                                   connection.Open()
                                                   Return connection
                                               Catch
                                                   connection.Dispose()
                                                   Throw
                                               End Try
                                           End Function)
    End Function
End Class
