Imports System
Imports System.Collections.Generic
Imports System.Collections.Concurrent
Imports System.Net.Http
Imports System.Diagnostics
Imports System.Text
Imports System.Threading
Imports System.Threading.Tasks
Imports Newtonsoft.Json
Imports Newtonsoft.Json.Linq
Imports System.Text.RegularExpressions

' Token y consultarInformacionSello se ejecutan en servidor; nunca se acepta una URL del navegador.
Public NotInheritable Class SiiExternalImportProviderClient
    Private ReadOnly _transport As ExternalImportHttpTransport
    Private ReadOnly _baseUri As Uri
    Private ReadOnly _companyCode, _serviceUser, _servicePassword As String
    Private ReadOnly _timeout As TimeSpan
    Private ReadOnly _maximumResponseBytes As Long
    Private ReadOnly _allowedDownloadHosts As ISet(Of String)
    Private ReadOnly _fallback As IExternalServiceTelemetryFallback
    Private ReadOnly _attempts As IExternalServiceAttemptRecorder
    Private ReadOnly _resolvedMetadata As New ConcurrentDictionary(Of String, MetadatosDocumentoSii)(StringComparer.Ordinal)

    Public Sub New(ByVal transport As ExternalImportHttpTransport, ByVal baseUri As Uri,
                   ByVal companyCode As String, ByVal serviceUser As String, ByVal servicePassword As String,
                   ByVal timeout As TimeSpan, ByVal maximumResponseBytes As Long, ByVal allowedDownloadHosts As IEnumerable(Of String))
        Me.New(transport, baseUri, companyCode, serviceUser, servicePassword, timeout, maximumResponseBytes, allowedDownloadHosts, New NullExternalServiceAttemptRecorder())
    End Sub

    Public Sub New(ByVal transport As ExternalImportHttpTransport, ByVal baseUri As Uri,
                   ByVal companyCode As String, ByVal serviceUser As String, ByVal servicePassword As String,
                   ByVal timeout As TimeSpan, ByVal maximumResponseBytes As Long, ByVal allowedDownloadHosts As IEnumerable(Of String),
                   ByVal attempts As IExternalServiceAttemptRecorder,
                   Optional ByVal fallback As IExternalServiceTelemetryFallback = Nothing)
        If transport Is Nothing Then Throw New ArgumentNullException("transport")
        If baseUri Is Nothing OrElse Not baseUri.IsAbsoluteUri OrElse
           (baseUri.Scheme <> Uri.UriSchemeHttp AndAlso baseUri.Scheme <> Uri.UriSchemeHttps) Then
            Throw New ArgumentException("Se requiere URI SII HTTP o HTTPS absoluta.", "baseUri")
        End If
        If String.IsNullOrWhiteSpace(companyCode) OrElse String.IsNullOrWhiteSpace(serviceUser) OrElse String.IsNullOrWhiteSpace(servicePassword) Then Throw New ArgumentException("Configuración SII incompleta.")
        If companyCode.Trim().Length > 2 OrElse serviceUser.Trim().Length > 20 OrElse servicePassword.Length > 64 Then Throw New ArgumentException("SII_CREDENTIAL_FIELDS_INVALID_LENGTH")
        If attempts Is Nothing Then Throw New ArgumentNullException("attempts")
        _transport = transport : _baseUri = baseUri : _companyCode = companyCode.Trim() : _serviceUser = serviceUser.Trim() : _servicePassword = servicePassword : _attempts = attempts
        _fallback = If(fallback, New ExternalServiceTelemetryFallback())
        _timeout = timeout : _maximumResponseBytes = maximumResponseBytes
        _allowedDownloadHosts = New HashSet(Of String)(If(allowedDownloadHosts, New String() {}), StringComparer.OrdinalIgnoreCase)
        If _allowedDownloadHosts.Count = 0 Then _allowedDownloadHosts.Add(baseUri.Host)
    End Sub

    Public Function QueryItemsAsync(ByVal request As QueryItemsRequestDto, ByVal cancellationToken As CancellationToken) As Task(Of Byte())
        If request Is Nothing OrElse String.IsNullOrWhiteSpace(request.CodigoBarras) Then Throw New ArgumentException("Código de barras obligatorio.", "request")
        If request.CodigoBarras.Trim().Length > 15 Then Throw New ArgumentException("SII_BARCODE_INVALID", "request")
        Return QueryListAsync(request, cancellationToken)
    End Function

    Private Async Function QueryListAsync(ByVal request As QueryItemsRequestDto, ByVal cancellationToken As CancellationToken) As Task(Of Byte())
        Dim watch = Stopwatch.StartNew()
        Dim budget = TimeSpan.FromTicks(_timeout.Ticks * 2)
        Dim barcode = request.CodigoBarras.Trim()
        For attempt As Integer = 0 To 1
            cancellationToken.ThrowIfCancellationRequested()
            Dim token As String
            Try
                token = Await ObserveAsync("SOLICITAR_TOKEN", request.CorrelationId,
                    Async Function()
                        Dim bytes = Await PostAsync(Endpoint("solicitarToken"), New Dictionary(Of String, String) From {
                            {"codigoempresa", _companyCode}, {"usuariows", _serviceUser}, {"clavews", _servicePassword}},
                            request.CorrelationId, cancellationToken, Remaining(watch, budget, cancellationToken)).ConfigureAwait(False)
                        Dim source As JObject
                        Try
                            source = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(bytes))
                        Catch
                            Throw New SiiQueryProviderException("SII_QUERY_INVALID_RESPONSE", Nothing)
                        End Try
                        Dim code = Value(source, "codigoerror"), tokenValue = Value(source, "token")
                        If code = "9999" Then Throw New SiiQueryProviderException("SII_TOKEN_INVALID_CREDENTIALS", code)
                        If code <> "0000" OrElse tokenValue.Length = 0 OrElse tokenValue.Length > 256 OrElse Value(source, "mensajeerror").Length > 0 Then Throw New SiiQueryProviderException("SII_TOKEN_REJECTED", code)
                        Return tokenValue
                    End Function, Nothing, Nothing, request.OperationId, request.TaskId, Nothing, barcode, barcode, "0000").ConfigureAwait(False)
            Catch ex As ExternalImportHttpException When ex.ErrorDetail IsNot Nothing AndAlso
                (ex.ErrorDetail.Code = "EXTERNAL_TIMEOUT" OrElse ex.ErrorDetail.Code = "EXTERNAL_CANCELLED")
                Throw
            Catch ex As Exception When attempt = 1 AndAlso Not cancellationToken.IsCancellationRequested
                Throw New SiiQueryProviderException("SII_TOKEN_RENEWAL_FAILED", Nothing)
            End Try
            Try
                Return Await ObserveAsync("CONSULTAR_SELLO", request.CorrelationId,
                    Async Function()
                        Dim bytes = Await PostAsync(Endpoint("consultarInformacionSello"), New Dictionary(Of String, String) From {
                            {"codigoempresa", _companyCode}, {"usuariows", _serviceUser}, {"token", token}, {"radicado", barcode}},
                            request.CorrelationId, cancellationToken, Remaining(watch, budget, cancellationToken)).ConfigureAwait(False)
                        SiiQueryResultClassifier.Classify(bytes)
                        Return bytes
                    End Function, Nothing, Nothing, request.OperationId, request.TaskId, Nothing, request.CodigoBarras.Trim(), request.CodigoBarras.Trim()).ConfigureAwait(False)
            Catch ex As SiiQueryProviderException When ex.Message = "SII_TOKEN_INVALID"
                If attempt = 1 Then Throw New SiiQueryProviderException("SII_TOKEN_RENEWAL_FAILED", ex.DependencyCode)
            End Try
        Next
        Throw New SiiQueryProviderException("SII_TOKEN_RENEWAL_FAILED", "9998")
    End Function

    Private Function Remaining(ByVal watch As Stopwatch, ByVal budget As TimeSpan, ByVal cancellationToken As CancellationToken) As TimeSpan
        cancellationToken.ThrowIfCancellationRequested()
        Dim left = budget - watch.Elapsed
        If left <= TimeSpan.Zero Then Throw New ExternalImportHttpException(New ExternalImportHttpError("EXTERNAL_TIMEOUT", "El proveedor excedió el tiempo permitido.", Nothing))
        Return If(left < _timeout, left, _timeout)
    End Function

    Public Async Function QueryAnnexesAsync(ByVal request As QueryItemsRequestDto, ByVal cancellationToken As CancellationToken) As Task(Of QueryItemsResponseDto)
        ValidateAnnexContext(request.CodigoBarras, request.CorrelationId)
        Dim source = Await QueryRadicadoAsync(request.CodigoBarras.Trim(), request.CorrelationId, cancellationToken,
            request.OperationId, request.TaskId, request.CodigoBarras.Trim()).ConfigureAwait(False)
        Return SiiEnlaseAnnexContractMapper.MapQuery(source, request)
    End Function

    Public Async Function GetAnnexPreviewContentAsync(ByVal request As GetPreviewRequestDto,
                                                       ByVal cancellationToken As CancellationToken) As Task(Of SiiPreviewContent)
        If request Is Nothing OrElse String.IsNullOrWhiteSpace(request.ExternalKey) Then Throw New ArgumentException("SII_ANNEX_ID_REQUIRED", "request")
        ValidateAnnexContext(request.CodigoBarras, request.CorrelationId)
        Dim source = Await QueryRadicadoAsync(request.CodigoBarras.Trim(), request.CorrelationId, cancellationToken,
            request.OperationId, request.TaskId, request.ExternalKey).ConfigureAwait(False)
        Dim selected = SiiEnlaseAnnexContractMapper.Resolve(source, request.ExternalKey)
        Dim resolved As New ResolvedImage With {.Url = selected.Url, .ContentType = selected.ContentType,
            .CodigoBarras = request.CodigoBarras.Trim(), .Metadata = New MetadatosDocumentoSii With {
                .IdAnexo = selected.IdAnexo, .Formato = selected.Formato, .TipoImagen = selected.Tipo,
                .TipoAnexo = selected.TipoAnexo, .TipoSirep = selected.TipoSirep,
                .TipoDigitalizacion = selected.TipoDigitalizacion, .IdentificadorImagen = selected.Identificador,
                .FechaDocumento = selected.FechaDocumento, .Origen = selected.Origen,
                .Observaciones = selected.Observaciones, .RazonSocial = selected.Nombre,
                .NitCedula = selected.Identificacion, .Matricula = selected.Matricula,
                .Proponente = selected.Proponente}}
        Dim content = Await DownloadSelectedAsync(resolved, request.CorrelationId, cancellationToken, Nothing, Nothing,
            request.OperationId, request.TaskId, Nothing, request.CodigoBarras.Trim(), request.ExternalKey).ConfigureAwait(False)
        Return New SiiPreviewContent With {.ExternalKey = request.ExternalKey, .ContentType = selected.ContentType,
            .FileName = selected.FileName, .Content = content}
    End Function
    Public Async Function ResolveExpedientSubjectAsync(ByVal cabinetName As String, ByVal enrollment As String,
        ByVal proponent As String, ByVal correlationId As String, ByVal cancellationToken As CancellationToken,
        Optional ByVal taskId As Nullable(Of Long) = Nothing) As Task(Of SujetoExpedienteSii)
        Dim cabinet = If(cabinetName, String.Empty).Trim().ToUpperInvariant()
        Dim lookup As String
        Dim endpointName As String
        Dim lookupName As String
        Select Case cabinet
            Case "MERCANTIL"
                lookup = CanonicalPositiveNumber(enrollment)
                endpointName = "consultarExpedienteMercantil" : lookupName = "matricula"
            Case "ESAL"
                lookup = CanonicalPositiveNumber(enrollment)
                If lookup.StartsWith("9000", StringComparison.Ordinal) AndAlso lookup.Length > 4 Then lookup = CanonicalPositiveNumber(lookup.Substring(4))
                lookup = "S0" & lookup
                endpointName = "consultarExpedienteMercantil" : lookupName = "matricula"
            Case "RUP"
                lookup = CanonicalPositiveNumber(proponent)
                endpointName = "consultarExpedienteProponente" : lookupName = "proponente"
            Case Else
                Throw New InvalidOperationException("EXPEDIENT_CABINET_NOT_SUPPORTED")
        End Select
        If String.IsNullOrWhiteSpace(correlationId) Then Throw New ArgumentException("SII_CORRELATION_REQUIRED", "correlationId")

        Dim token = Await RequestTokenAsync(correlationId, cancellationToken, taskId, lookup).ConfigureAwait(False)
        Return Await ObserveAsync("CONSULTAR_SUJETO_EXPEDIENTE", correlationId,
            Async Function()
                Dim bytes = Await PostAsync(Endpoint(endpointName), New Dictionary(Of String, String) From {
                    {"codigoempresa", _companyCode}, {"usuariows", _serviceUser}, {"token", token}, {lookupName, lookup}}, correlationId, cancellationToken).ConfigureAwait(False)
                Dim source = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(bytes))
                Dim resultCode = SiiImportContractMapper.Value(source, "codigoerror")
                If resultCode = "9998" Then Throw New InvalidOperationException("SII_SUBJECT_TOKEN_INVALID")
                If resultCode = "9999" Then Throw New InvalidOperationException("SII_SUBJECT_NOT_FOUND")
                If SiiImportContractMapper.Value(source, "mensajeerror").Length > 0 OrElse
                   (resultCode.Length > 0 AndAlso resultCode <> "0000") Then Throw New InvalidOperationException("SII_SUBJECT_REJECTED")
                Dim identification = SiiImportContractMapper.Value(source, "nit")
                Dim name = SiiImportContractMapper.Value(source, "nombre")
                Return New SujetoExpedienteSii With {
                    .MatriculaCanonica = CanonicalPositiveNumber(If(cabinet = "RUP", proponent, enrollment)),
                    .Identificacion = identification.Trim(), .RazonSocial = name.Trim(),
                    .MatriculaPropietario = SiiImportContractMapper.Value(source, "matriculapro").Trim(),
                    .IdentificacionPropietario = SiiImportContractMapper.Value(source, "identificacionpro").Trim(),
                    .NombrePropietario = SiiImportContractMapper.Value(source, "nombrepro").Trim()}
            End Function, Nothing, Nothing, Nothing, taskId, Nothing, Nothing, lookup).ConfigureAwait(False)
    End Function

    Private Async Function RequestTokenAsync(ByVal correlationId As String, ByVal cancellationToken As CancellationToken,
                                              ByVal taskId As Nullable(Of Long), ByVal reference As String) As Task(Of String)
        Return Await ObserveAsync("SOLICITAR_TOKEN_SUJETO", correlationId,
            Async Function()
                Dim tokenBytes = Await PostAsync(Endpoint("solicitarToken"), New Dictionary(Of String, String) From {
                    {"codigoempresa", _companyCode}, {"usuariows", _serviceUser}, {"clavews", _servicePassword}}, correlationId, cancellationToken).ConfigureAwait(False)
                Dim tokenJson = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(tokenBytes))
                Dim value = SiiImportContractMapper.Value(tokenJson, "token")
                Dim resultCode = SiiImportContractMapper.Value(tokenJson, "codigoerror")
                If resultCode = "9999" Then Throw New InvalidOperationException("SII_TOKEN_INVALID_CREDENTIALS")
                If value.Length = 0 OrElse value.Length > 256 OrElse SiiImportContractMapper.Value(tokenJson, "mensajeerror").Length > 0 OrElse
                   (resultCode.Length > 0 AndAlso resultCode <> "0000") Then Throw New InvalidOperationException("SII_TOKEN_REJECTED")
                Return value
            End Function, Nothing, Nothing, Nothing, taskId, Nothing, Nothing, reference).ConfigureAwait(False)
    End Function

    Private Shared Function CanonicalPositiveNumber(ByVal value As String) As String
        Dim canonical = Regex.Replace(If(value, String.Empty).Trim(), "[^0-9]", String.Empty).TrimStart("0"c)
        If canonical.Length = 0 Then Throw New InvalidOperationException("EXPEDIENT_IDENTITY_INVALID")
        Return canonical
    End Function

    Public Async Function GetPreviewMetadataAsync(ByVal request As GetPreviewRequestDto, ByVal cancellationToken As CancellationToken) As Task(Of Byte())
        Dim selected = Await ResolveImageAsync(request.ExternalKey, request.CorrelationId, cancellationToken, Nothing, Nothing,
            request.OperationId, request.TaskId, Nothing, request.ExternalKey).ConfigureAwait(False)
        Dim content = Await DownloadSelectedAsync(selected, request.CorrelationId, cancellationToken, Nothing, Nothing,
            request.OperationId, request.TaskId, Nothing, selected.CodigoBarras, request.ExternalKey).ConfigureAwait(False)
        Dim result As New JObject From {{"descriptorId", request.ExternalKey}, {"contentType", selected.ContentType},
            {"length", content.LongLength}, {"disposition", "inline"}, {"expiresAtUtc", DateTime.UtcNow.AddMinutes(5)}}
        Return Encoding.UTF8.GetBytes(result.ToString(Formatting.None))
    End Function

    Public Async Function GetPreviewContentAsync(ByVal request As GetPreviewRequestDto,
                                                 ByVal cancellationToken As CancellationToken) As Task(Of SiiPreviewContent)
        If request Is Nothing Then Throw New ArgumentNullException("request")
        Dim selected = Await ResolveImageAsync(request.ExternalKey, request.CorrelationId, cancellationToken, Nothing, Nothing,
            request.OperationId, request.TaskId, Nothing, request.ExternalKey).ConfigureAwait(False)
        Dim content = Await DownloadSelectedAsync(selected, request.CorrelationId, cancellationToken, Nothing, Nothing,
            request.OperationId, request.TaskId, Nothing, selected.CodigoBarras, request.ExternalKey).ConfigureAwait(False)
        Return New SiiPreviewContent With {.ExternalKey = request.ExternalKey, .ContentType = selected.ContentType,
            .FileName = "preview", .Content = content}
    End Function

    Public Async Function DownloadAsync(ByVal externalKey As String, ByVal correlationId As String, ByVal cancellationToken As CancellationToken,
                                        Optional ByVal intentId As String = Nothing, Optional ByVal clientItemId As String = Nothing,
                                        Optional ByVal operationId As String = Nothing, Optional ByVal taskId As Nullable(Of Long) = Nothing,
                                        Optional ByVal radicado As String = Nothing, Optional ByVal referenciaProveedor As String = Nothing) As Task(Of Byte())
        Dim selected = Await ResolveImageAsync(externalKey, correlationId, cancellationToken, intentId, clientItemId,
            operationId, taskId, radicado, referenciaProveedor).ConfigureAwait(False)
        _resolvedMetadata(CacheKey(externalKey, correlationId)) = selected.Metadata
        Return Await DownloadSelectedAsync(selected, correlationId, cancellationToken, intentId, clientItemId, operationId,
            taskId, radicado, selected.CodigoBarras, referenciaProveedor).ConfigureAwait(False)
    End Function

    Public Async Function DownloadAnnexAsync(ByVal externalKey As String, ByVal providerReference As String,
                                             ByVal correlationId As String, ByVal cancellationToken As CancellationToken,
                                             Optional ByVal intentId As String = Nothing,
                                             Optional ByVal clientItemId As String = Nothing,
                                             Optional ByVal operationId As String = Nothing,
                                             Optional ByVal taskId As Nullable(Of Long) = Nothing,
                                             Optional ByVal radicado As String = Nothing) As Task(Of Byte())
        If String.IsNullOrWhiteSpace(externalKey) Then Throw New ArgumentException("SII_ANNEX_ID_REQUIRED", "externalKey")
        If Not taskId.HasValue OrElse taskId.Value <= 0 Then Throw New ArgumentException("SII_TASK_REQUIRED", "taskId")
        ValidateAnnexContext(providerReference, correlationId)
        Dim barcode = providerReference.Trim()
        Dim source = Await QueryRadicadoAsync(barcode, correlationId, cancellationToken,
            operationId, taskId.Value, externalKey.Trim()).ConfigureAwait(False)
        Dim selected = SiiEnlaseAnnexContractMapper.Resolve(source, externalKey.Trim())
        Dim resolved As New ResolvedImage With {
            .Url = selected.Url,
            .ContentType = selected.ContentType,
            .CodigoBarras = barcode,
            .Metadata = New MetadatosDocumentoSii With {
                .IdAnexo = selected.IdAnexo,
                .Formato = selected.Formato,
                .TipoImagen = selected.Tipo,
                .TipoAnexo = selected.TipoAnexo,
                .TipoSirep = selected.TipoSirep,
                .TipoDigitalizacion = selected.TipoDigitalizacion,
                .IdentificadorImagen = selected.Identificador,
                .FechaDocumento = selected.FechaDocumento,
                .Origen = selected.Origen,
                .Observaciones = selected.Observaciones,
                .RazonSocial = selected.Nombre,
                .NitCedula = selected.Identificacion,
                .Matricula = selected.Matricula,
                .Proponente = selected.Proponente}}
        _resolvedMetadata(CacheKey(externalKey, correlationId)) = resolved.Metadata
        Return Await DownloadSelectedAsync(resolved, correlationId, cancellationToken, intentId, clientItemId,
            operationId, taskId, radicado, barcode, externalKey.Trim()).ConfigureAwait(False)
    End Function
    Private Function DownloadSelectedAsync(ByVal selected As ResolvedImage, ByVal correlationId As String,
                                           ByVal cancellationToken As CancellationToken, Optional ByVal intentId As String = Nothing,
                                           Optional ByVal clientItemId As String = Nothing, Optional ByVal operationId As String = Nothing,
                                           Optional ByVal taskId As Nullable(Of Long) = Nothing, Optional ByVal radicado As String = Nothing,
                                           Optional ByVal codigoBarras As String = Nothing, Optional ByVal referenciaProveedor As String = Nothing) As Task(Of Byte())
        Dim uri As Uri = Nothing
        If Not Uri.TryCreate(selected.Url, UriKind.Absolute, uri) Then Throw New InvalidOperationException("SII_RESOURCE_URL_INVALID")
        If uri.Scheme <> Uri.UriSchemeHttp AndAlso uri.Scheme <> Uri.UriSchemeHttps Then Throw New InvalidOperationException("SII_RESOURCE_SCHEME_NOT_ALLOWED")
        If Not IsAllowedDownloadHost(uri.Host) Then
            Dim diagnosticHost = Text.RegularExpressions.Regex.Replace(uri.DnsSafeHost.ToUpperInvariant(), "[^A-Z0-9]", "_")
            If diagnosticHost.Length > 40 Then diagnosticHost = diagnosticHost.Substring(0, 40)
            Throw New InvalidOperationException("SII_RESOURCE_HOST_NOT_ALLOWED_" & diagnosticHost)
        End If
        Return ObserveAsync("DESCARGAR_ANEXO", correlationId, Function() SendAsync(uri, HttpMethod.Get, Nothing, Nothing, correlationId, New String() {selected.ContentType}, cancellationToken),
            intentId, clientItemId, operationId, taskId, radicado, codigoBarras, referenciaProveedor)
    End Function

    Private Function IsAllowedDownloadHost(ByVal host As String) As Boolean
        Dim normalizedHost = If(host, String.Empty).Trim().TrimEnd("."c)
        For Each allowed In _allowedDownloadHosts
            Dim normalizedAllowed = If(allowed, String.Empty).Trim().Trim("."c)
            If normalizedAllowed.Length > 0 AndAlso
               (String.Equals(normalizedHost, normalizedAllowed, StringComparison.OrdinalIgnoreCase) OrElse
                normalizedHost.EndsWith("." & normalizedAllowed, StringComparison.OrdinalIgnoreCase)) Then Return True
        Next
        Return False
    End Function

    Public Async Function ResolveStorageMetadataAsync(ByVal externalKey As String, ByVal correlationId As String, ByVal cancellationToken As CancellationToken,
                                                      Optional ByVal intentId As String = Nothing, Optional ByVal clientItemId As String = Nothing,
                                                      Optional ByVal operationId As String = Nothing, Optional ByVal taskId As Nullable(Of Long) = Nothing,
                                                      Optional ByVal radicado As String = Nothing, Optional ByVal referenciaProveedor As String = Nothing) As Task(Of MetadatosDocumentoSii)
        Dim cached As MetadatosDocumentoSii = Nothing
        If _resolvedMetadata.TryRemove(CacheKey(externalKey, correlationId), cached) Then Return cached
        Dim selected = Await ResolveImageAsync(externalKey, correlationId, cancellationToken, intentId, clientItemId,
            operationId, taskId, radicado, referenciaProveedor).ConfigureAwait(False)
        Return selected.Metadata
    End Function

    Private Async Function QuerySealAsync(ByVal codigoBarras As String, ByVal correlationId As String, ByVal cancellationToken As CancellationToken,
                                          Optional ByVal intentId As String = Nothing, Optional ByVal clientItemId As String = Nothing,
                                          Optional ByVal operationId As String = Nothing, Optional ByVal taskId As Nullable(Of Long) = Nothing,
                                          Optional ByVal radicado As String = Nothing, Optional ByVal businessBarcode As String = Nothing,
                                          Optional ByVal referenciaProveedor As String = Nothing) As Task(Of Byte())
        Dim token = Await ObserveAsync("SOLICITAR_TOKEN", correlationId,
            Async Function()
                Dim tokenBytes = Await PostAsync(Endpoint("solicitarToken"), New Dictionary(Of String, String) From {{"codigoempresa", _companyCode}, {"usuariows", _serviceUser}, {"clavews", _servicePassword}}, correlationId, cancellationToken).ConfigureAwait(False)
                Dim tokenJson = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(tokenBytes))
                Dim value = SiiImportContractMapper.Value(tokenJson, "token"), resultCode = SiiImportContractMapper.Value(tokenJson, "codigoerror")
                If resultCode = "9999" Then Throw New InvalidOperationException("SII_TOKEN_INVALID_CREDENTIALS")
                If value.Length = 0 OrElse value.Length > 256 OrElse SiiImportContractMapper.Value(tokenJson, "mensajeerror").Length > 0 OrElse (resultCode.Length > 0 AndAlso resultCode <> "0000") Then Throw New InvalidOperationException("SII_TOKEN_REJECTED")
                Return value
            End Function, intentId, clientItemId, operationId, taskId, radicado, businessBarcode, referenciaProveedor).ConfigureAwait(False)
        Return Await ObserveAsync("CONSULTAR_SELLO", correlationId,
            Async Function()
                Dim bytes = Await PostAsync(Endpoint("consultarInformacionSello"), New Dictionary(Of String, String) From {{"codigoempresa", _companyCode}, {"usuariows", _serviceUser}, {"token", token}, {"radicado", codigoBarras}}, correlationId, cancellationToken).ConfigureAwait(False)
                Dim source = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(bytes)), resultCode = SiiImportContractMapper.Value(source, "codigoerror")
                If resultCode = "9998" Then Throw New InvalidOperationException("SII_TOKEN_INVALID")
                If resultCode = "9999" Then Throw New InvalidOperationException("SII_QUERY_PROVIDER_ERROR")
                If resultCode.Length > 0 AndAlso resultCode <> "0000" Then Throw New InvalidOperationException("SII_QUERY_REJECTED")
                Return bytes
            End Function, intentId, clientItemId, operationId, taskId, radicado, businessBarcode, referenciaProveedor).ConfigureAwait(False)
    End Function

    Private Async Function QueryRadicadoAsync(ByVal codigoBarras As String, ByVal correlationId As String,
                                               ByVal cancellationToken As CancellationToken, ByVal operationId As String,
                                               ByVal taskId As Long, ByVal reference As String) As Task(Of JObject)
        Dim token = Await RequestTokenAsync(correlationId, cancellationToken, taskId, reference).ConfigureAwait(False)
        Return Await ObserveAsync("CONSULTAR_ANEXOS_RADICADO_ENLASE", correlationId,
            Async Function()
                Dim bytes = Await PostAsync(Endpoint("consultarRadicado"), New Dictionary(Of String, String) From {
                    {"codigoempresa", _companyCode}, {"usuariows", _serviceUser}, {"token", token}, {"radicado", codigoBarras}}, correlationId, cancellationToken).ConfigureAwait(False)
                Dim source = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(bytes))
                Dim resultCode = SiiImportContractMapper.Value(source, "codigoerror")
                If resultCode = "9998" Then Throw New InvalidOperationException("SII_TOKEN_INVALID")
                If resultCode = "9999" Then Throw New InvalidOperationException("SII_QUERY_PROVIDER_ERROR")
                If SiiImportContractMapper.Value(source, "mensajeerror").Length > 0 OrElse
                   (resultCode.Length > 0 AndAlso resultCode <> "0000") Then Throw New InvalidOperationException("SII_ANNEX_QUERY_REJECTED")
                Return source
            End Function, Nothing, Nothing, operationId, taskId, Nothing, codigoBarras, reference).ConfigureAwait(False)
    End Function

    Private Shared Sub ValidateAnnexContext(ByVal codigoBarras As String, ByVal correlationId As String)
        If String.IsNullOrWhiteSpace(codigoBarras) OrElse codigoBarras.Trim().Length > 15 Then Throw New ArgumentException("SII_BARCODE_INVALID")
        If String.IsNullOrWhiteSpace(correlationId) Then Throw New ArgumentException("SII_CORRELATION_REQUIRED")
    End Sub
    Private Function Endpoint(ByVal methodName As String) As Uri
        Return New Uri(_baseUri.AbsoluteUri.TrimEnd("/"c) & "/" & methodName, UriKind.Absolute)
    End Function

    Private Async Function ResolveImageAsync(ByVal externalKey As String, ByVal correlationId As String, ByVal cancellationToken As CancellationToken,
                                             Optional ByVal intentId As String = Nothing, Optional ByVal clientItemId As String = Nothing,
                                             Optional ByVal operationId As String = Nothing, Optional ByVal taskId As Nullable(Of Long) = Nothing,
                                             Optional ByVal radicado As String = Nothing, Optional ByVal referenciaProveedor As String = Nothing) As Task(Of ResolvedImage)
        Dim codigoBarras As String = Nothing, book As String = Nothing, registration As String = Nothing, attachmentId As String = Nothing
        If Not SiiImportContractMapper.TryParseExternalKey(externalKey, codigoBarras, book, registration, attachmentId) Then Throw New ArgumentException("ExternalKey SII inválido.")
        Dim source = SiiImportContractMapper.NormalizeSource(Encoding.UTF8.GetString(Await QuerySealAsync(codigoBarras, correlationId, cancellationToken,
            intentId, clientItemId, operationId, taskId, radicado, codigoBarras, referenciaProveedor).ConfigureAwait(False)))
        Dim resultCode = SiiImportContractMapper.Value(source, "codigoerror")
        If resultCode = "9998" Then Throw New InvalidOperationException("SII_TOKEN_INVALID")
        If resultCode = "9999" Then Throw New InvalidOperationException("SII_QUERY_PROVIDER_ERROR")
        Dim inscriptions = TryCast(SiiImportContractMapper.Token(source, "inscripciones"), JArray)
        If inscriptions IsNot Nothing Then
            For Each inscription As JObject In inscriptions
                If Value(inscription, "libro") = book AndAlso Value(inscription, "registro") = registration Then
                    Dim images = TryCast(SiiImportContractMapper.Token(inscription, "imagenes"), JArray)
                    If images Is Nothing Then Throw New InvalidOperationException("SII_INSCRIPTION_SEAL_MISSING")
                    Dim sealImages As New List(Of JObject)()
                    For Each image As JObject In images
                        If SiiImportContractMapper.IsInscriptionAttachment(image) Then sealImages.Add(image)
                    Next
                    If sealImages.Count = 0 Then Throw New InvalidOperationException("SII_INSCRIPTION_SEAL_MISSING")
                    If sealImages.Count > 1 Then Throw New InvalidOperationException("SII_INSCRIPTION_SEAL_AMBIGUOUS")
                    Dim sealImage = sealImages(0)
                    If Not String.Equals(Value(sealImage, "idanexo"), attachmentId, StringComparison.Ordinal) Then Throw New InvalidOperationException("SII_ITEM_NOT_FOUND")
                    Dim format = Value(sealImage, "formato").ToLowerInvariant()
                    Return New ResolvedImage With {.Url = Value(sealImage, "url"), .ContentType = SiiImportContractMapper.ContentTypeForFormat(format), .CodigoBarras = codigoBarras,
                        .Metadata = New MetadatosDocumentoSii With {.Libro = book, .Registro = registration, .Fecha = Value(inscription, "fecha"),
                        .Duplicado = Value(inscription, "dupli"), .Hora = Value(inscription, "hora"), .UsuarioSii = Value(inscription, "usuariosii"),
                        .Acto = Value(inscription, "acto"), .NombreActo = Value(inscription, "nacto"), .Matricula = Value(inscription, "matricula"),
                        .Proponente = Value(inscription, "proponente"), .RazonSocial = If(Value(sealImage, "nombre").Length > 0, Value(sealImage, "nombre"), Value(inscription, "nombre")),
                        .NitCedula = If(Value(sealImage, "identificacion").Length > 0, Value(sealImage, "identificacion"), Value(inscription, "identificacion")), .IdAnexo = attachmentId,
                        .TipoImagen = Value(sealImage, "tipo"), .TipoAnexo = Value(sealImage, "tipoanexo"), .TipoSirep = Value(sealImage, "tiposirep"),
                        .TipoDigitalizacion = Value(sealImage, "tipodigitalizacion"), .IdentificadorImagen = Value(sealImage, "identificador"), .Formato = format,
                        .FechaDocumento = Value(sealImage, "fechadocumento"), .Origen = Value(sealImage, "origen"), .Observaciones = Value(sealImage, "observaciones")}}
                End If
            Next
        End If
        Throw New InvalidOperationException("SII_ITEM_NOT_FOUND")
    End Function

    Private Function PostAsync(ByVal uri As Uri, ByVal values As IDictionary(Of String, String), ByVal correlationId As String, ByVal cancellationToken As CancellationToken, Optional ByVal callTimeout As Nullable(Of TimeSpan) = Nothing) As Task(Of Byte())
        Return SendAsync(uri, HttpMethod.Post, Encoding.UTF8.GetBytes(JsonConvert.SerializeObject(values)), "application/json", correlationId, New String() {"application/json", "text/json"}, cancellationToken, callTimeout)
    End Function
    Private Function SendAsync(ByVal uri As Uri, ByVal method As HttpMethod, ByVal body As Byte(), ByVal contentType As String, ByVal correlationId As String, ByVal mediaTypes As IEnumerable(Of String), ByVal cancellationToken As CancellationToken, Optional ByVal callTimeout As Nullable(Of TimeSpan) = Nothing) As Task(Of Byte())
        Dim headers As New Dictionary(Of String, String) From {{"X-Correlation-Id", correlationId}}
        Return _transport.SendAsync(New ExternalImportHttpRequest(uri, method, body, contentType, headers, If(callTimeout, _timeout), _maximumResponseBytes, mediaTypes, correlationId), cancellationToken)
    End Function
    Private Async Function ObserveAsync(Of T)(ByVal operation As String, ByVal correlationId As String, ByVal action As Func(Of Task(Of T)),
                                              Optional ByVal intentId As String = Nothing, Optional ByVal clientItemId As String = Nothing,
                                              Optional ByVal operationId As String = Nothing, Optional ByVal taskId As Nullable(Of Long) = Nothing,
                                              Optional ByVal radicado As String = Nothing, Optional ByVal codigoBarras As String = Nothing,
                                              Optional ByVal referenciaProveedor As String = Nothing,
                                              Optional ByVal successDependencyCode As String = Nothing) As Task(Of T)
        Dim started = DateTime.UtcNow, watch = Stopwatch.StartNew(), failure As Exception = Nothing
        Dim outcome As T = Nothing
        Try
            outcome = Await action().ConfigureAwait(False)
            Return outcome
        Catch ex As Exception
            failure = ex
            Throw
        Finally
            watch.Stop()
            Try
                _attempts.Registrar(ExternalServiceAttemptNormalizer.Create("INTEGRACIONSII", operation, correlationId, started, DateTime.UtcNow,
                    watch.ElapsedMilliseconds, failure, intentId, clientItemId, operationId, taskId, radicado, codigoBarras, referenciaProveedor,
                    If(failure Is Nothing AndAlso successDependencyCode IsNot Nothing, successDependencyCode, DependencyCode(outcome, failure)), FunctionalResult(outcome)))
            Catch recorderFailure As Exception
                ' La telemetria nunca cambia ni duplica el resultado funcional de SII.
                Try
                    Dim databaseFailure = TryCast(recorderFailure, MySql.Data.MySqlClient.MySqlException)
                    _fallback.Write(operation, correlationId, If(databaseFailure Is Nothing, "RECORDER_FAILURE", "DATABASE_FAILURE"), If(databaseFailure Is Nothing, 0, databaseFailure.Number))
                Catch
                    ' Incluso un sink inyectado puede fallar sin alterar el resultado.
                End Try
            End Try
        End Try
    End Function
    Private Shared Function DependencyCode(Of T)(ByVal outcome As T, ByVal failure As Exception) As String
        Dim providerFailure = TryCast(failure, SiiQueryProviderException)
        If providerFailure IsNot Nothing Then Return providerFailure.DependencyCode
        Dim bytes = TryCast(CType(outcome, Object), Byte())
        If bytes Is Nothing Then Return Nothing
        Try
            Return SiiQueryResultClassifier.Classify(bytes).DependencyCode
        Catch
            Return Nothing
        End Try
    End Function
    Private Shared Function FunctionalResult(Of T)(ByVal outcome As T) As String
        Dim bytes = TryCast(CType(outcome, Object), Byte())
        If bytes Is Nothing Then Return Nothing
        Try
            Return SiiQueryResultClassifier.Classify(bytes).ResultCode
        Catch
            Return Nothing
        End Try
    End Function

    Private Shared Function CacheKey(ByVal externalKey As String, ByVal correlationId As String) As String
        Return If(correlationId, String.Empty) & "|" & If(externalKey, String.Empty)
    End Function
    Private Shared Function Value(ByVal source As JObject, ByVal name As String) As String
        Return SiiImportContractMapper.Value(source, name)
    End Function
    Private NotInheritable Class ResolvedImage
        Public Property Url As String
        Public Property ContentType As String
        Public Property CodigoBarras As String
        Public Property Metadata As MetadatosDocumentoSii
    End Class
End Class
