Imports System
Imports System.Collections.Generic

' Contrato v1 compartido, independiente de infraestructura web y persistencia.
<Serializable()> Public Class ErrorImportacionServicioDto
    Public Property Codigo As String
    Public Property MensajeVisible As String
    Public Property Significado As String
    Public Property ReferenciaTrazabilidad As String
    Public Property EsReintentable As Boolean
End Class

<Serializable()> Public MustInherit Class SolicitudImportacionServicioDto
    Public Sub New()
        SchemaVersion = "1.0"
    End Sub
    Public Property SchemaVersion As String
    Public Property OperationId As String
    Public Property CorrelationId As String
    Public Property TaskId As Long
    Public Property ProviderId As String
    ' Vacio conserva la capacidad historica de constancias.
    Public Property Capability As String
End Class

<Serializable()> Public MustInherit Class RespuestaImportacionServicioDto
    Public Sub New()
        SchemaVersion = "1.0"
    End Sub
    Public Property SchemaVersion As String
    Public Property OperationId As String
    Public Property CorrelationId As String
    Public Property [Error] As ErrorImportacionServicioDto
End Class

<Serializable()> Public Class ResolveCapabilitiesRequestDto
    Inherits SolicitudImportacionServicioDto
End Class

<Serializable()> Public Class ProviderCapabilityDto
    Public Property Codigo As String
    Public Property Habilitada As Boolean
    Public Property TimeoutSeconds As Nullable(Of Integer)
End Class

<Serializable()> Public Class ResolveCapabilitiesResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Sub New()
        Capabilities = New List(Of ProviderCapabilityDto)()
        DocumentTypes = New List(Of ImportDocumentTypeDto)()
    End Sub
    Public Property ProviderId As String
    Public Property ContextAllowed As Boolean
    Public Property Capabilities As IList(Of ProviderCapabilityDto)
    Public Property DocumentTypes As IList(Of ImportDocumentTypeDto)
    Public Property DocumentTypeRequired As Boolean
End Class

<Serializable()> Public Class ImportDocumentTypeDto
    Public Sub New()
        SchemaVersion = "1.1"
    End Sub
    Public Property SchemaVersion As String
    Public Property DocumentTypeId As Integer
    Public Property Name As String
    Public Property Required As Boolean
    Public Property IsDefault As Boolean
    Public Property SortOrder As Integer
End Class

<Serializable()> Public Class ImportItemMetadataDto
    Public Sub New()
        SchemaVersion = "1.1"
    End Sub
    Public Property SchemaVersion As String
    Public Property Code As String
    Public Property Label As String
    Public Property Value As String
End Class

<Serializable()> Public Class QueryItemsRequestDto
    Inherits SolicitudImportacionServicioDto
    Public Property CodigoBarras As String
    Public Property ContinuationToken As String
    Public Property PageSize As Nullable(Of Integer)
End Class

<Serializable()> Public Class ExternalItemDto
    Public Sub New()
        Metadata = New List(Of ImportItemMetadataDto)()
        AllowedActions = New List(Of String)()
    End Sub
    Public Property ExternalKey As String
    Public Property DisplayName As String
    Public Property ContentType As String
    Public Property Length As Nullable(Of Long)
    Public Property PreviewAvailable As Boolean
    Public Property PresentationSchemaVersion As String
    Public Property Metadata As IList(Of ImportItemMetadataDto)
    Public Property ImportStatus As String
    Public Property AllowedActions As IList(Of String)
End Class

<Serializable()> Public Class QueryItemsResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Sub New()
        Items = New List(Of ExternalItemDto)()
    End Sub
    Public Property Items As IList(Of ExternalItemDto)
    Public Property ContinuationToken As String
    Public Property MensajeVisible As String
    Public Property ProviderResultCode As String
    Public Property InscriptionCount As Integer
    Public Property ImageCount As Integer
    Public Property Radicado As String
End Class

<Serializable()> Public Class GetPreviewRequestDto
    Inherits SolicitudImportacionServicioDto
    Public Property ExternalKey As String
    ' Contexto autoritativo asignado exclusivamente por el servidor.
    Public Property CodigoBarras As String
End Class

