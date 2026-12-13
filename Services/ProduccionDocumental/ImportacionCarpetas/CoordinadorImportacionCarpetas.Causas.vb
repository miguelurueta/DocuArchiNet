Option Strict On
Imports System
Imports System.Collections.Generic
Imports System.Linq

Public Partial Class CoordinadorImportacionCarpetas
    'El mismo cálculo se usa desde la consolidación integral y el desvío focal.
    'Un cierre técnico es terminal, pero no acredita antecedentes de otro recurso.
    Friend Shared Function EvaluarCausasConsolidacion(vista As VistaConsolidacionImportacion, tipo As String, recurso As String, creada As Boolean, causasVigentes As Boolean, actividadPertinente As Boolean) As Boolean
        If causasVigentes Then Return True
        Dim marcada As Boolean, revision As UInteger
        If tipo = "RAIZ" Then
            Dim raiz = vista.Raices.Single(Function(r) r.RaizId = recurso)
            marcada = raiz.Estado = "INCIERTO" : revision = raiz.Revision
        ElseIf tipo = "LOTE" AndAlso recurso = vista.Lote.LoteId Then
            marcada = vista.Lote.Estado = "PENDIENTE_VERIFICACION" : revision = vista.Lote.Revision
        Else
            Throw BarreraInvalida()
        End If
        If Not marcada Then Return False
        If Not creada OrElse actividadPertinente OrElse vista.Antecedentes Is Nothing Then Return True
        Dim a As AntecedenteConsolidacionImportacion = Nothing
        If Not vista.Antecedentes.TryGetValue(tipo & ":" & recurso, a) Then Return True
        Try
            a = CausasConsolidacionImportacion.Leer(PerfilImportacionJson.Escribir(a))
            If a.PlanId <> vista.Plan.PlanId OrElse a.PlanId <> vista.Lote.PlanId OrElse a.PlanHash <> vista.Plan.Huella Then Return True
            If a.LoteId <> vista.Lote.LoteId OrElse a.RecursoTipo <> tipo OrElse a.RecursoId <> recurso OrElse a.Revision > revision OrElse (tipo = "RAIZ" AndAlso a.Revision <> revision) OrElse a.ContextoHash <> CausasConsolidacionImportacion.Huella(vista.Lote.Contexto) OrElse a.SnapshotHash <> vista.Lote.Snapshot.Huella Then Return True
            Return a.Causas.Any(Function(c) Not CausaConsolidacionResuelta(vista, c))
        Catch ex As PerfilImportacionException
            Return True
        End Try
    End Function

    Private Shared Function CausaConsolidacionResuelta(vista As VistaConsolidacionImportacion, causa As CausaConsolidacionImportacion) As Boolean
        Dim encontrados = vista.Intentos.Where(Function(candidato) candidato.IntentoId = causa.IntentoId).ToList()
        Dim raices = vista.Raices.Where(Function(r) r.RaizId = causa.RaizId).ToList()
        Dim archivos = vista.Archivos.Where(Function(f) f.ArchivoId = causa.ArchivoId AndAlso f.RaizId = causa.RaizId).ToList()
        If encontrados.Count <> 1 OrElse raices.Count <> 1 OrElse archivos.Count <> 1 Then Return False
        Dim i = encontrados(0), raiz = raices(0), archivo = archivos(0)
        If i.LoteId <> vista.Lote.LoteId OrElse i.RaizId <> causa.RaizId OrElse i.ArchivoId <> causa.ArchivoId OrElse i.Fase <> "ALMACENAR" OrElse i.FinUtc Is Nothing OrElse i.SolicitudHash <> causa.SolicitudHash OrElse CausasConsolidacionImportacion.Huella(i.TokenReclamacion) <> causa.ReclamacionHash OrElse CausasConsolidacionImportacion.Huella(raiz.IdentidadExpediente) <> causa.IdentidadHash OrElse Not CreacionConfirmadaConsolidacion(vista.Lote, raiz, vista.Intentos) Then Return False
        If i.Estado = "CONFIRMADO" Then Return DocumentoConfirmadoConsolidacion(vista.Lote, raiz, archivo, vista.Intentos)
        Return i.Estado = "RECHAZADO" AndAlso vista.CierresSinInvocacionVerificados IsNot Nothing AndAlso vista.CierresSinInvocacionVerificados.Contains(i.IntentoId) AndAlso i.Resultado IsNot Nothing AndAlso i.Resultado.Codigo = "EJECUCION_CERRADA_SIN_INVOCACION" AndAlso i.Resultado.DocumentoId Is Nothing AndAlso i.Resultado.InventarioId Is Nothing
    End Function

    'Sólo una transición NUEVA con causas completas puede emitir esta prueba.
    'Un marcador histórico nunca se vuelve conocido por observar que ahora no hay actividad.
    Friend Shared Function CrearAntecedenteConsolidacion(vista As VistaConsolidacionImportacion, tipo As String, recurso As String, revision As UInteger) As AntecedenteConsolidacionImportacion
        Dim raices = vista.Raices.Where(Function(r) tipo = "LOTE" OrElse r.RaizId = recurso).ToList()
        If raices.Count = 0 OrElse (tipo = "LOTE" AndAlso vista.Lote.Estado = "PENDIENTE_VERIFICACION") OrElse raices.Any(Function(r) r.Estado = "INCIERTO" OrElse ((r.IdentidadExpediente IsNot Nothing OrElse {"EXPEDIENTE_CONFIRMADO", "PARCIAL", "COMPLETADA"}.Contains(r.Estado)) AndAlso Not CreacionConfirmadaConsolidacion(vista.Lote, r, vista.Intentos)) OrElse (r.Estado = "CREANDO" AndAlso r.IntentoActivoId Is Nothing)) Then Return Nothing
        If tipo = "RAIZ" AndAlso raices.Any(Function(r) r.IntentoActivoId IsNot Nothing OrElse Not CreacionConfirmadaConsolidacion(vista.Lote, r, vista.Intentos)) Then Return Nothing
        Dim propios = vista.Intentos.Where(Function(i) raices.Any(Function(r) r.RaizId = i.RaizId)).ToList()
        Dim inciertos = propios.Where(Function(i) i.Estado = "INCIERTO").ToList()
        If inciertos.Count = 0 OrElse inciertos.Count > CausasConsolidacionImportacion.MaximoCausas Then Return Nothing
        For Each archivo In vista.Archivos.Where(Function(f) raices.Any(Function(r) r.RaizId = f.RaizId))
            If archivo.EstadoRecepcion = "INCIERTO" OrElse (archivo.EstadoEfecto = "EN_CURSO" AndAlso archivo.IntentoActivoId Is Nothing) OrElse (archivo.EstadoRecepcion = "RECIBIENDO" AndAlso archivo.IntentoActivoId Is Nothing) Then Return Nothing
            If archivo.IntentoActivoId IsNot Nothing AndAlso Not propios.Any(Function(i) i.IntentoId = archivo.IntentoActivoId AndAlso i.ArchivoId = archivo.ArchivoId AndAlso {"RESERVADO", "EN_CURSO", "INCIERTO"}.Contains(i.Estado)) Then Return Nothing
            If archivo.EstadoEfecto = "COMPLETADO" AndAlso Not DocumentoConfirmadoConsolidacion(vista.Lote, raices.Single(Function(r) r.RaizId = archivo.RaizId), archivo, vista.Intentos) Then Return Nothing
            If archivo.EstadoEfecto = "INCIERTO" AndAlso Not inciertos.Any(Function(i) i.IntentoId = archivo.IntentoActivoId AndAlso i.ArchivoId = archivo.ArchivoId) Then Return Nothing
        Next
        Dim confirmados = vista.Archivos.Where(Function(f) f.EstadoEfecto = "COMPLETADO" AndAlso f.Resultado IsNot Nothing).ToList()
        If confirmados.GroupBy(Function(f) f.Resultado.OrigenGabinete & ":" & f.Resultado.GabineteId & ":" & f.Resultado.DocumentoId).Any(Function(g) g.Count() > 1) OrElse confirmados.GroupBy(Function(f) f.Resultado.InventarioId).Any(Function(g) g.Count() > 1) Then Return Nothing
        For Each activo In propios.Where(Function(i) {"RESERVADO", "EN_CURSO"}.Contains(i.Estado))
            If activo.ArchivoId Is Nothing Then
                If Not raices.Any(Function(r) r.RaizId = activo.RaizId AndAlso r.Estado = "CREANDO" AndAlso r.IntentoActivoId = activo.IntentoId AndAlso r.IdentidadExpediente Is Nothing) Then Return Nothing
            ElseIf Not vista.Archivos.Any(Function(f) f.ArchivoId = activo.ArchivoId AndAlso f.IntentoActivoId = activo.IntentoId AndAlso (f.EstadoEfecto = "EN_CURSO" OrElse f.EstadoRecepcion = "RECIBIENDO")) Then
                Return Nothing
            End If
        Next
        Dim a As New AntecedenteConsolidacionImportacion With {.Version = 1, .LoteId = vista.Lote.LoteId, .RecursoTipo = tipo, .RecursoId = recurso, .Revision = revision, .ContextoHash = CausasConsolidacionImportacion.Huella(vista.Lote.Contexto), .SnapshotHash = vista.Lote.Snapshot.Huella}
        a.PlanId = vista.Plan.PlanId : a.PlanHash = vista.Plan.Huella
        For Each i In inciertos.OrderBy(Function(x) x.IntentoId, StringComparer.Ordinal)
            Dim archivo = vista.Archivos.SingleOrDefault(Function(f) f.ArchivoId = i.ArchivoId AndAlso f.RaizId = i.RaizId)
            If i.Fase <> "ALMACENAR" OrElse i.Resultado Is Nothing OrElse i.Resultado.Estado <> "INCIERTO" OrElse i.FinUtc IsNot Nothing OrElse archivo Is Nothing OrElse archivo.IntentoActivoId <> i.IntentoId OrElse archivo.EstadoEfecto <> "INCIERTO" OrElse PerfilImportacionJson.Escribir(archivo.Resultado) <> PerfilImportacionJson.Escribir(i.Resultado) Then Return Nothing
            If Not CreacionConfirmadaConsolidacion(vista.Lote, raices.Single(Function(r) r.RaizId = i.RaizId), vista.Intentos) Then Return Nothing
            a.Causas.Add(New CausaConsolidacionImportacion With {.IntentoId = i.IntentoId, .RaizId = i.RaizId, .ArchivoId = i.ArchivoId, .SolicitudHash = i.SolicitudHash, .ReclamacionHash = CausasConsolidacionImportacion.Huella(i.TokenReclamacion), .ResultadoInicialHash = CausasConsolidacionImportacion.Huella(i.Resultado), .IdentidadHash = CausasConsolidacionImportacion.Huella(raices.Single(Function(r) r.RaizId = i.RaizId).IdentidadExpediente)})
        Next
        Try
            Return CausasConsolidacionImportacion.Leer(PerfilImportacionJson.Escribir(a))
        Catch ex As PerfilImportacionException
            Return Nothing
        End Try
    End Function
End Class
