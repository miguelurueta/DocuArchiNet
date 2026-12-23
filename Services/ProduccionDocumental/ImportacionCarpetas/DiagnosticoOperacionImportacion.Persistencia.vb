Option Strict On
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq
Imports System.Text
Imports System.Text.RegularExpressions
Imports System.Web

Public NotInheritable Partial Class DiagnosticoOperacionImportacion
    Private Const ClaveCaptura As String = "DOC131_CAPTURA"
    Public Const MaximoDocumentoDiagnostico As Integer = 16384

    Public NotInheritable Class Captura
        Friend ReadOnly Registro As New RegistroDiagnosticoImportacion()
        Private ReadOnly _guardar As Func(Of RegistroDiagnosticoImportacion, String)
        Private _terminada As Boolean
        Private _fallo As Boolean
        Private _inicioComprobado As Boolean
        Private _contextoInvalido As Boolean
        Private _resultado As PersistenciaDiagnosticoImportacionResultado

        Public Sub New(operacionId As String, fase As String, guardar As Func(Of RegistroDiagnosticoImportacion, String))
            If Not Regex.IsMatch(If(operacionId, ""), "\A[0-9a-f]{32}\z") Then Throw New ArgumentException("operacionId")
            _guardar = guardar
            Registro.Observacion.operacionId = operacionId
            Registro.Observacion.fase = FaseSegura(fase)
            Registro.Observacion.ocurridoUtc = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture)
            Registro.Observacion.certezaObservada = "INCIERTO"
        End Sub

        Public Sub Vincular(contexto As ContextoImportacionCarpetas, Optional loteId As String = Nothing, Optional raizId As String = Nothing, Optional archivoId As String = Nothing, Optional intentoId As String = Nothing, Optional planId As String = Nothing)
            If _terminada OrElse _contextoInvalido OrElse contexto Is Nothing OrElse Not contexto.PuedeImportar OrElse Not ValidadorPerfilImportacion.ReferenciaValida(contexto.UsuarioRef) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(contexto.AmbitoRef) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(contexto.NivelRef) Then Return
            Dim previa = Registro.Contexto
            If previa IsNot Nothing AndAlso (previa.UsuarioRef <> contexto.UsuarioRef OrElse previa.AmbitoRef <> contexto.AmbitoRef OrElse previa.NivelRef <> contexto.NivelRef OrElse previa.SelloDestino <> contexto.SelloDestino OrElse previa.RutaCanonica <> contexto.RutaCanonica) Then
                Registro.Contexto = Nothing
                _contextoInvalido = True
                Return
            End If
            'Ruta logica necesaria para AutorizarOperacion; no forma parte del documento publico ni del INSERT.
            Registro.Contexto = New ContextoImportacionCarpetas With {.UsuarioRef = contexto.UsuarioRef, .AmbitoRef = contexto.AmbitoRef, .NivelRef = contexto.NivelRef, .SelloDestino = contexto.SelloDestino, .RutaCanonica = contexto.RutaCanonica, .PuedeImportar = True}
            Dim o = Registro.Observacion
            If ValidadorPerfilImportacion.ReferenciaValida(loteId) Then o.loteId = loteId
            If ValidadorPerfilImportacion.ReferenciaValida(raizId) Then o.raizId = raizId
            If ValidadorPerfilImportacion.ReferenciaValida(archivoId) Then o.archivoId = archivoId
            If ValidadorPerfilImportacion.ReferenciaValida(intentoId) Then o.intentoId = intentoId
            If ValidadorPerfilImportacion.ReferenciaValida(planId) Then o.planId = planId
        End Sub

        Public Sub Observar(ex As Exception, fase As String, punto As String)
            'DIAG-IC-21: clasificar solo por tipo conocido, nunca por texto de la excepcion.
            If _terminada OrElse ex Is Nothing Then Return
            Dim o = Registro.Observacion
            Dim rechazo = TryCast(ex, PerfilImportacionException)
            If rechazo IsNot Nothing AndAlso {"ACCESO_DENEGADO", "SESION_REQUERIDA", "SOLICITUD_NO_VERIFICADA"}.Contains(rechazo.Codigo) Then Return
            Dim publica As New RespuestaPerfilImportacion()
            If rechazo IsNot Nothing Then Publicar(publica, rechazo)
            Dim tecnico = MotivoTecnico(ex)
            If tecnico IsNot Nothing Then publica.incidencias.Add(Incidencia("seleccion", tecnico))
            If Not _fallo Then
                o.codigo = CodigoSeguro(If(rechazo Is Nothing, "ERROR_INTERNO", publica.codigo))
                o.clasificacion = If(tecnico IsNot Nothing, "FALLO_TECNICO", If(rechazo Is Nothing OrElse publica.codigo = "ERROR_INTERNO", "ERROR_NO_CLASIFICADO", "RECHAZO_CONOCIDO"))
                If fase <> "OPERATIVA" Then o.fase = FaseSegura(fase)
            End If
            _fallo = True
            If PuntosDiagnostico.Contains(punto) AndAlso Not o.puntos.Contains(punto) Then
                If o.puntos.Count < 4 Then o.puntos.Add(punto) Else o.detalleLimitado = True
            End If
            For Each item In publica.incidencias
                If o.incidencias.Count = 16 Then
                    o.detalleLimitado = True : Exit For
                End If
                o.incidencias.Add(IncidenciaSegura(item))
            Next
        End Sub

        'Prueba del coordinador; no se infiere de HTTP, excepcion o antiguedad.
        Public Sub ObservarEstado(estado As String)
            If _terminada Then Return
            If {"EN_CURSO", "INICIADO", "INCIERTO", "CONFIRMADO", "COMPLETADO"}.Contains(estado) Then _inicioComprobado = True
            Select Case estado
                Case "CONFIRMADO", "COMPLETADO" : Registro.Observacion.certezaObservada = "CONFIRMADO"
                Case "RESERVADO" : Registro.Observacion.certezaObservada = "PENDIENTE"
                Case "NO_INICIADO", "RECHAZADO_SIN_INICIO"
                    If Not _inicioComprobado Then Registro.Observacion.certezaObservada = "NO_INICIADO"
                Case "INCIERTO", "EN_CURSO", "INICIADO" : Registro.Observacion.certezaObservada = "INCIERTO"
            End Select
        End Sub

        Public Function Finalizar(salida As RespuestaPerfilImportacion) As PersistenciaDiagnosticoImportacionResultado
            Dim meta As New PersistenciaDiagnosticoImportacionResultado With {.operacionId = Registro.Observacion.operacionId, .estadoPersistencia = "NO_VINCULABLE"}
            If _terminada Then Return _resultado
            _terminada = True
            _resultado = meta
            If salida Is Nothing OrElse {"ACCESO_DENEGADO", "SESION_REQUERIDA", "SOLICITUD_NO_VERIFICADA"}.Contains(salida.codigo) OrElse Registro.Contexto Is Nothing Then Return meta
            Try
                Dim o = Registro.Observacion
                If Not _fallo Then
                    o.codigo = CodigoSeguro(salida.codigo)
                    o.clasificacion = If(salida.ok, "RESULTADO_OBSERVADO", If(salida.codigo = "ERROR_INTERNO", "ERROR_NO_CLASIFICADO", "RECHAZO_CONOCIDO"))
                End If
                If salida.ok Then o.certezaObservada = "CONFIRMADO"
                If salida.codigo = "RESULTADO_INCIERTO" Then o.certezaObservada = "INCIERTO"
                If salida.datos IsNot Nothing Then
                    For Each campo In {"planId", "loteId", "raizId", "archivoId", "intentoId"}
                        Dim propiedad = salida.datos.GetType().GetProperty(campo)
                        If propiedad Is Nothing OrElse propiedad.PropertyType IsNot GetType(String) OrElse propiedad.GetIndexParameters().Length <> 0 Then Continue For
                        Dim valor = IdSeguro(TryCast(propiedad.GetValue(salida.datos, Nothing), String))
                        If valor IsNot Nothing Then GetType(DiagnosticoPublicoImportacion).GetProperty(campo).SetValue(o, valor, Nothing)
                    Next
                End If
                Dim avance = TryCast(salida.datos, AvanceLoteImportacionResultado)
                If avance IsNot Nothing Then
                    'Identidades retornadas por el coordinador, no datos del navegador.
                    If avance.estado = "INCIERTO" Then o.certezaObservada = "INCIERTO"
                    If avance.estado = "RESERVADO" Then o.certezaObservada = "PENDIENTE"
                    If avance.estado = "EN_CURSO" Then o.certezaObservada = "INCIERTO"
                End If
                Dim recuperacion = TryCast(salida.datos, RecuperacionDocumentoImportacionResultado)
                If recuperacion IsNot Nothing AndAlso recuperacion.cierreSinInvocacion Then o.certezaObservada = "NO_INICIADO"
                Dim recepcion = TryCast(salida.datos, RecuperacionRecepcionResultado)
                If recepcion IsNot Nothing AndAlso recepcion.accion = RecuperacionRecepcionImportacion.AccionCerrar AndAlso recepcion.estado = "CERRADA_SIN_EFECTOS" Then o.certezaObservada = "NO_INICIADO"
                Dim reconciliacion = TryCast(salida.datos, ReconciliacionRecursoImportacionResultado)
                If reconciliacion IsNot Nothing Then
                    If Not reconciliacion.resuelta Then o.certezaObservada = "INCIERTO"
                    If reconciliacion.resuelta AndAlso reconciliacion.codigo = "RESERVA_CERRADA_SIN_INICIO" Then o.certezaObservada = "NO_INICIADO"
                End If
                LimitarDocumento(o)
                meta.estadoPersistencia = If(_guardar Is Nothing, "NO_DISPONIBLE", _guardar(Registro))
                If Not {"REGISTRADO", "NO_DISPONIBLE", "NO_CONFIRMADO", "NO_VINCULABLE"}.Contains(meta.estadoPersistencia) Then meta.estadoPersistencia = "NO_CONFIRMADO"
            Catch ex As Exception
                'DIAG-IC-22: la traza no vuelve a esta captura terminada ni repite guardar.
                meta.estadoPersistencia = "NO_CONFIRMADO"
                RegistrarTecnico(ex, Registro.Observacion.fase, Registro.Observacion.operacionId, "PERSISTENCIA_DIAGNOSTICO")
            End Try
            Return meta
        End Function
    End Class

    Private Shared ReadOnly PuntosDiagnostico As String() = {"ENTRADA", "COORDINACION_CREACION", "COORDINACION_DOCUMENTO", "ESCRITOR_CREACION", "VERIFICACION_CREACION", "CHECKPOINT_CREACION", "ESCRITOR_DOCUMENTO", "VERIFICACION_DOCUMENTO", "CHECKPOINT_DOCUMENTO", "VERIFICACION_RECONCILIACION", "CHECKPOINT_RECONCILIACION", "LECTURA_FINAL_DOCUMENTO", "LECTURA_FINAL_CREACION", "CONFIRMACION_RECEPCION", "REGISTRO_FALLO_RECEPCION", "VERIFICACION_ORIGINAL", "LIMPIEZA_ORIGINAL", "ESQUEMA_CONTROL", "CONSULTA_CONTROL", "APERTURA_CONTROL", "OPERACION_CONTROL", "COMMIT_CONTROL", "LECTURA_PERSISTIDA", "PERSISTENCIA_DIAGNOSTICO", "CAPTURA_DIAGNOSTICO", "ENTRADA_ADMINISTRACION", "RECEPCION_DIRECTORIO", "RECEPCION_EXCLUSION", "RECEPCION_CAPACIDAD", "RECEPCION_APERTURA", "RECEPCION_ESCRITURA", "RECEPCION_VALIDACION", "RECEPCION_RENOMBRADO", "RECEPCION_RECLAMACION"}

    Public Shared Function FaseSegura(fase As String) As String
        Return If({"PREPARACION", "CONFIRMACION", "RECEPCION", "CREACION", "ALMACENAMIENTO", "MATERIALIZAR_VALORES", "CORREGIR_NOMBRE", "RECUPERACION", "DETENCION", "REANUDACION", "OPERATIVA"}.Contains(fase), fase, "OPERATIVA")
    End Function
    Public Shared Function PuntoSeguro(punto As String) As String
        Return If(PuntosDiagnostico.Contains(punto), punto, "ENTRADA")
    End Function
    Public Shared Function CodigoSeguro(codigo As String) As String
        Return If(codigo = "OK" OrElse (Texto(codigo) <> Texto(Nothing) AndAlso Regex.IsMatch(If(codigo, ""), "\A[A-Z][A-Z0-9_]{0,63}\z")), codigo, "ERROR_INTERNO")
    End Function
    Public Shared Function IdSeguro(id As String) As String
        Return If(ValidadorPerfilImportacion.ReferenciaValida(id), id, Nothing)
    End Function
    Private Shared Function IncidenciaSegura(item As IncidenciaPerfilImportacion) As IncidenciaPerfilImportacion
        If item Is Nothing Then Return Incidencia("seleccion", "COMPROBACION_NO_COMPLETADA")
        Dim respuesta As New RespuestaPerfilImportacion()
        Publicar(respuesta, New ConfiguracionPerfilImportacionException(New List(Of IncidenciaPerfilImportacion) From {item}))
        Return If(respuesta.incidencias.FirstOrDefault(), Incidencia("seleccion", "COMPROBACION_NO_COMPLETADA"))
    End Function
    Public Shared Function ProyectarDiagnostico(o As DiagnosticoPublicoImportacion) As DiagnosticoPublicoImportacion
        If o Is Nothing OrElse Not Regex.IsMatch(If(o.operacionId, ""), "\A[0-9a-f]{32}\z") Then Throw New InvalidOperationException("Diagnostico invalido")
        Dim fecha As DateTime
        If Not DateTime.TryParseExact(o.ocurridoUtc, "yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, fecha) Then Throw New InvalidOperationException("Fecha diagnostica invalida")
        Dim salida As New DiagnosticoPublicoImportacion With {.diagnosticoId = IdSeguro(o.diagnosticoId), .operacionId = o.operacionId, .ocurridoUtc = o.ocurridoUtc, .fase = FaseSegura(o.fase), .codigo = CodigoSeguro(o.codigo),
            .clasificacion = If({"RECHAZO_CONOCIDO", "FALLO_TECNICO", "ERROR_NO_CLASIFICADO", "RESULTADO_OBSERVADO"}.Contains(o.clasificacion), o.clasificacion, "ERROR_NO_CLASIFICADO"),
            .certezaObservada = If({"NO_INICIADO", "PENDIENTE", "INCIERTO", "CONFIRMADO"}.Contains(o.certezaObservada), o.certezaObservada, "INCIERTO"),
            .planId = IdSeguro(o.planId), .loteId = IdSeguro(o.loteId), .raizId = IdSeguro(o.raizId), .archivoId = IdSeguro(o.archivoId), .intentoId = IdSeguro(o.intentoId), .detalleLimitado = o.detalleLimitado}
        salida.puntos = If(o.puntos, New List(Of String)()).Where(Function(p) PuntosDiagnostico.Contains(p)).Distinct().Take(4).ToList()
        salida.incidencias = If(o.incidencias, New List(Of IncidenciaPerfilImportacion)()).Take(16).Select(AddressOf IncidenciaSegura).ToList()
        LimitarDocumento(salida)
        Return salida
    End Function
    Private Shared Sub LimitarDocumento(o As DiagnosticoPublicoImportacion)
        While Encoding.ASCII.GetByteCount(PerfilImportacionJson.Escribir(o)) > MaximoDocumentoDiagnostico AndAlso o.incidencias.Count > 0
            o.incidencias.RemoveAt(o.incidencias.Count - 1) : o.detalleLimitado = True
        End While
        If PerfilImportacionJson.Escribir(o).Length > MaximoDocumentoDiagnostico Then Throw New InvalidOperationException("Diagnostico excedido")
    End Sub

    Public Shared Function CapturaActual() As Captura
        Return If(HttpContext.Current Is Nothing, Nothing, TryCast(HttpContext.Current.Items(ClaveCaptura), Captura))
    End Function
    Public Shared Sub InstalarCaptura(http As HttpContext, captura As Captura)
        If http IsNot Nothing Then
            http.Items.Remove(ClaveCaptura)
            If captura IsNot Nothing Then http.Items(ClaveCaptura) = captura
        End If
    End Sub
    Public Shared Sub VincularDiagnostico(contexto As ContextoImportacionCarpetas, Optional loteId As String = Nothing, Optional raizId As String = Nothing, Optional archivoId As String = Nothing, Optional intentoId As String = Nothing, Optional planId As String = Nothing)
        Try
            Dim captura = CapturaActual()
            If captura IsNot Nothing Then captura.Vincular(contexto, loteId, raizId, archivoId, intentoId, planId)
        Catch
            'Observabilidad no altera autoridad ni negocio.
        End Try
    End Sub
    Public Shared Sub EstadoDiagnostico(estado As String)
        Try
            Dim captura = CapturaActual()
            If captura IsNot Nothing Then captura.ObservarEstado(estado)
        Catch
        End Try
    End Sub
End Class
