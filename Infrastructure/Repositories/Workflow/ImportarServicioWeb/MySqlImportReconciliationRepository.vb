Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Text.RegularExpressions
Imports MySql.Data.MySqlClient

' Todas las lecturas de reconciliación son parametrizadas y read-only.
Public NotInheritable Class MySqlImportReconciliationRepository
    Implements IImportReconciliationRepository

    Private ReadOnly _connections As IModuleConnectionFactory
    Private ReadOnly _docuarchiConnections As IModuleConnectionFactory
    Private ReadOnly _executor As IDataExecutor

    Public Sub New(ByVal connections As IModuleConnectionFactory, ByVal executor As IDataExecutor)
        Me.New(connections, connections, executor)
    End Sub

    Public Sub New(ByVal connections As IModuleConnectionFactory, ByVal docuarchiConnections As IModuleConnectionFactory, ByVal executor As IDataExecutor)
        If connections Is Nothing OrElse docuarchiConnections Is Nothing OrElse executor Is Nothing Then Throw New ArgumentNullException("dependency")
        _connections = connections : _docuarchiConnections = docuarchiConnections : _executor = executor
    End Sub

    Public Function Obtener(ByVal contexto As ContextoImportacionServicio, ByVal intentId As String) As SnapshotReconciliacionImportacion Implements IImportReconciliationRepository.Obtener
        Return ReadSnapshot(contexto, intentId, Nothing, Nothing)
    End Function

    Public Function ObtenerItem(ByVal contexto As ContextoImportacionServicio, ByVal intentId As String, ByVal providerId As String, ByVal externalKey As String) As SnapshotReconciliacionImportacion Implements IImportReconciliationRepository.ObtenerItem
        If String.IsNullOrWhiteSpace(providerId) OrElse String.IsNullOrWhiteSpace(externalKey) Then Return Nothing
        Return ReadSnapshot(contexto, intentId, providerId.Trim(), externalKey.Trim())
    End Function

    Private Function ReadSnapshot(ByVal contexto As ContextoImportacionServicio, ByVal intentId As String, ByVal providerId As String, ByVal externalKey As String) As SnapshotReconciliacionImportacion
        If contexto Is Nothing OrElse String.IsNullOrWhiteSpace(intentId) Then Return Nothing
        Dim filter = If(externalKey Is Nothing, String.Empty, " AND item.provider_id=@providerId AND item.external_key=@externalKey")
        Dim sql = "SELECT intent.intent_id,intent.version_token,intent.status AS intent_status,intent.user_id,intent.group_id,intent.user_login,intent.task_id,intent.route_id,intent.procedure_id,intent.provider_id AS intent_provider,intent.capability,intent.radicado,intent.provider_reference," &
                  "item.client_item_id,item.provider_id,item.external_key,item.target_task_id,item.document_id," &
                  "item.file_name,item.content_type,item.status AS item_status," &
                  "item.persistence_known,item.retryable,item.error_code,item.visible_message,item.correlation_id," &
                  "0 AS document_count," &
                  "(SELECT COUNT(*) FROM workflow_import_intent_item same_item WHERE same_item.intent_id=item.intent_id AND same_item.document_id=item.document_id AND same_item.target_task_id=intent.task_id) AS relation_count," &
                  "(SELECT COUNT(*) FROM workflow_import_intent_item other_item WHERE other_item.document_id=item.document_id AND other_item.target_task_id<>intent.task_id) AS other_task_count " &
                  "FROM workflow_import_intent intent INNER JOIN workflow_import_intent_item item ON item.intent_id=intent.intent_id " &
                  "WHERE intent.intent_id=@intentId AND intent.user_id=@userId AND intent.task_id=@taskId AND intent.provider_id=@contextProvider AND intent.capability=@capability" & filter & " ORDER BY item.client_item_id"
        Dim parameters As New List(Of IDataParameter) From {P("@intentId", intentId.Trim()), P("@userId", contexto.IdUsuario), P("@taskId", contexto.IdTarea), P("@contextProvider", contexto.ProviderId), P("@capability", If(contexto.Capability, String.Empty).Trim())}
        If externalKey IsNot Nothing Then parameters.Add(P("@providerId", providerId)) : parameters.Add(P("@externalKey", externalKey))
        Dim snapshot As SnapshotReconciliacionImportacion
        Try
            Using connection = _connections.CreateOpenConnection(New ContextoModulo With {.CodigoModulo="IMPORTAR_SERVICIO_WEB",.IdUsuario=contexto.IdUsuario,.IdGrupo=contexto.IdGrupo,.LoginUsuario=contexto.LoginUsuario})
                snapshot = _executor.ExecuteReader(connection, Nothing, sql, parameters, AddressOf MapSnapshot)
            End Using
        Catch ex As Exception
            Throw ImportExecutionDiagnostics.Mark(New InvalidOperationException("WORKFLOW_RECONCILIATION_UNAVAILABLE", ex), "WORKFLOW_SNAPSHOT")
        End Try
        Try
            EnrichFromDocuarchi(contexto, snapshot)
        Catch ex As Exception
            Throw ImportExecutionDiagnostics.Mark(New InvalidOperationException("DOCUARCHI_RECONCILIATION_UNAVAILABLE", ex), "DOCUARCHI_RELATION")
        End Try
        If snapshot IsNot Nothing Then
            ImportExecutionDiagnostics.AtStage("RELATED_EFFECTS", Function()
                LoadExpedientEffects(contexto, snapshot)
                Return True
            End Function)
        End If
        Return snapshot
    End Function

    Private Sub LoadExpedientEffects(ByVal contexto As ContextoImportacionServicio,
                                     ByVal snapshot As SnapshotReconciliacionImportacion)
        Const sql As String =
            "SELECT related.intent_id,related.task_id,related.image_id,related.cabinet_name,related.sii_radicado," &
            "related.document_type_id,related.inscription_key,related.expected_expedient_id,related.destination_status," &
            "related.relation_status,related.cache_status,related.cabinet_index_status,related.electronic_index_status," &
            "related.xml_index_status,related.reconciliation_status," &
            "cache.expected_expedient_id AS cached_expedient_id,cache.relation_status AS cached_relation_status " &
            "FROM workflow_import_related_document related " &
            "LEFT JOIN workflow_import_document_link_cache cache ON cache.task_id=related.task_id " &
            "AND cache.image_id=related.image_id AND cache.cabinet_name=related.cabinet_name " &
            "WHERE related.intent_id=@intentId AND related.task_id=@taskId ORDER BY related.image_id"
        Using connection = _connections.CreateOpenConnection(New ContextoModulo With {.CodigoModulo="IMPORTAR_SERVICIO_WEB",.IdUsuario=contexto.IdUsuario,.IdGrupo=contexto.IdGrupo,.LoginUsuario=contexto.LoginUsuario})
            snapshot.DocumentosRelacionados = _executor.ExecuteReader(connection, Nothing, sql,
                New List(Of IDataParameter) From {P("@intentId", snapshot.IntentId), P("@taskId", snapshot.IdTareaOriginal)},
                AddressOf MapExpedientEffects)
        End Using
    End Sub

    Private Shared Function MapExpedientEffects(ByVal reader As IDataReader) As IList(Of DocumentoRelacionadoImportacion)
        Dim result As New List(Of DocumentoRelacionadoImportacion)()
        While reader.Read()
            Dim document As New DocumentoRelacionadoImportacion With {
                .IntentId=Convert.ToString(reader("intent_id")),.IdTarea=Convert.ToInt64(reader("task_id")),
                .IdImagen=Convert.ToInt64(reader("image_id")),.NombreGabinete=Convert.ToString(reader("cabinet_name")),
                .RadicadoSii=Convert.ToString(reader("sii_radicado")),.IdTipoDocumental=NullableInteger(reader,"document_type_id"),
                .ClaveInscripcion=Convert.ToString(reader("inscription_key")),.IdExpedienteEsperado=NullableLong(reader,"expected_expedient_id"),
                .EstadoDestino=ParseEffect(reader("destination_status")),.EstadoRelacion=ParseRelation(reader("relation_status")),
                .EstadoCache=ParseEffect(reader("cache_status")),.EstadoIndiceGabinete=ParseEffect(reader("cabinet_index_status")),
                .EstadoIndiceSql=ParseEffect(reader("electronic_index_status")),.EstadoIndiceXml=ParseEffect(reader("xml_index_status")),
                .EstadoReconciliacion=ParseEffect(reader("reconciliation_status"))}
            If document.EstadoDestino <> EstadoEfectoExpedienteImportacion.NoAplica AndAlso
               Not reader.IsDBNull(reader.GetOrdinal("cached_expedient_id")) AndAlso
               (Not document.IdExpedienteEsperado.HasValue OrElse Convert.ToInt64(reader("cached_expedient_id")) <> document.IdExpedienteEsperado.Value) Then
                document.EstadoCache = EstadoEfectoExpedienteImportacion.Conflicto
            ElseIf document.EstadoDestino <> EstadoEfectoExpedienteImportacion.NoAplica AndAlso
                   Not reader.IsDBNull(reader.GetOrdinal("cached_relation_status")) AndAlso
                   ParseRelation(reader("cached_relation_status")) <> EstadoRelacionDocumentoExpediente.Correcta Then
                document.EstadoCache = EstadoEfectoExpedienteImportacion.Conflicto
            End If
            result.Add(document)
        End While
        Return result
    End Function

    Private Sub EnrichFromDocuarchi(ByVal contexto As ContextoImportacionServicio, ByVal snapshot As SnapshotReconciliacionImportacion)
        If snapshot Is Nothing Then Return
        Dim moduleContext = New ContextoModulo With {.CodigoModulo="IMPORTAR_SERVICIO_WEB",.IdUsuario=contexto.IdUsuario,.IdGrupo=contexto.IdGrupo,.LoginUsuario=contexto.LoginUsuario}
        Dim stageValue As String = "DOCUARCHI_RELATION"
        Try
            Using connection = _docuarchiConnections.CreateOpenConnection(moduleContext)
                For Each item In snapshot.Items
                    If Not item.IdDocumento.HasValue Then Continue For
                    stageValue = "DOCUARCHI_RELATION"
                    Dim relationSql = "SELECT ID_TAREA_WF,GABINETE FROM logdocuarchi WHERE id_tran=@documentId AND desc_op='Registra' AND MODULO_REGISTRO='WORKFLOW' " &
                        "AND GABINETE=(SELECT scoped.GABINETE FROM logdocuarchi scoped WHERE scoped.id_tran=@documentId AND scoped.desc_op='Registra' " &
                        "AND scoped.MODULO_REGISTRO='WORKFLOW' AND scoped.ID_TAREA_WF=@taskId LIMIT 1) LIMIT 3"
                    Dim relationParameters As New List(Of IDataParameter) From {P("@documentId", item.IdDocumento.Value), P("@taskId", snapshot.IdTareaOriginal)}
                    Dim relation = _executor.ExecuteReader(connection, Nothing, relationSql, relationParameters, Function(reader) MapStorageRelation(reader, snapshot.IdTareaOriginal))
                    item.CantidadDocumentos = relation.Total
                    item.CantidadRelaciones = relation.SameTask
                    item.CantidadRelacionesOtraTarea = relation.OtherTask
                    stageValue = "DOCUARCHI_DOCUMENT"
                    item.EvidenciaFisicaConfirmada = relation.SameTask = 1 AndAlso relation.OtherTask = 0 AndAlso
                        DocumentoFisicoExiste(connection, relation.CabinetName, item.IdDocumento.Value)
                    stageValue = "DOCUARCHI_NAME"
                    Dim nameSql = "SELECT SEGUNDO_NOMBRE_DOCUMENTO FROM registro_producion_documental WHERE ID_DOCUMENTO_DOCUARCHI_ALMACEN=@documentId " &
                        "AND NOMBRE_GABINETE=(SELECT scoped.GABINETE FROM logdocuarchi scoped WHERE scoped.id_tran=@documentId AND scoped.desc_op='Registra' " &
                        "AND scoped.MODULO_REGISTRO='WORKFLOW' AND scoped.ID_TAREA_WF=@taskId LIMIT 1) LIMIT 2"
                    Dim record = _executor.ExecuteReader(connection, Nothing, nameSql, relationParameters, AddressOf MapProductionRecord)
                    If Not String.IsNullOrWhiteSpace(record.Name) Then item.NombreDocumento = record.Name
                Next
            End Using
        Catch ex As Exception
            ImportExecutionDiagnostics.Mark(ex, stageValue)
            Throw
        End Try
    End Sub

    Private Shared Function MapStorageRelation(ByVal reader As IDataReader, ByVal taskId As Long) As StorageRelation
        Dim result As New StorageRelation()
        While reader.Read()
            result.Total += 1
            If Convert.ToInt64(reader("ID_TAREA_WF")) = taskId Then
                result.SameTask += 1
                Dim cabinet = Convert.ToString(reader("GABINETE"))
                If result.CabinetName.Length = 0 Then
                    result.CabinetName = cabinet
                ElseIf Not String.Equals(result.CabinetName, cabinet, StringComparison.OrdinalIgnoreCase) Then
                    result.CabinetName = String.Empty
                End If
            Else
                result.OtherTask += 1
            End If
        End While
        Return result
    End Function
    Private NotInheritable Class StorageRelation
        Public Property Total As Integer
        Public Property SameTask As Integer
        Public Property OtherTask As Integer
        Public Property CabinetName As String = String.Empty
    End Class

    Private Function DocumentoFisicoExiste(ByVal connection As IDbConnection,
                                            ByVal cabinetName As String,
                                            ByVal documentId As Long) As Boolean
        If connection Is Nothing OrElse documentId <= 0 OrElse Not SafeIdentifier(cabinetName) Then Return False
        Dim sql = "SELECT ID FROM `" & cabinetName.Trim() & "` WHERE ID=@physicalDocumentId LIMIT 2"
        Dim count = _executor.ExecuteReader(connection, Nothing, sql,
            New List(Of IDataParameter) From {P("@physicalDocumentId", documentId)}, AddressOf CountPhysicalDocuments)
        Return count = 1
    End Function

    Private Shared Function CountPhysicalDocuments(ByVal reader As IDataReader) As Integer
        Dim count As Integer = 0
        While reader.Read()
            count += 1
        End While
        Return count
    End Function

    Private Shared Function SafeIdentifier(ByVal value As String) As Boolean
        Return Not String.IsNullOrWhiteSpace(value) AndAlso Regex.IsMatch(value, "^[A-Za-z][A-Za-z0-9_]{0,63}$")
    End Function
    Private Shared Function MapProductionRecord(ByVal reader As IDataReader) As ProductionRecord
        Dim result As New ProductionRecord()
        While reader.Read()
            result.Count += 1
            If result.Count = 1 AndAlso Not reader.IsDBNull(reader.GetOrdinal("SEGUNDO_NOMBRE_DOCUMENTO")) Then result.Name = Convert.ToString(reader("SEGUNDO_NOMBRE_DOCUMENTO"))
        End While
        Return result
    End Function

    Private NotInheritable Class ProductionRecord
        Public Property Count As Integer
        Public Property Name As String
    End Class

    Private Shared Function MapSnapshot(ByVal reader As IDataReader) As SnapshotReconciliacionImportacion
        Dim result As SnapshotReconciliacionImportacion = Nothing
        While reader.Read()
            If result Is Nothing Then
                result = New SnapshotReconciliacionImportacion With {.IntentId=Convert.ToString(reader("intent_id")),.VersionToken=Convert.ToString(reader("version_token")),.Fase=ParsePhase(reader("intent_status")),.IdUsuario=Convert.ToInt32(reader("user_id")),.IdTareaOriginal=Convert.ToInt64(reader("task_id")),.ProviderId=Convert.ToString(reader("intent_provider")),.ContextoOriginal=New ContextoIntencionImportacion With {.IdUsuario=Convert.ToInt32(reader("user_id")),.IdGrupo=Convert.ToInt32(reader("group_id")),.LoginUsuario=Convert.ToString(reader("user_login")),.IdTarea=Convert.ToInt64(reader("task_id")),.IdRuta=Convert.ToInt32(reader("route_id")),.IdTramite=Convert.ToInt32(reader("procedure_id")),.ProviderId=Convert.ToString(reader("intent_provider")),.Capability=Convert.ToString(reader("capability")),.Radicado=Convert.ToString(reader("radicado")),.ProviderReference=Convert.ToString(reader("provider_reference"))}}
            End If
            result.Items.Add(New SnapshotItemReconciliacionImportacion With {.ClientItemId=Convert.ToString(reader("client_item_id")),.ProviderId=Convert.ToString(reader("provider_id")),.ExternalKey=Convert.ToString(reader("external_key")),.IdTareaDestino=Convert.ToInt64(reader("target_task_id")),.IdDocumento=NullableLong(reader,"document_id"),.NombreDocumento=Convert.ToString(reader("file_name")),.TipoContenido=Convert.ToString(reader("content_type")),.Fase=ParsePhase(reader("item_status")),.PersistenciaConocida=Convert.ToBoolean(reader("persistence_known")),.Reintentable=Convert.ToBoolean(reader("retryable")),.CodigoError=Convert.ToString(reader("error_code")),.MensajeVisible=Convert.ToString(reader("visible_message")),.CorrelationId=Convert.ToString(reader("correlation_id")),.CantidadDocumentos=Convert.ToInt32(reader("document_count")),.CantidadRelaciones=Convert.ToInt32(reader("relation_count")),.CantidadRelacionesOtraTarea=Convert.ToInt32(reader("other_task_count"))})
        End While
        Return result
    End Function

    Private Shared Function ParsePhase(ByVal value As Object) As FaseImportacionServicio
        Return CType([Enum].Parse(GetType(FaseImportacionServicio), Convert.ToString(value)), FaseImportacionServicio)
    End Function
    Private Shared Function NullableLong(ByVal reader As IDataReader, ByVal name As String) As Nullable(Of Long)
        If reader.IsDBNull(reader.GetOrdinal(name)) Then Return Nothing
        Return New Nullable(Of Long)(Convert.ToInt64(reader(name)))
    End Function
    Private Shared Function NullableInteger(ByVal reader As IDataReader, ByVal name As String) As Nullable(Of Integer)
        If reader.IsDBNull(reader.GetOrdinal(name)) Then Return Nothing
        Return New Nullable(Of Integer)(Convert.ToInt32(reader(name)))
    End Function
    Private Shared Function ParseEffect(ByVal value As Object) As EstadoEfectoExpedienteImportacion
        Dim result As EstadoEfectoExpedienteImportacion
        If [Enum].TryParse(Of EstadoEfectoExpedienteImportacion)(Convert.ToString(value), True, result) Then Return result
        Return EstadoEfectoExpedienteImportacion.Pendiente
    End Function
    Private Shared Function ParseRelation(ByVal value As Object) As EstadoRelacionDocumentoExpediente
        Dim result As EstadoRelacionDocumentoExpediente
        If [Enum].TryParse(Of EstadoRelacionDocumentoExpediente)(Convert.ToString(value), True, result) Then Return result
        Return EstadoRelacionDocumentoExpediente.NoConsultada
    End Function
    Private Shared Function P(ByVal name As String, ByVal value As Object) As IDataParameter
        Return New MySqlParameter(name, If(value, DBNull.Value))
    End Function
End Class
