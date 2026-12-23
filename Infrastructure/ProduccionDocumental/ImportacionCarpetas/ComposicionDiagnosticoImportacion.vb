Option Strict On
Imports System
Imports System.Linq
Imports System.Web

Public NotInheritable Class ComposicionDiagnosticoImportacion
    Private Sub New()
    End Sub

    Public Shared Function CrearCaptura(http As HttpContext, operacion As String, solicitud As Object) As DiagnosticoOperacionImportacion.Captura
        If http Is Nothing OrElse solicitud Is Nothing Then Return Nothing
        Dim tipo = solicitud.GetType().Name
        If tipo.StartsWith("Consultar", StringComparison.Ordinal) OrElse tipo.StartsWith("Listar", StringComparison.Ordinal) OrElse tipo.StartsWith("Abrir", StringComparison.Ordinal) Then Return Nothing
        Dim admitidas = {"PrepararPlanImportacionSolicitud", "ConfirmarPlanImportacionSolicitud", "AvanzarLoteImportacionSolicitud", "DetenerLoteImportacionSolicitud", "ReanudarLoteImportacionSolicitud", "ReconciliarRecursoImportacionSolicitud", "CorregirNombreArchivoSolicitud", "RecuperarDocumentoV2ImportacionSolicitud", "RecibirArchivoImportacionSolicitud", "RecuperarRecepcionSolicitud", "IniciarPreparacionPlanSolicitud", "RegistrarPartePreparacionSolicitud", "ValidarPartePreparacionSolicitud", "SellarPreparacionPlanSolicitud"}
        If Not admitidas.Contains(tipo) AndAlso tipo <> "CorregirIndicesArchivoSolicitud" Then Return Nothing
        Dim fase = If(tipo = "RecibirArchivoImportacionSolicitud" OrElse tipo = "RecuperarRecepcionSolicitud", "RECEPCION", If(tipo.Contains("Preparacion") OrElse tipo = "PrepararPlanImportacionSolicitud", "PREPARACION", If(tipo = "ConfirmarPlanImportacionSolicitud", "CONFIRMACION", If(tipo = "CorregirNombreArchivoSolicitud", "CORREGIR_NOMBRE", "OPERATIVA"))))
        Select Case tipo
            Case "DetenerLoteImportacionSolicitud" : fase = "DETENCION"
            Case "ReanudarLoteImportacionSolicitud" : fase = "REANUDACION"
            Case "ReconciliarRecursoImportacionSolicitud", "RecuperarDocumentoV2ImportacionSolicitud" : fase = "RECUPERACION"
        End Select
        Dim avance = TryCast(solicitud, AvanzarLoteImportacionSolicitud)
        If avance IsNot Nothing Then fase = If(avance.fase = "ALMACENAR", "ALMACENAMIENTO", If({"CREAR_EXPEDIENTE", "RETOMAR_CREACION"}.Contains(avance.fase), "CREACION", "MATERIALIZAR_VALORES"))
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_")
        Return New DiagnosticoOperacionImportacion.Captura(operacion, fase,
            Function(registro)
                If Not Object.ReferenceEquals(http, HttpContext.Current) OrElse ra <> ModuleSessionConnectionStringResolver.Resolve(http, "RA_") Then Return "NO_VINCULABLE"
                Return New MySqlImportacionCarpetasRepository(ra).GuardarDiagnostico(registro)
            End Function)
    End Function
End Class
