Imports System.Globalization
Imports System.Linq
Imports System.Security.Cryptography
Imports System.Text
Imports System.Web.Security
Imports Newtonsoft.Json

Public NotInheritable Class GabineteQueryCursorData
    Public Property Version As Integer = 1
    Public Property Huella As String
    Public Property UltimoId As Long
    Public Property UltimoValor As String
    Public Property EsNulo As Boolean
    Public Property ExpiraUtc As DateTime
End Class

Public NotInheritable Class GabineteQueryCursorProtector
    Private Shared ReadOnly Purpose As String() = {"DocuArchi", "GabineteQueryCursor", "v1"}

    Public Function Fingerprint(request As GabineteQueryRequestDto, context As GabineteQueryContext) As String
        Dim payload = New With {.User = context.UserId, .Gabinete = context.GabineteId, .Table = context.TableName, .Schema = context.Columns.Select(Function(c) New With {c.Name, c.DataType, c.Searchable, c.Nullable, c.Filterable, c.Projected, c.MaximumLength, c.CanSort, c.PhysicalColumnType}).ToArray(), .Tipo = request.TipoConsulta, .Termino = request.Termino, .Modo = request.ModoTexto, .Campo = request.CampoTexto, .Filtros = request.Filtros, .Orden = request.Orden, .Size = request.TamanoPagina}
        Using hash = SHA256.Create()
            Return Convert.ToBase64String(hash.ComputeHash(Encoding.UTF8.GetBytes(JsonConvert.SerializeObject(payload))))
        End Using
    End Function

    Public Function Protect(data As GabineteQueryCursorData) As String
        Return Convert.ToBase64String(MachineKey.Protect(Encoding.UTF8.GetBytes(JsonConvert.SerializeObject(data)), Purpose))
    End Function

    Public Function Unprotect(token As String, fingerprint As String, now As DateTime) As GabineteQueryCursorData
        Try
            If String.IsNullOrEmpty(token) OrElse token.Length > 8192 Then Throw New FormatException()
            Dim bytes = MachineKey.Unprotect(Convert.FromBase64String(token), Purpose)
            If bytes Is Nothing OrElse bytes.Length > 8192 Then Throw New FormatException()
            Dim data = JsonConvert.DeserializeObject(Of GabineteQueryCursorData)(Encoding.UTF8.GetString(bytes))
            If data Is Nothing OrElse data.Version <> 1 OrElse data.Huella <> fingerprint OrElse data.UltimoId <= 0 OrElse data.ExpiraUtc <= now OrElse data.ExpiraUtc > now.AddMinutes(16) Then Throw New FormatException()
            If data.UltimoValor IsNot Nothing AndAlso data.UltimoValor.Length > 4096 Then Throw New FormatException()
            Return data
        Catch ex As Exception
            Throw New GabineteQueryException("GAB_QUERY_CURSOR_EXPIRED")
        End Try
    End Function

    Public Function FromRow(row As Collections.Generic.Dictionary(Of String, Object), order As String, fingerprint As String) As GabineteQueryCursorData
        Dim value = row(order)
        Dim text As String = Nothing
        If value IsNot Nothing AndAlso value IsNot DBNull.Value Then
            If TypeOf value Is DateTime Then
                text = DirectCast(value, DateTime).ToString("yyyy-MM-ddTHH:mm:ss.fffffff", CultureInfo.InvariantCulture)
            Else
                text = Convert.ToString(value, CultureInfo.InvariantCulture)
            End If
        End If
        Return New GabineteQueryCursorData With {.Huella = fingerprint, .UltimoId = Convert.ToInt64(row("ID"), CultureInfo.InvariantCulture), .UltimoValor = text, .EsNulo = text Is Nothing, .ExpiraUtc = DateTime.UtcNow.AddMinutes(15)}
    End Function

    Public Function NextCursor(row As Collections.Generic.Dictionary(Of String, Object), order As String, fingerprint As String) As String
        Dim token = Protect(FromRow(row, order, fingerprint))
        If token.Length > 8192 Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Return token
    End Function
End Class
