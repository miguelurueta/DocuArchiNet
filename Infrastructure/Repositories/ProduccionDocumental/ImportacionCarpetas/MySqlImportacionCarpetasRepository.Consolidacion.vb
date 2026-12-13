Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Linq
Imports MySql.Data.MySqlClient

'Mismo repositorio/tablas: consolida metadatos bajo el bloqueo de lote.
'No verifica archivos fisicos, ejecuta writers o reconcilia intentos inciertos.
Public Partial Class MySqlImportacionCarpetasRepository
    Public Function ConsolidarLote(contexto As ContextoImportacionCarpetas, loteId As String, revisionEsperada As UInteger) As ConsolidacionImportacion
        AutorizarOperacion(contexto)
        If revisionEsperada = 0 Then Throw SolicitudInvalida()
        Return Operar(Function(conexion, tx)
                          Dim lote = BloquearLoteRecepcion(conexion, tx, contexto, loteId)
                          If lote.Revision <> revisionEsperada Then Throw ConflictoOperacion()
                          Return ConsolidarEnTransaccion(conexion, tx, contexto, loteId, Ahora())
                      End Function)
    End Function

    Private Function ConsolidarEnTransaccion(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, instante As DateTime) As ConsolidacionImportacion
        Dim focal = BloquearLoteRecepcion(conexion, tx, contexto, loteId)
        If focal.ControlArchivos IsNot Nothing Then Return ConsolidarFocal(conexion, tx, contexto, focal, instante)
        Return ConsolidarIntegralEnTransaccion(conexion, tx, contexto, loteId, instante)
    End Function

    Private Function ConsolidarIntegralEnTransaccion(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, instante As DateTime) As ConsolidacionImportacion
        Dim vista = CargarVistaConsolidacion(conexion, tx, contexto, loteId)
        Return PersistirConsolidacion(vista, instante,
            Function(sql, parametros)
                Using cmd = ComandoOperacion(conexion, tx, sql, parametros)
                    Return cmd.ExecuteNonQuery()
                End Using
            End Function,
            Sub(resultado)
                For Each raiz In resultado.Raices.Where(Function(r) r.Estado <> r.EstadoOriginal)
                    RegistrarEstadoConsolidado(conexion, tx, vista, "RAIZ", raiz.RaizId, raiz.Estado, raiz.Revision, instante)
                Next
                If resultado.Estado <> resultado.EstadoOriginal Then RegistrarEstadoConsolidado(conexion, tx, vista, "LOTE", loteId, resultado.Estado, resultado.Revision, instante)
            End Sub)
    End Function

    Private Shared Function CargarVistaConsolidacion(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String) As VistaConsolidacionImportacion
        Dim lote = BloquearLoteRecepcion(conexion, tx, contexto, loteId)
        Dim plan = CargarPlan(conexion, tx, contexto, IdOperacion(lote.PlanId), False)
        Dim vista As New VistaConsolidacionImportacion With {.Lote = lote, .Plan = plan}
        Using cmd = ComandoOperacion(conexion, tx, "SELECT * FROM ra_integracion_raiz WHERE lote_id=@lote ORDER BY raiz_id LIMIT @limite FOR UPDATE", "@lote", IdOperacion(loteId), "@limite", plan.Manifiesto.Raices.Count + 1)
            Using reader = EjecutarLecturaControl(cmd)
                While reader.Read()
                    vista.Raices.Add(LeerRaizControl(reader))
                End While
            End Using
        End Using
        Using cmd = ComandoOperacion(conexion, tx, "SELECT f.*,r.cliente_raiz_id AS cliente_raiz,r.datos_doc AS datos_raiz FROM ra_integracion_archivo f INNER JOIN ra_integracion_raiz r ON r.raiz_id=f.raiz_id WHERE r.lote_id=@lote ORDER BY f.archivo_id LIMIT @limite FOR UPDATE", "@lote", IdOperacion(loteId), "@limite", plan.Manifiesto.Archivos.Count + 1)
            Using reader = EjecutarLecturaControl(cmd)
                While reader.Read()
                    vista.Archivos.Add(LeerArchivoRecepcion(reader))
                End While
            End Using
        End Using
        'Recepciones terminales no prueban efectos documentales. Se acotan
        'creacion/almacenamiento/incorporacion confirmados y toda actividad o
        'incertidumbre; exceder el limite hace fallar la vista, sin truncarla.
        Dim maximo = plan.Manifiesto.Raices.Count + 3 * plan.Manifiesto.Archivos.Count
        Using cmd = ComandoOperacion(conexion, tx, "SELECT * FROM ra_integracion_intento WHERE lote_id=@lote AND (estado IN ('RESERVADO','EN_CURSO','INCIERTO') OR (fase<>'RECEPCION' AND estado='CONFIRMADO')) ORDER BY intento_id LIMIT @limite FOR UPDATE", "@lote", IdOperacion(loteId), "@limite", maximo + 1)
            Using reader = EjecutarLecturaControl(cmd)
                While reader.Read()
                    vista.Intentos.Add(LeerIntentoDocumental(reader))
                End While
            End Using
        End Using
        If vista.Intentos.Count > maximo Then Throw NoDisponible()
        CompletarNombresConsolidacion(conexion, tx, contexto, loteId, vista.Archivos)
        If lote.Snapshot.Configuracion.NombreListadoDocumental IsNot Nothing Then
            Dim raices = vista.Raices.ToDictionary(Function(r) r.RaizId, StringComparer.Ordinal)
            For Each archivo In vista.Archivos
                Dim raiz = raices(archivo.RaizId)
                CompletarObjetivoNombreListado(conexion, tx, lote, raiz, archivo)
                If archivo.EstadoEfecto = "COMPLETADO" Then
                    Dim pruebas = vista.Intentos.Where(Function(i) i.ArchivoId = archivo.ArchivoId AndAlso i.Fase = "ALMACENAR" AndAlso i.Estado = "CONFIRMADO").ToList()
                    If pruebas.Count <> 1 Then Throw ConflictoOperacion()
                    Dim comando = ComandoAlmacenamientoCarpetas.PrepararNombreListadoConfirmado(contexto, raiz, archivo, lote.Snapshot, pruebas(0))
                    ExigirResultadoNombreListado(conexion, tx, comando, archivo.Resultado)
                End If
            Next
        End If
        CompletarCausasConsolidacion(vista, Function(sql, p) LeerTablaConsulta(conexion, tx, sql, p), Function(intento) CargarRecuperacionDocumentoV2(conexion, tx, contexto, loteId, intento))
        Return vista
    End Function

    Friend Shared Function PersistirConsolidacion(vista As VistaConsolidacionImportacion, instante As DateTime, ejecutar As Func(Of String, Object(), Integer), evento As Action(Of ConsolidacionImportacion)) As ConsolidacionImportacion
        If ejecutar Is Nothing OrElse evento Is Nothing Then Throw SolicitudInvalida()
        Dim resultado = CoordinadorImportacionCarpetas.EvaluarConsolidacion(vista)
        Return PersistirEstadosConsolidados(resultado, instante, ejecutar, evento)
    End Function

    Private Shared Function PersistirEstadosConsolidados(resultado As ConsolidacionImportacion, instante As DateTime, ejecutar As Func(Of String, Object(), Integer), evento As Action(Of ConsolidacionImportacion)) As ConsolidacionImportacion
        Dim cambios = resultado.Raices.Where(Function(r) r.Estado <> r.EstadoOriginal).OrderBy(Function(r) IdOperacion(r.RaizId)).ToList()
        If cambios.Count = 0 AndAlso resultado.Estado = resultado.EstadoOriginal Then Return resultado
        If resultado.Revision >= UInteger.MaxValue - 1UI OrElse cambios.Any(Function(r) r.Revision >= UInteger.MaxValue - 1UI) Then Throw ConflictoOperacion()
        For Each raiz In cambios
            UnaFila(ejecutar("UPDATE ra_integracion_raiz SET estado=@estado,revision=revision+1,actualizado_utc=@ahora WHERE raiz_id=@raiz AND lote_id=@lote AND revision=@revision AND estado=@anterior", New Object() {"@estado", raiz.Estado, "@ahora", instante, "@raiz", IdOperacion(raiz.RaizId), "@lote", IdOperacion(resultado.LoteId), "@revision", raiz.Revision, "@anterior", raiz.EstadoOriginal}))
        Next
        UnaFila(ejecutar("UPDATE ra_integracion_lote SET estado=@estado,revision=revision+1,actualizado_utc=@ahora WHERE lote_id=@lote AND revision=@revision AND estado=@anterior", New Object() {"@estado", resultado.Estado, "@ahora", instante, "@lote", IdOperacion(resultado.LoteId), "@revision", resultado.Revision, "@anterior", resultado.EstadoOriginal}))
        evento(resultado)
        Return resultado
    End Function
End Class
