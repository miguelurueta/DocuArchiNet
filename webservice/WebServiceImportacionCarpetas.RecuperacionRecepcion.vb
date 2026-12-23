Option Strict On
Imports System
Imports System.Web
Imports System.Web.Services
Imports System.Web.Script.Services

Public Partial Class WebServiceImportacionCarpetas
    Private ReadOnly _recuperacionRecepcionOperativa As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioRecepcionImportacion) = AddressOf ImportacionCarpetasUpload.CrearServicio

    Friend Sub New(autoridad As ImportacionCarpetasContextAdapter, politica As Func(Of LimitesImportacionCarpetas), preparacion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioPreparacionImportacion), recepcion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioRecepcionImportacion), consulta As Func(Of HttpContext, ImportacionCarpetasContextAdapter, ServicioConsultaImportacion), coordinacion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, String, CoordinadorImportacionCarpetas), captura As Func(Of HttpContext, String, Object, DiagnosticoOperacionImportacion.Captura), recuperacion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioRecepcionImportacion))
        Me.New(autoridad, politica, preparacion, recepcion, consulta, coordinacion, captura)
        _recuperacionRecepcionOperativa = If(recuperacion, AddressOf ImportacionCarpetasUpload.CrearServicio)
    End Sub

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarRecuperacionRecepcion(solicitud As ConsultarRecuperacionRecepcionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _recuperacionRecepcionOperativa(http, _autoridadOperativa, limites).ConsultarRecuperacionRecepcion(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function RecuperarRecepcion(solicitud As RecuperarRecepcionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _recuperacionRecepcionOperativa(http, _autoridadOperativa, limites).RecuperarRecepcion(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarResultadoRecuperacionRecepcion(solicitud As ConsultarResultadoRecuperacionRecepcionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _recuperacionRecepcionOperativa(http, _autoridadOperativa, limites).ConsultarResultadoRecuperacionRecepcion(r))
    End Function
End Class
