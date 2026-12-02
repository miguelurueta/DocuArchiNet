Option Strict On
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports System.Security.Cryptography
Imports System.Text
Imports System.Text.RegularExpressions
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Implements IDiagnosticoImportacionRepository

    Private Function ConexionDiagnostico() As MySqlConnection
        'Conexion propia, nunca enlistada en la transaccion documental.
        Dim builder As New MySqlConnectionStringBuilder(_conexion) With {.ConnectionTimeout = 2UI, .DefaultCommandTimeout = 2UI, .AutoEnlist = False}
        Return New MySqlConnection(builder.ConnectionString)
    End Function

    Private Shared Function TablaDiagnostico(conexion As MySqlConnection, sql As String, parametros As Object(), Optional tx As MySqlTransaction = Nothing) As DataTable
        Using cmd As New MySqlCommand(sql, conexion, tx)
            cmd.CommandTimeout = 2
            For i = 0 To parametros.Length - 1 Step 2
                cmd.Parameters.AddWithValue(CStr(parametros(i)), If(parametros(i + 1), DBNull.Value))
            Next
            Using reader = cmd.ExecuteReader()
                Dim tabla As New DataTable() : tabla.Load(reader) : Return tabla
            End Using
        End Using
    End Function

    Friend Shared Function ValidarEsquemaDiagnostico(columnas As DataTable, indices As DataTable) As Boolean
        If columnas Is Nothing OrElse indices Is Nothing OrElse columnas.Rows.Count <> 17 OrElse indices.Rows.Count <> 15 Then Return False
        Dim definiciones = {"diagnostico_id:int:NO", "operacion_ref:char(32):NO", "ambito_ref:varchar(128):NO", "usuario_ref:varchar(128):NO", "nivel_ref:varchar(128):NO", "sello_destino:binary(32):NO", "plan_id:int:YES", "lote_id:int:YES", "raiz_id:int:YES", "archivo_id:int:YES", "intento_id:int:YES", "fase:varchar(40):NO", "codigo_publico:varchar(64):NO", "clasificacion:varchar(40):NO", "certeza:varchar(40):NO", "ocurrido_utc:datetime:NO", "diagnostico_doc:text:NO"}
        For Each definicion In definiciones
            Dim p = definicion.Split(":"c), filas = columnas.Rows.Cast(Of DataRow)().Where(Function(r) CStr(r("COLUMN_NAME")) = p(0)).ToArray()
            If filas.Length <> 1 Then Return False
            Dim fila = filas(0), tipo = CStr(fila("COLUMN_TYPE")).ToLowerInvariant()
            If CStr(fila("ENGINE")) <> "InnoDB" OrElse CStr(fila("TABLE_COLLATION")) <> "ascii_bin" OrElse Convert.ToInt32(fila("FK_COUNT"), CultureInfo.InvariantCulture) <> 0 OrElse CStr(fila("IS_NULLABLE")) <> p(2) Then Return False
            If p(1) = "int" Then
                If Not Regex.IsMatch(tipo, "\Aint(?:\(\d+\))? unsigned\z") Then Return False
            ElseIf tipo <> p(1) Then
                Return False
            End If
            If (p(1).StartsWith("varchar", StringComparison.Ordinal) OrElse p(1).StartsWith("char(", StringComparison.Ordinal) OrElse p(1) = "text") AndAlso Convert.ToString(fila("COLLATION_NAME"), CultureInfo.InvariantCulture) <> "ascii_bin" Then Return False
            If Convert.ToString(fila("EXTRA"), CultureInfo.InvariantCulture) <> If(p(0) = "diagnostico_id", "auto_increment", "") Then Return False
        Next
        For Each contrato In {"PRIMARY:0:diagnostico_id", "uq_diagnostico_operacion:0:operacion_ref", "ix_diagnostico_contexto:1:ambito_ref,usuario_ref,nivel_ref,diagnostico_id", "ix_diagnostico_lote:1:ambito_ref,usuario_ref,lote_id,diagnostico_id", "ix_diagnostico_recurso:1:lote_id,archivo_id,diagnostico_id", "ix_diagnostico_plan:1:plan_id,diagnostico_id"}
            Dim p = contrato.Split(":"c), filas = indices.Rows.Cast(Of DataRow)().Where(Function(r) CStr(r("INDEX_NAME")) = p(0)).OrderBy(Function(r) Convert.ToInt32(r("SEQ_IN_INDEX"), CultureInfo.InvariantCulture)).ToArray()
            If String.Join(",", filas.Select(Function(r) CStr(r("COLUMN_NAME")))) <> p(2) OrElse filas.Any(Function(r) Convert.ToString(r("NON_UNIQUE"), CultureInfo.InvariantCulture) <> p(1) OrElse Not r.IsNull("SUB_PART")) Then Return False
        Next
        Return True
    End Function

    Private Shared Function CapacidadDiagnostico(conexion As MySqlConnection) As Boolean
        Dim columnas = TablaDiagnostico(conexion, "SELECT c.COLUMN_NAME,c.COLUMN_TYPE,c.IS_NULLABLE,c.COLLATION_NAME,c.EXTRA,t.ENGINE,t.TABLE_COLLATION,(SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE k WHERE k.TABLE_SCHEMA=DATABASE() AND k.TABLE_NAME='ra_integracion_diagnostico' AND k.REFERENCED_TABLE_NAME IS NOT NULL) AS FK_COUNT FROM information_schema.COLUMNS c INNER JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME='ra_integracion_diagnostico'", New Object() {})
        Dim indices = TablaDiagnostico(conexion, "SELECT INDEX_NAME,NON_UNIQUE,SEQ_IN_INDEX,COLUMN_NAME,SUB_PART FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='ra_integracion_diagnostico'", New Object() {})
        Return ValidarEsquemaDiagnostico(columnas, indices)
    End Function

    Private Shared Function ParametrosDiagnostico(contexto As ContextoImportacionCarpetas) As List(Of Object)
        AutorizarOperacion(contexto)
        If Not ValidadorPerfilImportacion.ReferenciaValida(contexto.NivelRef) OrElse String.IsNullOrEmpty(contexto.SelloDestino) Then Throw AccesoDenegado()
        Dim sello As Byte()
        Using sha = SHA256.Create()
            sello = sha.ComputeHash(Encoding.UTF8.GetBytes(contexto.SelloDestino))
        End Using
        Return New List(Of Object) From {"@empresa", contexto.AmbitoRef, "@usuario", contexto.UsuarioRef, "@nivel", contexto.NivelRef, "@sello", sello}
    End Function

    'Solo confirma pertenencia. Nunca bloquea, reserva o modifica el recurso.
    Private Shared Function VinculosDiagnostico(conexion As MySqlConnection, contexto As ContextoImportacionCarpetas, o As DiagnosticoPublicoImportacion, Optional tx As MySqlTransaction = Nothing) As Boolean
        Dim parametros = ParametrosDiagnostico(contexto)
        Dim sql = SqlVinculosDiagnostico(o, parametros)
        If sql Is Nothing Then Return False
        Return TablaDiagnostico(conexion, sql, parametros.ToArray(), tx).Rows.Count = 1
    End Function

    Friend Shared Function SqlVinculosDiagnostico(o As DiagnosticoPublicoImportacion, parametros As List(Of Object)) As String
        Dim condiciones As New List(Of String) From {"1=1"}
        If o.loteId IsNot Nothing Then
            parametros.AddRange({"@lote", IdOperacion(o.loteId)})
            condiciones.Add("EXISTS(SELECT 1 FROM ra_integracion_lote l WHERE l.lote_id=@lote AND l.ambito_ref=@empresa AND l.solicitante_ref=@usuario AND l.nivel_ref=@nivel)")
        End If
        If o.planId IsNot Nothing Then
            parametros.AddRange({"@plan", IdOperacion(o.planId)})
            condiciones.Add("EXISTS(SELECT 1 FROM ra_integracion_plan p WHERE p.plan_id=@plan AND p.ambito_ref=@empresa AND p.usuario_ref=@usuario AND p.nivel_ref=@nivel)")
            If o.loteId IsNot Nothing Then condiciones.Add("EXISTS(SELECT 1 FROM ra_integracion_lote WHERE lote_id=@lote AND plan_id=@plan)")
        End If
        For Each referencia In New String() {"raiz", "archivo", "intento"}
            Dim id = If(referencia = "raiz", o.raizId, If(referencia = "archivo", o.archivoId, o.intentoId))
            If id Is Nothing Then Continue For
            If o.loteId Is Nothing Then Return Nothing
            parametros.AddRange({"@" & referencia, IdOperacion(id)})
            Select Case referencia
                Case "raiz"
                    condiciones.Add("EXISTS(SELECT 1 FROM ra_integracion_raiz r WHERE r.raiz_id=@raiz AND r.lote_id=@lote)")
                Case "archivo"
                    'El archivo pertenece al lote mediante su raiz; no tiene columna lote_id.
                    Dim extra = If(o.raizId IsNot Nothing, " AND r.raiz_id=@raiz", "")
                    condiciones.Add("EXISTS(SELECT 1 FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE a.archivo_id=@archivo AND r.lote_id=@lote" & extra & ")")
                Case "intento"
                    Dim extra = If(o.archivoId IsNot Nothing, " AND i.archivo_id=@archivo", "") & If(o.raizId IsNot Nothing, " AND i.raiz_id=@raiz", "")
                    condiciones.Add("EXISTS(SELECT 1 FROM ra_integracion_intento i WHERE i.intento_id=@intento AND i.lote_id=@lote" & extra & ")")
            End Select
        Next
        Return "SELECT 1 AS autorizado FROM DUAL WHERE " & String.Join(" AND ", condiciones)
    End Function

    Public Function GuardarDiagnostico(registro As RegistroDiagnosticoImportacion) As String Implements IDiagnosticoImportacionRepository.GuardarDiagnostico
        If registro Is Nothing OrElse registro.Contexto Is Nothing Then Return "NO_VINCULABLE"
        Dim o = DiagnosticoOperacionImportacion.ProyectarDiagnostico(registro.Observacion)
        Using conexion = ConexionDiagnostico()
            conexion.Open()
            If Not CapacidadDiagnostico(conexion) Then Return "NO_DISPONIBLE"
            If Not VinculosDiagnostico(conexion, registro.Contexto, o) Then Return "NO_VINCULABLE"
            Dim parametros = ParametrosDiagnostico(registro.Contexto)
            parametros.AddRange({"@operacion", o.operacionId, "@plan", IdNuloDiagnostico(o.planId), "@lote", IdNuloDiagnostico(o.loteId), "@raiz", IdNuloDiagnostico(o.raizId), "@archivo", IdNuloDiagnostico(o.archivoId), "@intento", IdNuloDiagnostico(o.intentoId), "@fase", o.fase, "@codigo", o.codigo, "@clase", o.clasificacion, "@certeza", o.certezaObservada, "@fecha", DateTime.ParseExact(o.ocurridoUtc, "yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture), "@doc", PerfilImportacionJson.Escribir(o)})
            Using tx = conexion.BeginTransaction(IsolationLevel.ReadCommitted)
                Try
                    Using cmd As New MySqlCommand("INSERT INTO ra_integracion_diagnostico(operacion_ref,ambito_ref,usuario_ref,nivel_ref,sello_destino,plan_id,lote_id,raiz_id,archivo_id,intento_id,fase,codigo_publico,clasificacion,certeza,ocurrido_utc,diagnostico_doc) VALUES(@operacion,@empresa,@usuario,@nivel,@sello,@plan,@lote,@raiz,@archivo,@intento,@fase,@codigo,@clase,@certeza,@fecha,@doc)", conexion, tx)
                        cmd.CommandTimeout = 2
                        For i = 0 To parametros.Count - 1 Step 2
                            cmd.Parameters.AddWithValue(CStr(parametros(i)), If(parametros(i + 1), DBNull.Value))
                        Next
                        If cmd.ExecuteNonQuery() <> 1 Then Throw New InvalidOperationException("Registro no confirmado")
                    End Using
                    tx.Commit()
                    Return "REGISTRADO"
                Catch ex As MySqlException When ex.Number = 1062
                    tx.Rollback()
                    'La repeticion solo se acepta si el documento y su autoridad son identicos.
                    Dim filas = TablaDiagnostico(conexion, "SELECT diagnostico_doc FROM ra_integracion_diagnostico WHERE operacion_ref=@operacion AND ambito_ref=@empresa AND usuario_ref=@usuario AND nivel_ref=@nivel AND sello_destino=@sello LIMIT 2", parametros.ToArray())
                    Return If(filas.Rows.Count = 1 AndAlso CStr(filas.Rows(0)(0)) = PerfilImportacionJson.Escribir(o), "REGISTRADO", "NO_CONFIRMADO")
                End Try
            End Using
        End Using
    End Function

    Private Shared Function IdNuloDiagnostico(id As String) As Object
        Return If(id Is Nothing, CType(DBNull.Value, Object), IdOperacion(id))
    End Function

    Friend Shared Function PredicadoConsultaDiagnostico(contexto As ContextoImportacionCarpetas, filtro As ConsultarDiagnosticosImportacionSolicitud, parametros As List(Of Object)) As String
        Dim condiciones As New List(Of String) From {"d.ambito_ref=@empresa", "d.usuario_ref=@usuario", "d.nivel_ref=@nivel", "d.sello_destino=@sello",
            "(d.lote_id IS NULL OR EXISTS(SELECT 1 FROM ra_integracion_lote l WHERE l.lote_id=d.lote_id AND l.ambito_ref=@empresa AND l.solicitante_ref=@usuario AND l.nivel_ref=@nivel))",
            "(d.plan_id IS NULL OR EXISTS(SELECT 1 FROM ra_integracion_plan p WHERE p.plan_id=d.plan_id AND p.ambito_ref=@empresa AND p.usuario_ref=@usuario AND p.nivel_ref=@nivel))"}
        If filtro.loteId IsNot Nothing Then
            condiciones.Add("d.lote_id=@lote") : parametros.AddRange({"@lote", IdOperacion(filtro.loteId)})
        End If
        If filtro.planId IsNot Nothing Then
            condiciones.Add("d.plan_id=@plan") : parametros.AddRange({"@plan", IdOperacion(filtro.planId)})
        End If
        If filtro.loteId Is Nothing AndAlso filtro.planId Is Nothing Then condiciones.Add("d.lote_id IS NULL AND d.plan_id IS NULL")
        If filtro.recursoId IsNot Nothing Then
            condiciones.Add(If(filtro.tipoRecurso = "ARCHIVO", "d.archivo_id=@recurso", "d.raiz_id=@recurso")) : parametros.AddRange({"@recurso", IdOperacion(filtro.recursoId)})
        End If
        If filtro.operacionId IsNot Nothing Then
            condiciones.Add("d.operacion_ref=@operacion") : parametros.AddRange({"@operacion", filtro.operacionId})
        End If
        Return String.Join(" AND ", condiciones)
    End Function

    Public Function ConsultarDiagnosticos(contexto As ContextoImportacionCarpetas, filtro As ConsultarDiagnosticosImportacionSolicitud) As PaginaDiagnosticosImportacion Implements IDiagnosticoImportacionRepository.ConsultarDiagnosticos
        ServicioConsultaImportacion.ValidarConsultaDiagnostico(filtro)
        Dim salida As New PaginaDiagnosticosImportacion()
        Using conexion = ConexionDiagnostico()
            conexion.Open()
            If Not CapacidadDiagnostico(conexion) Then Return salida
            Dim referencia As New DiagnosticoPublicoImportacion With {.loteId = filtro.loteId, .planId = filtro.planId, .archivoId = If(filtro.tipoRecurso = "ARCHIVO", filtro.recursoId, Nothing), .raizId = If(filtro.tipoRecurso = "RAIZ", filtro.recursoId, Nothing)}
            If Not VinculosDiagnostico(conexion, contexto, referencia) Then Throw AccesoDenegado()
            Dim parametros = ParametrosDiagnostico(contexto), condicion = PredicadoConsultaDiagnostico(contexto, filtro, parametros)
            salida.disponible = True : salida.hastaId = filtro.hastaId
            If salida.hastaId Is Nothing Then
                Dim superior = TablaDiagnostico(conexion, "SELECT MAX(d.diagnostico_id) FROM ra_integracion_diagnostico d WHERE " & condicion, parametros.ToArray())
                If superior.Rows.Count <> 1 OrElse superior.Rows(0).IsNull(0) Then Return salida
                salida.hastaId = Convert.ToString(superior.Rows(0)(0), CultureInfo.InvariantCulture)
            End If
            condicion &= " AND d.diagnostico_id<=@hasta" : parametros.AddRange({"@hasta", IdOperacion(salida.hastaId)})
            If filtro.antesDeId IsNot Nothing Then
                condicion &= " AND d.diagnostico_id<@antes" : parametros.AddRange({"@antes", IdOperacion(filtro.antesDeId)})
            End If
            parametros.AddRange({"@limite", filtro.tamanoPagina + 1})
            Dim filas = TablaDiagnostico(conexion, "SELECT d.diagnostico_id,d.operacion_ref,d.plan_id,d.lote_id,d.raiz_id,d.archivo_id,d.intento_id,d.diagnostico_doc FROM ra_integracion_diagnostico d WHERE " & condicion & " ORDER BY d.diagnostico_id DESC LIMIT @limite", parametros.ToArray())
            For Each fila In filas.Rows.Cast(Of DataRow)().Take(filtro.tamanoPagina)
                Dim documento = CStr(fila("diagnostico_doc"))
                If documento.Length > DiagnosticoOperacionImportacion.MaximoDocumentoDiagnostico Then Throw NoDisponible()
                Dim o = DiagnosticoOperacionImportacion.ProyectarDiagnostico(PerfilImportacionJson.Leer(Of DiagnosticoPublicoImportacion)(documento))
                If o.operacionId <> CStr(fila("operacion_ref")) Then Throw NoDisponible()
                For Each campo In {"planId", "loteId", "raizId", "archivoId", "intentoId"}
                    Dim valor = GetType(DiagnosticoPublicoImportacion).GetProperty(campo).GetValue(o, Nothing)
                    Dim columna = campo.Replace("Id", "_id")
                    If Convert.ToString(valor, CultureInfo.InvariantCulture) <> Convert.ToString(fila(columna), CultureInfo.InvariantCulture) Then Throw NoDisponible()
                Next
                o.diagnosticoId = Convert.ToString(fila("diagnostico_id"), CultureInfo.InvariantCulture) : salida.elementos.Add(o)
            Next
            If filas.Rows.Count > filtro.tamanoPagina Then salida.siguienteCursor = salida.elementos.Last().diagnosticoId
        End Using
        Return salida
    End Function
End Class
