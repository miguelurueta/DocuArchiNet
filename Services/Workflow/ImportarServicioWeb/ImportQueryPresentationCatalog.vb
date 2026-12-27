Imports System

Public NotInheritable Class ImportQueryPresentationCatalog
    Public Shared Function Message(ByVal code As String) As String
        Select Case code
            Case SessionContinuityService.AuthenticationRequired : Return "Su sesión ha caducado o fue cerrada. Inicie sesión nuevamente para continuar."
            Case "SII_INSCRIPTIONS_EMPTY" : Return "SII no encontró inscripciones disponibles para la referencia consultada."
            Case "SII_ITEMS_READY" : Return "Sellos disponibles para consultar."
            Case "SII_TOKEN_RENEWAL_FAILED", "SII_TOKEN_INVALID" : Return "No fue posible renovar el acceso a SII. Intente nuevamente; si persiste, comunique la referencia de seguimiento a soporte."
            Case "SII_TOKEN_INVALID_CREDENTIALS", "SII_TOKEN_REJECTED" : Return "SII rechazó el acceso del servicio. Solicite a soporte revisar la configuración de la integración."
            Case "SII_QUERY_PROVIDER_ERROR", "SII_QUERY_REJECTED" : Return "SII rechazó la consulta de inscripciones. Comunique la referencia de seguimiento a soporte."
            Case "SII_QUERY_INVALID_RESPONSE", "EXTERNAL_INVALID_RESPONSE" : Return "SII devolvió una respuesta que no se puede interpretar. Comunique la referencia de seguimiento a soporte."
            Case "SII_INSCRIPTION_SEAL_MISSING" : Return "Hay inscripciones cuyo sello no está disponible en SII. Solicite verificar los documentos de origen."
            Case "SII_INSCRIPTION_SEAL_AMBIGUOUS" : Return "SII devolvió varios sellos para una inscripción. Solicite verificar los documentos de origen."
            Case "EXTERNAL_TIMEOUT" : Return "SII tardó demasiado en responder. Intente consultar nuevamente."
            Case "EXTERNAL_UNAVAILABLE", "EXTERNAL_PROVIDER_UNAVAILABLE" : Return "No fue posible conectar con SII. Intente consultar nuevamente."
            Case "EXTERNAL_ACCESS_DENIED" : Return "SII denegó el acceso a la consulta. Solicite a soporte revisar la integración."
            Case "EXTERNAL_CANCELLED" : Return "La consulta fue cancelada. Puede iniciar una nueva consulta."
            Case "SERVER_SII_REFERENCE_UNAVAILABLE" : Return "La tarea no tiene una referencia SII válida. Solicite verificar su código de barras."
            Case "IMPORT_SCHEMA_MIGRATION_REQUIRED" : Return "La integración requiere actualizar su configuración de datos. Comuníquese con soporte."
            Case Else : Return "No fue posible consultar los documentos. Comunique la referencia de seguimiento a soporte."
        End Select
    End Function

    Public Shared Function Failure(ByVal code As String, ByVal correlationId As String) As ErrorImportacionServicioDto
        If code = SessionContinuityService.AuthenticationRequired Then Return ImportExecutionErrorCatalog.Crear(code, Message(code), correlationId)
        Return New ErrorImportacionServicioDto With {.Codigo = code, .MensajeVisible = Message(code),
            .ReferenciaTrazabilidad = correlationId, .EsReintentable = (code = "EXTERNAL_TIMEOUT" OrElse code = "EXTERNAL_UNAVAILABLE" OrElse
                code = "EXTERNAL_PROVIDER_UNAVAILABLE" OrElse code = "SII_TOKEN_RENEWAL_FAILED")}
    End Function
End Class
