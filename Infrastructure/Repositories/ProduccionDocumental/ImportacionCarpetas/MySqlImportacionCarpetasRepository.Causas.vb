Option Strict On
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Private Sub RegistrarEstadoConsolidado(conexion As MySqlConnection, tx As MySqlTransaction, vista As VistaConsolidacionImportacion, tipo As String, recurso As String, estado As String, revisionAnterior As UInteger, instante As DateTime)
        Dim antecedente As AntecedenteConsolidacionImportacion = Nothing
        If (tipo = "RAIZ" AndAlso estado = "INCIERTO") OrElse (tipo = "LOTE" AndAlso estado = "PENDIENTE_VERIFICACION") Then antecedente = CoordinadorImportacionCarpetas.CrearAntecedenteConsolidacion(vista, tipo, recurso, revisionAnterior + 1UI)
        If antecedente Is Nothing Then
            RegistrarEventoControl(conexion, tx, vista.Lote.Contexto, vista.Lote.LoteId, tipo, recurso, Nothing, "CONSOLIDAR_ESTADO", tipo & "_" & estado, instante, New ResultadoEfectoImportacion With {.Estado = estado, .Codigo = tipo & "_" & estado, .Mensaje = "Estado calculado desde inventario y resultados persistidos."})
            Return
        End If
        If _observadorConfirmacion IsNot Nothing Then _observadorConfirmacion("CONTROL_ANTES_EVENTO", conexion, tx)
        Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,NULL,@tipo,@recurso,@accion,@codigo,@actor,@ahora,@detalle)", "@lote", IdOperacion(vista.Lote.LoteId), "@tipo", tipo, "@recurso", IdOperacion(recurso), "@accion", CausasConsolidacionImportacion.Accion, "@codigo", tipo & "_" & estado, "@actor", vista.Lote.Contexto.UsuarioRef, "@ahora", instante, "@detalle", PerfilImportacionJson.Escribir(antecedente))
            UnaFila(cmd.ExecuteNonQuery())
        End Using
    End Sub

    'Último marcador por recurso, diario posterior y causas con presupuestos cerrados.
    'No se carga la historia completa ni se convierte un evento genérico en prueba.
    Friend Shared Sub CompletarCausasConsolidacion(vista As VistaConsolidacionImportacion, leer As Func(Of String, Object(), DataTable), recuperacion As Func(Of String, VistaRecuperacionDocumentoV2Importacion))
        vista.Antecedentes.Clear() : vista.CierresSinInvocacionVerificados.Clear()
        Dim recursos = vista.Raices.Where(Function(r) r.Estado = "INCIERTO").Select(Function(r) Tuple.Create("RAIZ", r.RaizId)).ToList()
        If vista.Lote.Estado = "PENDIENTE_VERIFICACION" Then recursos.Add(Tuple.Create("LOTE", vista.Lote.LoteId))
        Dim cargados As New HashSet(Of String)(StringComparer.Ordinal)
        For Each recurso In recursos
            Dim filas = leer("SELECT evento_id,lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,detalle_doc FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo=@tipo AND recurso_id=@recurso AND accion IN (@generica,@causal) ORDER BY evento_id DESC LIMIT 1 FOR UPDATE", New Object() {"@lote", IdOperacion(vista.Lote.LoteId), "@tipo", recurso.Item1, "@recurso", IdOperacion(recurso.Item2), "@generica", "CONSOLIDAR_ESTADO", "@causal", CausasConsolidacionImportacion.Accion})
            If filas.Rows.Count <> 1 Then Continue For
            Dim fila = filas.Rows(0)
            If Texto(fila, "accion") <> CausasConsolidacionImportacion.Accion OrElse Texto(fila, "lote_id") <> vista.Lote.LoteId OrElse Texto(fila, "recurso_tipo") <> recurso.Item1 OrElse Texto(fila, "recurso_id") <> recurso.Item2 OrElse Texto(fila, "actor_ref") <> vista.Lote.Contexto.UsuarioRef OrElse Not fila.IsNull("intento_id") OrElse Texto(fila, "codigo") <> If(recurso.Item1 = "RAIZ", "RAIZ_INCIERTO", "LOTE_PENDIENTE_VERIFICACION") Then Continue For
            Dim antecedente As AntecedenteConsolidacionImportacion
            Try
                antecedente = CausasConsolidacionImportacion.Leer(Texto(fila, "detalle_doc"))
            Catch ex As PerfilImportacionException
                Continue For
            End Try
            If antecedente.LoteId <> vista.Lote.LoteId OrElse antecedente.RecursoTipo <> recurso.Item1 OrElse antecedente.RecursoId <> recurso.Item2 Then Continue For
            If recurso.Item1 = "LOTE" Then
                Dim sufijo = leer("SELECT evento_id,lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,detalle_doc FROM ra_integracion_evento WHERE lote_id=@lote AND evento_id>@evento ORDER BY evento_id LIMIT 257 FOR UPDATE", New Object() {"@lote", IdOperacion(vista.Lote.LoteId), "@evento", IdOperacion(Texto(fila, "evento_id"))})
                If Not SufijoCausalAdmitido(sufijo, vista.Lote, Texto(fila, "evento_id")) Then Continue For
            End If
            If antecedente.Causas.Select(Function(c) c.IntentoId).Union(cargados).Count() > CausasConsolidacionImportacion.MaximoCausas Then Continue For
            For Each causa In antecedente.Causas
                If Not cargados.Add(causa.IntentoId) Then Continue For
                Dim intento = vista.Intentos.SingleOrDefault(Function(i) i.IntentoId = causa.IntentoId)
                If intento Is Nothing Then
                    Dim datos = leer("SELECT * FROM ra_integracion_intento WHERE lote_id=@lote AND raiz_id=@raiz AND archivo_id=@archivo AND intento_id=@intento AND fase='ALMACENAR' LIMIT 2 FOR UPDATE", New Object() {"@lote", IdOperacion(vista.Lote.LoteId), "@raiz", IdOperacion(causa.RaizId), "@archivo", IdOperacion(causa.ArchivoId), "@intento", IdOperacion(causa.IntentoId)})
                    If datos.Rows.Count <> 1 Then Continue For
                    Using reader = datos.CreateDataReader()
                        reader.Read() : intento = LeerIntentoDocumental(reader)
                    End Using
                    vista.Intentos.Add(intento)
                End If
                If intento.Estado <> "RECHAZADO" Then Continue For
                Try
                    Dim historica = recuperacion(intento.IntentoId)
                    Dim cierre = If(LeerHistorialPreparado(historica), LeerHistorialRecuperacionV2(historica))
                    If cierre IsNot Nothing AndAlso cierre.Estado = "RECHAZADO" AndAlso cierre.Codigo = "EJECUCION_CERRADA_SIN_INVOCACION" AndAlso PerfilImportacionJson.Escribir(cierre) = PerfilImportacionJson.Escribir(intento.Resultado) Then vista.CierresSinInvocacionVerificados.Add(intento.IntentoId)
                Catch ex As PerfilImportacionException
                End Try
            Next
            vista.Antecedentes.Add(recurso.Item1 & ":" & recurso.Item2, antecedente)
        Next
    End Sub

    Friend Shared Function SufijoCausalAdmitido(filas As DataTable, lote As LoteImportacionCarpetas, desde As String) As Boolean
        If filas Is Nothing OrElse filas.Rows.Count > 256 Then Return False
        Dim anterior = IdOperacion(desde)
        For Each fila As DataRow In filas.Rows
            Dim actual = IdOperacion(Texto(fila, "evento_id"))
            If actual <= anterior OrElse Texto(fila, "lote_id") <> lote.LoteId OrElse Texto(fila, "actor_ref") <> lote.Contexto.UsuarioRef OrElse Not ValidadorPerfilImportacion.ReferenciaValida(Texto(fila, "recurso_id")) Then Return False
            anterior = actual
            Try
                Dim accion = Texto(fila, "accion"), codigo = Texto(fila, "codigo"), detalle = Texto(fila, "detalle_doc")
                If detalle Is Nothing OrElse detalle.Length > CausasConsolidacionImportacion.MaximoDocumento Then Return False
                Select Case accion
                    Case RestauracionDocumentoImportacion.Accion
                        If codigo <> RestauracionDocumentoImportacion.Codigo OrElse Texto(fila, "recurso_tipo") <> "ARCHIVO" OrElse fila.IsNull("intento_id") Then Return False
                        Dim restaurado = RestauracionDocumentoImportacion.LeerAuditoria(detalle, lote)
                        If restaurado.ArchivoId <> Texto(fila, "recurso_id") OrElse restaurado.IntentoId <> Texto(fila, "intento_id") OrElse restaurado.RevisionLoteNueva > lote.Revision OrElse restaurado.SnapshotHash <> lote.Snapshot.Huella Then Return False
                    Case ContinuidadSeguraImportacion.Accion
                        If codigo <> ContinuidadSeguraImportacion.Codigo OrElse Texto(fila, "recurso_tipo") <> "LOTE" OrElse Texto(fila, "recurso_id") <> lote.LoteId OrElse Not fila.IsNull("intento_id") Then Return False
                        Dim control = ContinuidadSeguraImportacion.LeerAuditoria(detalle, lote)
                        If control.RevisionNueva > lote.Revision Then Return False
                    Case "RESERVAR_INTENTO", "INICIAR_CREACION", "INICIAR_ALMACENAMIENTO"
                        If fila.IsNull("intento_id") OrElse Not {"RAIZ", "ARCHIVO"}.Contains(Texto(fila, "recurso_tipo")) Then Return False
                        Dim resultado = PerfilImportacionJson.Leer(Of ResultadoEfectoImportacion)(detalle)
                        Dim esperado = If(accion = "RESERVAR_INTENTO", "INTENTO_RESERVADO", If(accion = "INICIAR_CREACION", "CREACION_PREPARADA", "ALMACENAMIENTO_PREPARADO"))
                        If codigo <> esperado OrElse resultado.Codigo <> codigo OrElse resultado.Estado <> If(accion = "RESERVAR_INTENTO", "RESERVADO", "EN_CURSO") Then Return False
                    Case InicioV2, GateV2, RetornoV2
                        If fila.IsNull("intento_id") OrElse Texto(fila, "recurso_tipo") <> "ARCHIVO" Then Return False
                        Dim documento = DocumentosAlmacenamientoV2Importacion.Leer(detalle), inicio = documento.Inicio
                        If inicio.LoteId <> lote.LoteId OrElse inicio.ArchivoId <> Texto(fila, "recurso_id") OrElse inicio.IntentoId <> Texto(fila, "intento_id") OrElse inicio.UsuarioRef <> lote.Contexto.UsuarioRef OrElse inicio.AmbitoRef <> lote.Contexto.AmbitoRef OrElse inicio.NivelRef <> lote.Contexto.NivelRef OrElse inicio.SnapshotHash <> lote.Snapshot.Huella Then Return False
                        If documento.Fase <> If(accion = InicioV2, "PREPARADO", If(accion = GateV2, "AUTORIZADO", "RETORNO_OBSERVADO")) OrElse codigo <> If(accion = InicioV2, "ALMACENAMIENTO_PREPARADO_V2", If(accion = GateV2, "INVOCACION_DOCUMENTAL_AUTORIZADA", "RETORNO_DOCUMENTAL_OBSERVADO")) Then Return False
                    Case "SOLICITAR_DETENCION"
                        If codigo <> "DETENCION_SOLICITADA" OrElse Texto(fila, "recurso_tipo") <> "LOTE" OrElse Texto(fila, "recurso_id") <> lote.LoteId OrElse Not fila.IsNull("intento_id") Then Return False
                        Dim resultado = PerfilImportacionJson.Leer(Of ResultadoEfectoImportacion)(detalle)
                        If resultado.Codigo <> codigo OrElse resultado.Estado <> "SOLICITADA" Then Return False
                    Case "CONSOLIDAR_ESTADO"
                        Dim tipo = Texto(fila, "recurso_tipo")
                        If Not {"RAIZ", "LOTE"}.Contains(tipo) OrElse Not fila.IsNull("intento_id") OrElse Not codigo.StartsWith(tipo & "_", StringComparison.Ordinal) OrElse {"RAIZ_INCIERTO", "LOTE_PENDIENTE_VERIFICACION"}.Contains(codigo) Then Return False
                        Dim estado = codigo.Substring(tipo.Length + 1)
                        If Not If(tipo = "RAIZ", EstadosImportacionCarpetas.EsRaiz(estado), EstadosImportacionCarpetas.EsLote(estado)) Then Return False
                        Dim resultado = PerfilImportacionJson.Leer(Of ResultadoEfectoImportacion)(detalle)
                        If resultado.Codigo <> codigo OrElse Not {"SOLICITADA", codigo.Substring(tipo.Length + 1)}.Contains(resultado.Estado) Then Return False
                    Case "RECUPERAR_PREPARADO_V1"
                        If Texto(fila, "recurso_tipo") <> "ARCHIVO" OrElse fila.IsNull("intento_id") OrElse codigo <> "EJECUCION_CERRADA_SIN_INVOCACION" Then Return False
                        AuditoriaPreparadoImportacion.Leer(detalle)
                    Case "RECUPERAR_DOCUMENTO_V2", "RECONCILIAR_RESULTADO", "RESULTADO_ALMACENAMIENTO", ResultadoV2, "RESULTADO_CREACION"
                        If fila.IsNull("intento_id") OrElse Not {"RAIZ", "ARCHIVO"}.Contains(Texto(fila, "recurso_tipo")) Then Return False
                        Dim resultado = PerfilImportacionJson.Leer(Of ResultadoEfectoImportacion)(detalle)
                        If resultado.Codigo <> codigo OrElse Not {"CONFIRMADO", "RECHAZADO"}.Contains(resultado.Estado) OrElse Not {"DOCUMENTO_CONFIRMADO", "EXPEDIENTE_CONFIRMADO", "EJECUCION_CERRADA_SIN_INVOCACION"}.Contains(codigo) Then Return False
                        If {"RESULTADO_ALMACENAMIENTO", ResultadoV2, "RESULTADO_CREACION"}.Contains(accion) AndAlso resultado.Estado <> "CONFIRMADO" Then Return False
                        If (codigo = "EJECUCION_CERRADA_SIN_INVOCACION") <> (resultado.Estado = "RECHAZADO") OrElse PerfilImportacionJson.Escribir(resultado) <> detalle Then Return False
                        If codigo = "DOCUMENTO_CONFIRMADO" AndAlso (Texto(fila, "recurso_tipo") <> "ARCHIVO" OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.DocumentoId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.InventarioId)) Then Return False
                        If codigo = "EXPEDIENTE_CONFIRMADO" AndAlso Texto(fila, "recurso_tipo") <> "RAIZ" Then Return False
                        If codigo = "EJECUCION_CERRADA_SIN_INVOCACION" AndAlso (Texto(fila, "recurso_tipo") <> "ARCHIVO" OrElse resultado.DocumentoId IsNot Nothing OrElse resultado.InventarioId IsNot Nothing) Then Return False
                    Case Else
                        Return False
                End Select
            Catch ex As PerfilImportacionException
                Return False
            End Try
        Next
        Return True
    End Function
End Class
