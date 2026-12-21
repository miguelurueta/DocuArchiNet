Imports System
Imports System.Collections.Generic

Public NotInheritable Class ImportServiceOrchestrator
    Private ReadOnly _validator As ValidadorContextoImportacion
    Private ReadOnly _repository As IImportIntentRepository
    Private ReadOnly _machine As ImportIntentStateMachine
    Private ReadOnly _steps As IList(Of IImportExecutionStep)
    Private ReadOnly _expedientCoordinator As ImportExpedientCoordinator
    Private ReadOnly _relatedDocumentCoordinator As ImportRelatedDocumentCoordinator
    Private ReadOnly _guard As IImportIntentConcurrencyGuard

    Public Sub New(ByVal validator As ValidadorContextoImportacion, ByVal repository As IImportIntentRepository,
                   ByVal machine As ImportIntentStateMachine, ByVal steps As IList(Of IImportExecutionStep))
        Me.New(validator, repository, machine, steps, Nothing, Nothing)
    End Sub

    Public Sub New(ByVal validator As ValidadorContextoImportacion, ByVal repository As IImportIntentRepository,
                   ByVal machine As ImportIntentStateMachine, ByVal steps As IList(Of IImportExecutionStep),
                   ByVal expedientCoordinator As ImportExpedientCoordinator,
                   ByVal relatedDocumentCoordinator As ImportRelatedDocumentCoordinator)
        Me.New(validator, repository, machine, steps, expedientCoordinator, relatedDocumentCoordinator, Nothing)
    End Sub

    Public Sub New(ByVal validator As ValidadorContextoImportacion, ByVal repository As IImportIntentRepository,
                   ByVal machine As ImportIntentStateMachine, ByVal steps As IList(Of IImportExecutionStep),
                   ByVal expedientCoordinator As ImportExpedientCoordinator,
                   ByVal relatedDocumentCoordinator As ImportRelatedDocumentCoordinator,
                   ByVal guard As IImportIntentConcurrencyGuard)
        If validator Is Nothing OrElse repository Is Nothing OrElse machine Is Nothing OrElse steps Is Nothing Then Throw New ArgumentNullException("dependency")
        _validator = validator : _repository = repository : _machine = machine : _steps = steps
        _expedientCoordinator = expedientCoordinator
        _relatedDocumentCoordinator = relatedDocumentCoordinator
        _guard = guard
    End Sub

    Public Function Execute(ByVal contexto As ContextoImportacionServicio, ByVal request As ExecuteImportIntentRequestDto) As ExecuteImportIntentResponseDto
        Dim response = New ExecuteImportIntentResponseDto With {.OperationId = If(request Is Nothing, Nothing, request.OperationId), .CorrelationId = If(request Is Nothing, Nothing, request.CorrelationId)}
        Dim validacion = _validator.Validar(contexto)
        If request Is Nothing OrElse Not validacion.Valido Then Return ErrorExecute(response, If(request Is Nothing, "INVALID_REQUEST", validacion.Codigo), "No fue posible iniciar la ejecución.")
        Dim executionLease As IDisposable = Nothing
        If _guard IsNot Nothing Then
            Dim reservation = _guard.Adquirir(contexto, "execute|" & If(request.IntentId, String.Empty).Trim())
            If reservation Is Nothing OrElse Not reservation.Adquirido OrElse reservation.Lease Is Nothing Then
                Return ErrorExecute(response, "INTENT_IN_PROGRESS", "La intención está siendo procesada.")
            End If
            executionLease = reservation.Lease
        End If
        Using leaseToDispose As IDisposable = executionLease
        Dim intent = _repository.Obtener(contexto, request.IntentId)
        If intent Is Nothing Then Return ErrorExecute(response, "INTENT_NOT_FOUND", "La intención no está disponible.")
        Dim persistedContextValidation = _validator.Validar(contexto, intent.ContextoOriginal)
        If Not persistedContextValidation.Valido Then Return ErrorExecute(response, persistedContextValidation.Codigo, persistedContextValidation.MensajeVisible)
        If Not String.Equals(If(intent.ContextoOriginal.Capability, String.Empty).Trim(), If(request.Capability, String.Empty).Trim(), StringComparison.OrdinalIgnoreCase) Then Return ErrorExecute(response, "PERSISTED_CONTEXT_MISMATCH", "La intención no corresponde a la capacidad autorizada.")
        If Not String.Equals(intent.VersionToken, request.VersionToken, StringComparison.Ordinal) Then Return ErrorExecute(response, "VERSION_CONFLICT", "La intención cambió; consulte su estado.")
        response.IntentId = intent.Id
        response.Status = intent.Fase.ToString()
        response.VersionToken = intent.VersionToken
        If AllItemsCompleted(intent) Then
            response.IntentId = intent.Id
            response.Accepted = True
            response.Status = FaseImportacionServicio.Completada.ToString()
            response.VersionToken = intent.VersionToken
            For Each completedItem In intent.Resultados
                response.Items.Add(MapItem(completedItem))
            Next
            Return response
        End If
        Dim expedientPlan As PlanExpedienteImportacion = Nothing
        If _expedientCoordinator IsNot Nothing Then
            expedientPlan = _expedientCoordinator.Resolver(contexto, intent)
            If expedientPlan Is Nothing OrElse expedientPlan.Estado <> EstadoEfectoExpedienteImportacion.Confirmado Then
                Dim code = If(expedientPlan Is Nothing OrElse String.IsNullOrWhiteSpace(expedientPlan.Codigo), "EXPEDIENT_DESTINATION_UNRESOLVED", expedientPlan.Codigo)
                Return ErrorExecute(response, code, If(expedientPlan Is Nothing OrElse String.IsNullOrWhiteSpace(expedientPlan.MensajeVisible), "No fue posible resolver el expediente de todos los documentos.", expedientPlan.MensajeVisible), expedientPlan IsNot Nothing AndAlso expedientPlan.Reintentable)
            End If
            If Not _repository.PersistirPlanExpedientes(contexto, intent, expedientPlan) Then
                Return ErrorExecute(response, "EXPEDIENT_PLAN_NOT_PERSISTED", "No fue posible conservar el plan de expedientes.")
            End If
        End If
        intent.DetencionSolicitada = request.StopRequested
        response.IntentId = intent.Id
        For Each item In intent.Resultados
            item.CorrelationId = request.CorrelationId
            If intent.DetencionSolicitada Then
                Dim fasePendiente = item.Fase : ImportItemResultFactory.Detenido(item) : item.Fase = fasePendiente
                Avanzar(contexto, intent, item, FaseImportacionServicio.Detenida, request.CorrelationId)
                response.Items.Add(MapItem(item)) : Continue For
            End If
            If item.Fase = FaseImportacionServicio.Creada AndAlso Not Avanzar(contexto, intent, item, FaseImportacionServicio.Validada, request.CorrelationId) Then Return ErrorExecute(response, "VERSION_CONFLICT", "La intención cambió; consulte su estado.")
            If EsReintentoSeguro(item) Then
                item.CodigoError = Nothing : item.MensajeVisible = Nothing : item.Reintentable = False
                If Not Avanzar(contexto, intent, item, FaseImportacionServicio.Validada, request.CorrelationId) Then Return ErrorExecute(response, "VERSION_CONFLICT", "La intención cambió; consulte su estado.")
            ElseIf item.Fase <> FaseImportacionServicio.Validada AndAlso item.Fase <> FaseImportacionServicio.Creada Then
                Return ErrorExecute(response, "IMPORT_RETRY_NOT_ALLOWED", "La intención no admite reintento.")
            End If
            For Each stepItem In _steps
                If intent.DetencionSolicitada Then Exit For
                Dim result = stepItem.Ejecutar(contexto, intent, item)
                If result Is Nothing OrElse Not result.Exitoso Then
                    Dim faseConfirmada = item.Fase
                    Dim fallo = If(result, New ResultadoFaseImportacion With {.Codigo = "EXECUTION_UNAVAILABLE", .MensajeVisible = "No fue posible continuar."})
                    If fallo.IdDocumento.HasValue Then item.IdDocumento = fallo.IdDocumento
                    ImportItemResultFactory.DesdeFallo(item, fallo, Not fallo.PersistenciaConocida)
                    Dim faseFallo = item.Fase : item.Fase = faseConfirmada
                    Avanzar(contexto, intent, item, faseFallo, request.CorrelationId) : Exit For
                End If
                item.IdDocumento = If(result.IdDocumento.HasValue, result.IdDocumento, item.IdDocumento)
                item.PersistenciaConocida = result.PersistenciaConocida
                If Not Avanzar(contexto, intent, item, stepItem.FaseConfirmada, request.CorrelationId) Then Return ErrorExecute(response, "VERSION_CONFLICT", "La intención cambió; consulte su estado.")
            Next
            If intent.DetencionSolicitada Then ImportItemResultFactory.Detenido(item)
            response.Items.Add(MapItem(item))
        Next
        'Una detención solicitada es un checkpoint recuperable, no un fallo documental.
        'Los relacionados sólo pueden procesarse después de que todos los items estén almacenados.
        If intent.DetencionSolicitada Then
            response.Items.Clear()
            For Each item In intent.Resultados : response.Items.Add(MapItem(item)) : Next
            response.Accepted = True
            response.Status = AggregateStatus(intent).ToString()
            response.VersionToken = intent.VersionToken
            Return response
        End If
        If _relatedDocumentCoordinator IsNot Nothing AndAlso expedientPlan IsNot Nothing Then
            If Not AllItemsStored(intent) Then
                Return ErrorExecute(response, "RELATED_DOCUMENTS_WAITING_FOR_STORAGE", "No fue posible procesar los documentos relacionados.")
            End If
            MergeDownloadedSiiMetadata(intent, expedientPlan)
            Dim cabinet = If(expedientPlan.Inscripciones.Count = 0, String.Empty, expedientPlan.Inscripciones(0).NombreGabinete)
            Dim radicado = If(intent.ContextoOriginal Is Nothing, String.Empty, intent.ContextoOriginal.Radicado)
            Dim documentPlan = _relatedDocumentCoordinator.Procesar(contexto, intent, expedientPlan, cabinet, radicado)
            If documentPlan Is Nothing OrElse documentPlan.Estado <> EstadoEfectoExpedienteImportacion.Confirmado Then
                Dim code = If(documentPlan Is Nothing OrElse String.IsNullOrWhiteSpace(documentPlan.Codigo), "RELATED_DOCUMENTS_NOT_CONFIRMED", documentPlan.Codigo)
                Return ErrorExecute(response, code, "No fue posible confirmar todos los documentos relacionados.")
            End If
            For Each item In intent.Resultados
                'El plan físico confirmado es la autoridad para cerrar los efectos agregados
                'del item. Deben persistirse antes de Reconciliada/Completada.
                item.EstadoRelacion = If(expedientPlan.Modo = ModoExpedienteImportacion.SinExpediente, EstadoEfectoExpedienteImportacion.NoAplica, EstadoEfectoExpedienteImportacion.Confirmado)
                item.EstadoIndice = EstadoEfectoExpedienteImportacion.Confirmado
                item.EstadoCache = If(expedientPlan.Modo = ModoExpedienteImportacion.SinExpediente, EstadoEfectoExpedienteImportacion.NoAplica, EstadoEfectoExpedienteImportacion.Confirmado)
                If item.Fase <> FaseImportacionServicio.Reconciliada AndAlso item.Fase <> FaseImportacionServicio.Completada AndAlso
                   Not Avanzar(contexto, intent, item, FaseImportacionServicio.Reconciliada, request.CorrelationId) Then
                    Return ErrorExecute(response, "VERSION_CONFLICT", "La intención cambió; consulte su estado.")
                End If
                If item.Fase <> FaseImportacionServicio.Completada AndAlso
                   Not Avanzar(contexto, intent, item, FaseImportacionServicio.Completada, request.CorrelationId) Then
                    Return ErrorExecute(response, "VERSION_CONFLICT", "La intención cambió; consulte su estado.")
                End If
            Next
        End If
        response.Items.Clear()
        For Each item In intent.Resultados : response.Items.Add(MapItem(item)) : Next
        response.Accepted = True : response.Status = AggregateStatus(intent).ToString() : response.VersionToken = intent.VersionToken
        Return response
        End Using
    End Function

    Private Shared Function AllItemsCompleted(ByVal intent As IntencionImportacionServicio) As Boolean
        If intent Is Nothing OrElse intent.Resultados Is Nothing OrElse intent.Resultados.Count = 0 Then Return False
        For Each item In intent.Resultados
            If item Is Nothing OrElse item.Fase <> FaseImportacionServicio.Completada Then Return False
        Next
        Return True
    End Function
    Private Shared Function AllItemsStored(ByVal intent As IntencionImportacionServicio) As Boolean
        If intent Is Nothing OrElse intent.Resultados Is Nothing OrElse intent.Resultados.Count = 0 Then Return False
        For Each item In intent.Resultados
            If item Is Nothing OrElse Not item.IdDocumento.HasValue OrElse item.IdDocumento.Value <= 0 Then Return False
        Next
        Return True
    End Function

    Private Shared Sub MergeDownloadedSiiMetadata(ByVal intent As IntencionImportacionServicio,
                                                   ByVal plan As PlanExpedienteImportacion)
        If intent Is Nothing OrElse intent.Resultados Is Nothing OrElse plan Is Nothing OrElse
           plan.Inscripciones Is Nothing Then Return
        For Each item In intent.Resultados
            If item Is Nothing OrElse item.MetadatosSii Is Nothing OrElse
               String.IsNullOrWhiteSpace(item.ClaveInscripcion) Then Continue For
            Dim inscription As InscripcionImportacion = Nothing
            For Each candidate In plan.Inscripciones
                If candidate IsNot Nothing AndAlso String.Equals(candidate.ClaveInscripcion, item.ClaveInscripcion, StringComparison.Ordinal) Then
                    inscription = candidate : Exit For
                End If
            Next
            If inscription Is Nothing Then Continue For
            Dim metadata = item.MetadatosSii
            If String.IsNullOrWhiteSpace(inscription.Matricula) Then
                inscription.Matricula = If(String.Equals(inscription.NombreGabinete, "RUP", StringComparison.OrdinalIgnoreCase),
                                            metadata.Proponente, metadata.Matricula)
            End If
            If String.IsNullOrWhiteSpace(inscription.IdentificacionSujeto) Then inscription.IdentificacionSujeto = metadata.NitCedula
            If String.IsNullOrWhiteSpace(inscription.RazonSocial) Then inscription.RazonSocial = metadata.RazonSocial
        Next
    End Sub

    Private Shared Function EsReintentoSeguro(ByVal item As ResultadoElementoImportacion) As Boolean
        If item Is Nothing OrElse Not item.PersistenciaConocida OrElse item.IdDocumento.HasValue Then Return False
        If item.Fase = FaseImportacionServicio.RecursoObtenido OrElse
           item.Fase = FaseImportacionServicio.ExpedientePreparado OrElse
           item.Fase = FaseImportacionServicio.IndicesActualizados Then Return True
        If Not item.Reintentable Then Return False
        Return item.Fase = FaseImportacionServicio.FallidaAntesDePersistir OrElse
               item.Fase = FaseImportacionServicio.Parcial OrElse item.Fase = FaseImportacionServicio.Detenida
    End Function

    Public Function [Get](ByVal contexto As ContextoImportacionServicio, ByVal request As GetImportIntentRequestDto) As GetImportIntentResponseDto
        Dim response = New GetImportIntentResponseDto With {.OperationId = If(request Is Nothing, Nothing, request.OperationId), .CorrelationId = If(request Is Nothing, Nothing, request.CorrelationId)}
        Dim validacion = _validator.Validar(contexto)
        If request Is Nothing OrElse Not validacion.Valido Then Return ErrorGet(response, If(request Is Nothing, "INVALID_REQUEST", validacion.Codigo))
        Dim intent = _repository.Obtener(contexto, request.IntentId)
        If intent Is Nothing Then Return ErrorGet(response, "INTENT_NOT_FOUND")
        If Not _validator.Validar(contexto, intent.ContextoOriginal).Valido Then Return ErrorGet(response, "PERSISTED_CONTEXT_MISMATCH")
        response.IntentId = intent.Id : response.Status = intent.Fase.ToString() : response.VersionToken = intent.VersionToken
        For Each item In intent.Resultados : response.Items.Add(MapItem(item)) : Next
        Return response
    End Function

    Private Function Avanzar(ByVal contexto As ContextoImportacionServicio, ByVal intent As IntencionImportacionServicio, ByVal item As ResultadoElementoImportacion, ByVal destino As FaseImportacionServicio, ByVal correlationId As String) As Boolean
        Dim nuevaVersion = Guid.NewGuid().ToString("N")
        Dim decision = _machine.Intentar(intent.Id, item, destino, intent.VersionToken, nuevaVersion, correlationId)
        If Not decision.Aceptada OrElse Not _repository.ActualizarTransicion(contexto, decision.Transicion, item) Then Return False
        item.Fase = destino : intent.Fase = destino : intent.VersionToken = nuevaVersion : Return True
    End Function

    Private Shared Function AggregateStatus(ByVal intent As IntencionImportacionServicio) As FaseImportacionServicio
        Dim completas = 0 : Dim detenidas = 0
        For Each item In intent.Resultados
            If item.Fase = FaseImportacionServicio.Completada Then completas += 1
            If item.Fase = FaseImportacionServicio.Detenida Then detenidas += 1
            If item.Fase = FaseImportacionServicio.ResultadoIncierto Then Return FaseImportacionServicio.ResultadoIncierto
        Next
        If completas = intent.Resultados.Count Then Return FaseImportacionServicio.Completada
        If detenidas = intent.Resultados.Count Then Return FaseImportacionServicio.Detenida
        Return FaseImportacionServicio.Parcial
    End Function

    Private Shared Function MapItem(ByVal item As ResultadoElementoImportacion) As ImportItemResultDto
        Dim confirmed = item.Fase = FaseImportacionServicio.Reconciliada OrElse item.Fase = FaseImportacionServicio.Completada
        Return New ImportItemResultDto With {.ClientItemId = item.ClientItemId, .ExternalKey = If(item.IdentidadExterna Is Nothing, Nothing, item.IdentidadExterna.ExternalKey), .Status = item.Fase.ToString(), .DocumentId = If(confirmed, item.IdDocumento, Nothing), .TaskId = item.IdTareaDestino, .DocumentName = item.NombreTipoDocumental, .ContentType = item.TipoContenido, .ErrorCode = item.CodigoError, .Message = item.MensajeVisible, .PersistenceKnown = item.PersistenciaConocida, .Retryable = item.Reintentable, .CorrelationId = item.CorrelationId, .EvidenceStatus = If(confirmed, "Confirmed", "PendingVerification"), .RecoveryAllowed = False, .EnlaseProjection = If(confirmed, MapEnlaseProjection(item), Nothing), .WorkflowProjection = If(confirmed, MapWorkflowProjection(item), Nothing)}
    End Function
    Private Shared Function MapWorkflowProjection(ByVal item As ResultadoElementoImportacion) As ImportWorkflowDocumentProjectionDto
        Dim value = item.ProyeccionDocumentoWorkflow
        If value Is Nothing OrElse Not item.IdDocumento.HasValue OrElse value.IdDocumento <> item.IdDocumento.Value OrElse
           value.IdTarea <> item.IdTareaDestino Then Return Nothing
        Return New ImportWorkflowDocumentProjectionDto With {
            .CabinetName = value.NombreGabinete, .DocumentId = value.IdDocumento,
            .Radicado = value.Radicado, .StorageType = value.TipoFisico,
            .DocumentTypeName = value.Tipologia, .TaskId = value.IdTarea,
            .SignatureStatus = value.EstadoFirma, .IconClass = value.ClaseIcono}
    End Function
    Private Shared Function MapEnlaseProjection(ByVal item As ResultadoElementoImportacion) As ImportEnlaseDocumentProjectionDto
        Dim value = item.ProyeccionDocumentoEnlase
        If value Is Nothing OrElse Not item.IdDocumento.HasValue OrElse value.IdDocumento <> item.IdDocumento.Value OrElse
           value.IdTarea <> item.IdTareaDestino Then Return Nothing
        Return New ImportEnlaseDocumentProjectionDto With {
            .CabinetName = value.NombreGabinete, .DocumentId = value.IdDocumento,
            .Radicado = value.Radicado, .StorageType = value.TipoFisico,
            .DocumentName = value.NombreDocumento, .TaskId = value.IdTarea,
            .SignatureStatus = value.EstadoFirma, .IconClass = value.ClaseIcono}
    End Function
    Private Shared Function ErrorExecute(ByVal r As ExecuteImportIntentResponseDto, ByVal code As String, ByVal message As String, Optional ByVal retryable As Boolean = False) As ExecuteImportIntentResponseDto
        r.Accepted = False
        r.Error = ImportExecutionErrorCatalog.Crear(code, message, r.CorrelationId, retryable)
        Return r
    End Function
    Private Shared Function ErrorGet(ByVal r As GetImportIntentResponseDto, ByVal code As String) As GetImportIntentResponseDto
        r.Error = New ErrorImportacionServicioDto With {.Codigo = code, .MensajeVisible = "No fue posible consultar la intención."} : Return r
    End Function
End Class
