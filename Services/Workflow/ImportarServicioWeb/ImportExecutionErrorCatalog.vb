Imports System
Imports System.Text.RegularExpressions

' Mensajes publicos: nunca recibe excepciones ni respuestas HTTP crudas como detalle.
Public NotInheritable Class ImportExecutionErrorCatalog
    Private Sub New()
    End Sub

    Public Shared Function Crear(ByVal code As String, ByVal message As String, ByVal correlationId As String, Optional ByVal retryable As Boolean = False) As ErrorImportacionServicioDto
        Dim meaning As String
        Select Case code
            Case SessionContinuityService.AuthenticationRequired
                message = "Su sesión ha caducado o fue cerrada. Inicie sesión nuevamente para continuar."
                meaning = "La sesión autenticada de Docuarchi ya no está disponible. Ingrese nuevamente y consulte el estado de cualquier importación iniciada antes de repetirla. Este error no confirma una reversión de documentos."
            Case "EXPEDIENT_REQUIRED_FIELDS_MISSING"
                meaning = "El origen no informa todos los campos marcados como obligatorios en el autorregistro. Complete esos datos o revise su obligatoriedad antes de volver a importar."
            Case "EXPEDIENT_IDENTITY_VALUES_MISSING"
                meaning = "Los campos unicos configurados estan vacios. Se necesita al menos un valor de identidad para buscar el expediente sin relacionar documentos incorrectamente."
            Case "EXPEDIENT_IDENTITY_CONFIGURATION_INVALID"
                meaning = "Revise los nombres de campo y los criterios de unico y obligatorio del autorregistro. Debe existir al menos un campo unico valido."
            Case "EXPEDIENT_IDENTITY_CONFLICT", "EXPEDIENT_IDENTITY_AMBIGUOUS", "EXPEDIENT_IDENTITY_FIELD_CONFLICT"
                meaning = "Los criterios configurados corresponden a mas de un expediente. Revise los duplicados antes de relacionar los documentos."
            Case "SII_SUBJECT_INCOMPLETE"
                meaning = "La informacion devuelta por SII no permite resolver el expediente. Revise los datos del sujeto y los campos obligatorios y unicos configurados en el autorregistro."
            Case "EXPEDIENT_CONFIGURATION_CHANGED", "PREFLIGHT_STALE"
                meaning = "La configuracion cambio desde la preparacion. Prepare nuevamente la importacion para aplicar los criterios vigentes."
            Case "VERSION_CONFLICT", "INTENT_IN_PROGRESS"
                meaning = "Consulte el estado de la intencion antes de intentar otra ejecucion; puede existir una operacion en curso."
            Case "EXPEDIENT_CREATE_REJECTED", "EXPEDIENT_DESTINATION_UNRESOLVED", "EXPEDIENT_IDENTITY_QUERY_UNCERTAIN"
                meaning = "No se pudo confirmar un expediente de destino valido. Revise la configuracion y la evidencia fisica del expediente usando la referencia de trazabilidad."
            Case "WORKFLOW_RECONCILIATION_UNAVAILABLE"
                meaning = "No fue posible consultar el estado de la importacion en Workflow. Solicite revisar el diagnostico del servidor con la referencia; no vuelva a importar documentos ya registrados."
            Case "DOCUARCHI_RECONCILIATION_UNAVAILABLE"
                meaning = "No fue posible verificar la evidencia documental en Docuarchi. Solicite revisar el diagnostico del servidor con la referencia; el fallo de consulta no revierte documentos registrados."
            Case "IMPORT_UNAVAILABLE"
                meaning = "Ocurrio un fallo interno. Entregue la referencia de trazabilidad a soporte para consultar el registro del servidor. Consulte el estado antes de repetir una operacion."
            Case "EXPEDIENT_CONFIGURATION_HEADER_QUERY_FAILED", "EXPEDIENT_CONFIGURATION_IDENTITY_FIELDS_QUERY_FAILED", "EXPEDIENT_CONFIGURATION_SECONDARY_TYPES_QUERY_FAILED", "EXPEDIENT_CONFIGURATION_RADICACION_CONNECTION_FAILED"
                meaning = "No fue posible leer la configuracion del tramite o del autorregistro. Solicite revisar tablas, columnas y permisos de las conexiones de Docuarchi y Radicacion en el servidor."
            Case "EXPEDIENT_IDENTITY_FUNCTION_UNAVAILABLE", "EXPEDIENT_IDENTITY_MATERIALIZATION_FAILED"
                meaning = "No fue posible obtener los valores de los campos del autorregistro. Revise su funcion de datos y la configuracion de gestion documental."
            Case "EXPEDIENT_MANAGEMENT_CONFIGURATION_UNAVAILABLE", "EXPEDIENT_MANAGEMENT_AREA_UNAVAILABLE", "EXPEDIENT_MANAGEMENT_FUND_UNAVAILABLE", "EXPEDIENT_MANAGEMENT_SERIES_UNAVAILABLE", "EXPEDIENT_MANAGEMENT_SUBSERIES_UNAVAILABLE", "EXPEDIENT_MANAGEMENT_UNIT_UNAVAILABLE", "EXPEDIENT_MANAGEMENT_DATE_UNAVAILABLE"
                meaning = "La configuracion de gestion documental no permite resolver todos los valores del expediente. Revise fondo, instrumento, area, serie, subserie, unidad y fecha indicados por el codigo."
            Case Else
                meaning = "La operacion se detuvo por la condicion indicada. Revise el mensaje y consulte el estado de la intencion con la referencia de trazabilidad."
        End Select
        Dim reference = If(correlationId, String.Empty).Trim()
        If Not Regex.IsMatch(reference, "^[A-Za-z0-9_.:-]{1,128}$") Then reference = Guid.NewGuid().ToString("N")
        Return New ErrorImportacionServicioDto With {.Codigo = code,
            .MensajeVisible = If(String.IsNullOrWhiteSpace(message), "No fue posible completar la importacion.", message),
            .Significado = meaning, .ReferenciaTrazabilidad = reference, .EsReintentable = retryable}
    End Function

    Public Shared Function CodigoExcepcion(ByVal value As String) As String
        ' Solo se publican codigos exactos emitidos por nuestros repositorios.
        Select Case value
            Case "EXPEDIENT_CONFIGURATION_HEADER_QUERY_FAILED", "EXPEDIENT_CONFIGURATION_IDENTITY_FIELDS_QUERY_FAILED", "EXPEDIENT_CONFIGURATION_SECONDARY_TYPES_QUERY_FAILED", "EXPEDIENT_CONFIGURATION_RADICACION_CONNECTION_FAILED", "EXPEDIENT_IDENTITY_CONFIGURATION_INVALID", "EXPEDIENT_IDENTITY_VALUES_MISSING", "EXPEDIENT_CONFIGURATION_CHANGED"
                Return value
            Case "WORKFLOW_RECONCILIATION_UNAVAILABLE", "DOCUARCHI_RECONCILIATION_UNAVAILABLE"
                Return value
            Case Else
                Return "IMPORT_UNAVAILABLE"
        End Select
    End Function
End Class
