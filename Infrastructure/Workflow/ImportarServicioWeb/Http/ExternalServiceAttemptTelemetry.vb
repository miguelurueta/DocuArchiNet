Imports System
Imports System.Text.RegularExpressions

Public NotInheritable Class NullExternalServiceAttemptRecorder
    Implements IExternalServiceAttemptRecorder
    Public Sub Registrar(ByVal intento As IntentoServicioExterno) Implements IExternalServiceAttemptRecorder.Registrar
    End Sub
End Class

Public NotInheritable Class ExternalServiceAttemptNormalizer
    Public Shared Function Create(ByVal providerId As String, ByVal operation As String, ByVal correlationId As String,
                                  ByVal startedUtc As DateTime, ByVal finishedUtc As DateTime, ByVal durationMs As Long,
                                  ByVal failure As Exception, Optional ByVal intentId As String = Nothing,
                                  Optional ByVal clientItemId As String = Nothing, Optional ByVal operationId As String = Nothing,
                                  Optional ByVal taskId As Nullable(Of Long) = Nothing, Optional ByVal radicado As String = Nothing,
                                  Optional ByVal codigoBarras As String = Nothing, Optional ByVal referenciaProveedor As String = Nothing,
                                  Optional ByVal dependencyCode As String = Nothing, Optional ByVal functionalResult As String = Nothing) As IntentoServicioExterno
        Dim result As New IntentoServicioExterno With {.ProviderId=providerId,.Operacion=operation,.CorrelationId=Limit(correlationId,128),
            .IntentId=Limit(intentId,32),.ClientItemId=Limit(clientItemId,128),.OperationId=Limit(operationId,128),
            .TaskId=taskId,.Radicado=Limit(radicado,40),.CodigoBarras=Limit(codigoBarras,20),.ReferenciaProveedor=Limit(referenciaProveedor,120),
            .FechaInicioUtc=startedUtc,.FechaFinUtc=finishedUtc,.DuracionMs=Math.Max(0,durationMs),.Exitoso=(failure Is Nothing)}
        If dependencyCode IsNot Nothing AndAlso Text.RegularExpressions.Regex.IsMatch(dependencyCode, "^[0-9]{4}$") Then result.CodigoDependencia = dependencyCode
        If failure Is Nothing Then
            If functionalResult = "SII_INSCRIPTIONS_EMPTY" Then result.MensajeDiagnostico = "Consulta completada sin inscripciones."
            Return result
        End If
        Dim external = TryCast(failure, ExternalImportHttpException)
        Dim code = If(external IsNot Nothing AndAlso external.ErrorDetail IsNot Nothing, external.ErrorDetail.Code, SafeFailureCode(failure))
        result.CodigoError = code
        If result.CodigoDependencia Is Nothing AndAlso Not TypeOf failure Is SiiQueryProviderException Then result.CodigoDependencia = code
        If external IsNot Nothing AndAlso external.ErrorDetail IsNot Nothing Then result.EstadoHttp = external.ErrorDetail.HttpStatus
        Select Case code
            Case "EXTERNAL_TIMEOUT" : result.CategoriaError="TIMEOUT" : result.Reintentable=True
            Case "EXTERNAL_UNAVAILABLE" : result.CategoriaError="NETWORK" : result.Reintentable=True
            Case "EXTERNAL_ACCESS_DENIED", "SII_TOKEN_INVALID_CREDENTIALS" : result.CategoriaError="AUTHENTICATION"
            Case "EXTERNAL_CANCELLED" : result.CategoriaError="CANCELLED"
            Case "SII_TOKEN_INVALID", "SII_QUERY_PROVIDER_ERROR", "SII_TOKEN_REJECTED" : result.CategoriaError="BUSINESS_REJECTION" : result.Reintentable=(code="SII_TOKEN_INVALID")
            Case "SII_ITEM_NOT_FOUND", "SII_INSCRIPTION_SEAL_MISSING", "SII_INSCRIPTION_SEAL_AMBIGUOUS" : result.CategoriaError="BUSINESS_REJECTION"
            Case Else : result.CategoriaError="INVALID_RESPONSE"
        End Select
        result.MensajeDiagnostico = "Fallo normalizado del proveedor externo."
        Return result
    End Function

    Private Shared Function SafeFailureCode(ByVal failure As Exception) As String
        If failure Is Nothing Then Return Nothing
        Dim candidate = If(failure.Message, String.Empty).Trim().ToUpperInvariant()
        Select Case candidate
            Case "SII_TOKEN_INVALID", "SII_TOKEN_INVALID_CREDENTIALS", "SII_TOKEN_REJECTED", "SII_TOKEN_RENEWAL_FAILED",
                 "SII_QUERY_PROVIDER_ERROR", "SII_QUERY_REJECTED", "SII_QUERY_INVALID_RESPONSE", "SII_ITEM_NOT_FOUND",
                 "SII_INSCRIPTION_SEAL_MISSING", "SII_INSCRIPTION_SEAL_AMBIGUOUS", "SII_ANNEX_QUERY_REJECTED",
                 "SII_SUBJECT_NOT_FOUND", "SII_SUBJECT_REJECTED", "SII_SUBJECT_TOKEN_INVALID",
                 "SII_RESOURCE_HOST_NOT_ALLOWED", "SII_RESOURCE_URL_INVALID", "SII_RESOURCE_SCHEME_NOT_ALLOWED", "SII_RESOURCE_FORMAT_UNSUPPORTED"
                Return candidate
        End Select
        If TypeOf failure Is OperationCanceledException Then Return "EXTERNAL_TIMEOUT"
        Return "EXTERNAL_INVALID_RESPONSE"
    End Function
    Private Shared Function Limit(ByVal value As String, ByVal maximum As Integer) As String
        Dim clean = If(value, String.Empty).Trim()
        Return If(clean.Length > maximum, clean.Substring(0, maximum), clean)
    End Function
End Class