<Serializable()> Public Class GetPreviewResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Property ExternalKey As String
    Public Property DescriptorId As String
    Public Property ContentType As String
    Public Property Length As Nullable(Of Long)
    Public Property Disposition As String
    Public Property ExpiresAtUtc As Nullable(Of DateTime)
End Class

<Serializable()> Public Class ImportItemSelectionDto
    Public Property ExternalKey As String
    Public Property ClientItemId As String
    Public Property TargetTaskId As Long
    ' ID canónico de tipo_doc_series seleccionado por el frontend.
    Public Property DocumentTypeId As Nullable(Of Integer)
    Public Property DocumentTypeName As String
    Public Property FileName As String
    Public Property ContentType As String
    ' Confirmación explícita del usuario para volver a importar la misma identidad externa.
    ' Una segunda ExternalKey del mismo tipo documental no requiere esta marca.
    Public Property ReimportRequested As Boolean
End Class

<Serializable()> Public Class PreflightImportRequestDto
    Inherits SolicitudImportacionServicioDto
    Public Sub New()
        Items = New List(Of ImportItemSelectionDto)()
    End Sub
    Public Property Items As IList(Of ImportItemSelectionDto)
End Class

<Serializable()> Public Class ImportRequirementDto
    Public Property Codigo As String
    Public Property Satisfecho As Boolean
    Public Property MensajeVisible As String
End Class

<Serializable()> Public Class DocumentCommandDto
    Public Property ClientItemId As String
    Public Property ExternalKey As String
    ' Conserva el ID canónico TRD; el ID legacy de checklist nunca cruza el contrato público.
    Public Property DocumentTypeId As Nullable(Of Integer)
    Public Property DocumentTypeName As String
    Public Property FileName As String
    Public Property ContentType As String
End Class

<Serializable()> Public Class ImportPlannedEffectDto
    Public Property Code As String
    Public Property Status As String
End Class

<Serializable()> Public Class ImportEffectPlanDto
    Public Sub New()
        Effects = New List(Of ImportPlannedEffectDto)()
        Requirements = New List(Of ImportRequirementDto)()
    End Sub
    Public Property ClientItemId As String
    Public Property TargetTaskId As Long
    Public Property DocumentTypeId As Nullable(Of Integer)
    Public Property DocumentTypeName As String
    Public Property DestinationMode As String
    Public Property ExpedientRequired As Boolean
    Public Property Effects As IList(Of ImportPlannedEffectDto)
    Public Property Requirements As IList(Of ImportRequirementDto)
End Class

<Serializable()> Public Class ImportItemResultDto
    Public Property ClientItemId As String
    Public Property ExternalKey As String
    Public Property Status As String
    Public Property DocumentId As Nullable(Of Long)
    Public Property ErrorCode As String
    Public Property Message As String
    Public Property PersistenceKnown As Boolean
    Public Property Retryable As Boolean
    Public Property CorrelationId As String
    Public Property ReachedPhase As String
    Public Property TaskId As Long
    Public Property DocumentName As String
    Public Property ContentType As String
    Public Property EvidenceStatus As String
    Public Property RecoveryAllowed As Boolean
    Public Property EnlaseProjection As ImportEnlaseDocumentProjectionDto
    Public Property WorkflowProjection As ImportWorkflowDocumentProjectionDto
End Class

<Serializable()> Public Class ImportEnlaseDocumentProjectionDto
    Public Property CabinetName As String
    Public Property DocumentId As Long
    Public Property Radicado As String
    Public Property StorageType As String
    Public Property DocumentName As String
    Public Property TaskId As Long
    Public Property SignatureStatus As Integer
    Public Property IconClass As String
End Class

<Serializable()> Public Class ImportWorkflowDocumentProjectionDto
    Public Property CabinetName As String
    Public Property DocumentId As Long
    Public Property Radicado As String
    Public Property StorageType As String
    Public Property DocumentTypeName As String
    Public Property TaskId As Long
    Public Property SignatureStatus As Integer
    Public Property IconClass As String
End Class

