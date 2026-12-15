Imports System
Imports System.Text
Imports System.Text.RegularExpressions
Imports Newtonsoft.Json.Linq

' Una clasificación por respuesta; nunca conserva datos o tokens entre solicitudes.
Public NotInheritable Class SiiQueryResult
    Public Property Source As JObject
    Public Property Inscriptions As JArray
    Public Property DependencyCode As String
    Public Property ResultCode As String
End Class

Public NotInheritable Class SiiQueryProviderException
    Inherits InvalidOperationException
    Public ReadOnly Property DependencyCode As String
    Public Sub New(ByVal code As String, ByVal originalCode As String)
        MyBase.New(code)
        DependencyCode = originalCode
    End Sub
End Class

Public NotInheritable Class SiiQueryResultClassifier
    Public Shared Function Classify(ByVal payload As Byte()) As SiiQueryResult
        Dim source As JObject
        Try
            source = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(payload))
        Catch
            Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", Nothing)
        End Try
        Dim codeToken = SiiImportContractMapper.Token(source, "codigoerror")
        Dim messageToken = SiiImportContractMapper.Token(source, "mensajeerror")
        Dim inscriptions = TryCast(SiiImportContractMapper.Token(source, "inscripciones"), JArray)
        Dim code = If(codeToken IsNot Nothing AndAlso codeToken.Type = JTokenType.String, codeToken.ToString().Trim(), String.Empty)
        If code.Length = 0 OrElse messageToken Is Nothing OrElse messageToken.Type <> JTokenType.String OrElse inscriptions Is Nothing Then
            Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
        End If
        Dim message = Regex.Replace(messageToken.ToString().Trim(), "\s+", " ").ToUpperInvariant()
        If code = "9998" Then
            If inscriptions.Count > 0 Then Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
            Throw New SiiQueryProviderException("SII_TOKEN_INVALID", code)
        End If
        If code = "9999" Then
            If inscriptions.Count > 0 Then Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
            If message <> "NO SE ENCONTRARON RESULTADOS PARA EL RADICADO SOLICITADO" Then Throw New SiiQueryProviderException("SII_QUERY_PROVIDER_ERROR", code)
        ElseIf code <> "0000" Then
            Throw New SiiQueryProviderException("SII_QUERY_REJECTED", code)
        ElseIf message.Length > 0 Then
            Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
        End If
        For Each inscription In inscriptions
            If inscription.Type <> JTokenType.Object Then Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
            Dim images = TryCast(SiiImportContractMapper.Token(DirectCast(inscription, JObject), "imagenes"), JArray)
            If images Is Nothing Then Throw New SiiQueryProviderException("SII_INSCRIPTION_SEAL_MISSING", code)
            Dim sealCount As Integer = 0
            If images IsNot Nothing Then
                For Each image In images
                    If image.Type <> JTokenType.Object Then Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
                    If SiiImportContractMapper.IsInscriptionAttachment(DirectCast(image, JObject)) Then sealCount += 1
                Next
            End If
            If sealCount = 0 Then Throw New SiiQueryProviderException("SII_INSCRIPTION_SEAL_MISSING", code)
            If sealCount > 1 Then Throw New SiiQueryProviderException("SII_INSCRIPTION_SEAL_AMBIGUOUS", code)
            Dim entry = DirectCast(inscription, JObject)
            For Each field In New String() {"libro", "registro"}
                Dim identity = SiiImportContractMapper.Token(entry, field)
                If identity Is Nothing OrElse identity.Type <> JTokenType.String OrElse String.IsNullOrWhiteSpace(identity.ToString()) Then Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
            Next
            For Each image As JObject In images
                If SiiImportContractMapper.IsInscriptionAttachment(image) Then
                    Dim identity = SiiImportContractMapper.Token(image, "idanexo")
                    If identity Is Nothing OrElse identity.Type <> JTokenType.String OrElse String.IsNullOrWhiteSpace(identity.ToString()) Then Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
                    Try
                        SiiImportContractMapper.ContentTypeForFormat(SiiImportContractMapper.Value(image, "formato"))
                    Catch ex As InvalidOperationException
                        Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", code)
                    End Try
                End If
            Next
        Next
        Return New SiiQueryResult With {.Source = source, .Inscriptions = inscriptions, .DependencyCode = code,
            .ResultCode = If(inscriptions.Count = 0, "SII_INSCRIPTIONS_EMPTY", "SII_ITEMS_READY")}
    End Function
End Class