<Serializable()> Public Class PreflightImportResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Sub New()
        Requirements = New List(Of ImportRequirementDto)()
        Commands = New List(Of DocumentCommandDto)()
        EffectPlans = New List(Of ImportEffectPlanDto)()
    End Sub
    Public Property IsValid As Boolean
    Public Property Requirements As IList(Of ImportRequirementDto)
    Public Property Commands As IList(Of DocumentCommandDto)
    Public Property ContextFingerprint As String
    Public Property Executable As Boolean
    Public Property EffectPlans As IList(Of ImportEffectPlanDto)
End Class

<Serializable()> Public Class CreateImportIntentRequestDto
    Inherits SolicitudImportacionServicioDto
    Public Sub New()
        Items = New List(Of ImportItemSelectionDto)()
        Requirements = New List(Of ImportRequirementDto)()
    End Sub
    Public Property IdempotencyKey As String
    Public Property Items As IList(Of ImportItemSelectionDto)
    Public Property Requirements As IList(Of ImportRequirementDto)
    Public Property ContextFingerprint As String
    Public Property Radicado As String
    ' Referencia opaca reconstruida por el endpoint desde fuentes servidor; el valor recibido del navegador se reemplaza.
    Public Property ProviderReference As String
End Class

<Serializable()> Public Class CreateImportIntentResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Property IntentId As String
    Public Property Status As String
    Public Property VersionToken As String
    Public Property Reused As Boolean
End Class

<Serializable()> Public Class ExecuteImportIntentRequestDto
    Inherits SolicitudImportacionServicioDto
    Public Property IntentId As String
    Public Property VersionToken As String
    Public Property StopRequested As Boolean
End Class

<Serializable()> Public Class ExecuteImportIntentResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Sub New()
        Items = New List(Of ImportItemResultDto)()
        ExpedientEffects = New List(Of ImportItemExpedientEffectsDto)()
    End Sub
    Public Property IntentId As String
    Public Property Accepted As Boolean
    Public Property Status As String
    Public Property VersionToken As String
    Public Property Items As IList(Of ImportItemResultDto)
    Public Property ExpedientEffects As IList(Of ImportItemExpedientEffectsDto)
End Class

<Serializable()> Public Class GetImportIntentRequestDto
    Inherits SolicitudImportacionServicioDto
    Public Property IntentId As String
End Class

<Serializable()> Public Class GetImportIntentResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Sub New()
        Items = New List(Of ImportItemResultDto)()
        ExpedientEffects = New List(Of ImportItemExpedientEffectsDto)()
    End Sub
    Public Property IntentId As String
    Public Property Status As String
    Public Property VersionToken As String
    Public Property Items As IList(Of ImportItemResultDto)
    Public Property ExpedientEffects As IList(Of ImportItemExpedientEffectsDto)
End Class

<Serializable()> Public Class ReconcileImportIntentRequestDto
    Inherits SolicitudImportacionServicioDto
    Public Property IntentId As String
    Public Property ExternalKey As String
End Class

<Serializable()> Public Class ReconcileImportIntentResponseDto
    Inherits RespuestaImportacionServicioDto
    Public Sub New()
        Items = New List(Of ImportItemResultDto)()
        ExpedientEffects = New List(Of ImportItemExpedientEffectsDto)()
    End Sub
    Public Property IntentId As String
    Public Property Status As String
    Public Property VersionToken As String
    Public Property ConfirmedDocumentCount As Integer
    Public Property Items As IList(Of ImportItemResultDto)
    Public Property ExpedientEffects As IList(Of ImportItemExpedientEffectsDto)
End Class

' Contrato aditivo 1.1 para postcondiciones de expediente. No altera los envelopes 1.0 existentes.
<Serializable()> Public Class ImportItemExpedientEffectsDto
    Public Sub New()
        SchemaVersion = "1.1"
    End Sub
    Public Property SchemaVersion As String
    Public Property ClientItemId As String
    Public Property InscriptionKey As String
    Public Property ExpedientId As Nullable(Of Long)
    Public Property ExpedientStatus As String
    Public Property DestinationStatus As String
    Public Property RelationStatus As String
    Public Property LinkCacheStatus As String
    Public Property CabinetIndexStatus As String
    Public Property ElectronicIndexSqlStatus As String
    Public Property ElectronicIndexXmlStatus As String
    Public Property ReconciliationStatus As String
    Public Property ResultCode As String
    Public Property Message As String
    Public Property Retryable As Boolean
End Class
