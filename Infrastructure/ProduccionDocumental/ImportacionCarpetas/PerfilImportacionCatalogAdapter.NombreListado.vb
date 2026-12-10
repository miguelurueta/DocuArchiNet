Option Strict On
Option Compare Binary
Imports System
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Partial Class PerfilImportacionCatalogAdapter
    Implements ICapacidadNombreListadoPerfil
    Implements ICapacidadNombreListadoOperativa

    Public Function ValidarNombreListadoPerfil(contexto As ContextoPerfilImportacion, configuracion As ConfiguracionPerfilImportacion, valor As String) As System.Collections.Generic.List(Of IncidenciaPerfilImportacion) Implements ICapacidadNombreListadoPerfil.ValidarNombreListadoPerfil
        If contexto Is Nothing OrElse Not contexto.PuedeAdministrar Then Throw Denegado()
        Dim copia = PerfilImportacionJson.Leer(Of ConfiguracionPerfilImportacion)(PerfilImportacionJson.Escribir(configuracion))
        If Not copia.GabineteId.HasValue Then Return New System.Collections.Generic.List(Of IncidenciaPerfilImportacion) From {New IncidenciaPerfilImportacion("NombreListadoDocumental", "CAPACIDAD_NO_DISPONIBLE", "Seleccione un gabinete autorizado antes de probar el nombre del listado.")}
        Dim errores = Validar(contexto, copia, New System.Collections.Generic.List(Of ReglaPerfilImportacion)(), False)
        If errores.Count <> 0 Then Return errores
        Return ValidarCapacidadValorNombreListado(valor)
    End Function

    Public Function ValidarNombreListadoOperativo(contexto As ContextoImportacionCarpetas, configuracion As ConfiguracionPerfilImportacion, valor As String) As System.Collections.Generic.List(Of IncidenciaPerfilImportacion) Implements ICapacidadNombreListadoOperativa.ValidarNombreListadoOperativo
        AutorizarGabineteImportacion(contexto, configuracion)
        Return ValidarCapacidadValorNombreListado(valor)
    End Function

    Private Function ValidarCapacidadValorNombreListado(valor As String) As System.Collections.Generic.List(Of IncidenciaPerfilImportacion)
        Dim errores As New System.Collections.Generic.List(Of IncidenciaPerfilImportacion)()
        Try
            LeerCapacidadNombreListado(_ra, _da, valor, Function(origen, sql, parametros) Leer(If(origen = "RA", _ra, _da), sql, parametros))
        Catch ex As PerfilImportacionException
            errores.Add(New IncidenciaPerfilImportacion("NombreListadoDocumental", ex.Codigo, ex.Message))
        End Try
        Return errores
    End Function
    Friend Sub ValidarCapacidadNombreListado(contexto As ContextoImportacionCarpetas, snapshot As SnapshotPerfilImportacionOperativa, archivo As ArchivoImportacionCarpetas)
        If snapshot Is Nothing OrElse snapshot.Configuracion Is Nothing OrElse archivo Is Nothing OrElse archivo.ObjetivoNombreListado Is Nothing Then Throw NombreListadoNoDisponible()
        Dim objetivo = archivo.ObjetivoNombreListado
        If objetivo.ArchivoId <> archivo.ArchivoId OrElse objetivo.ContextoHash <> NombreListadoDocumentalImportacion.Hash(PerfilImportacionJson.Escribir(contexto)) OrElse objetivo.SnapshotDocumentoHash <> NombreListadoDocumentalImportacion.Hash(PerfilImportacionJson.Escribir(snapshot)) Then Throw NombreListadoConflicto()
        AutorizarGabineteImportacion(contexto, snapshot.Configuracion)
        LeerCapacidadNombreListado(_ra, _da, objetivo.Valor, Function(origen, sql, parametros) LeerSinCache(If(origen = "RA", _ra, _da), sql, parametros))
    End Sub
    Friend Function AsignarNombreListado(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion, intencion As IntencionNombreListadoDocumental, autorizar As Action) As Boolean
        If autorizar Is Nothing Then Throw NombreListadoNoDisponible()
        autorizar()
        If CapacidadNombreListado(comando) <> intencion.SelloOrigen Then Throw NombreListadoNoDisponible()
        Using conexion As New MySqlConnection(_da)
            conexion.Open()
            Using tx = conexion.BeginTransaction(IsolationLevel.ReadCommitted)
                autorizar()
                AutorizarGabineteImportacion(comando.Contexto, comando.Snapshot.Configuracion)
                Dim aplicado = AplicarNombreListado(comando, datos, resultado, intencion,
                    Function(sql, parametros)
                        Using cmd As New MySqlCommand(sql, conexion, tx), adaptador As New MySqlDataAdapter(cmd)
                            cmd.CommandTimeout = 30
                            For i = 0 To parametros.Length - 1 Step 2
                                cmd.Parameters.AddWithValue(CStr(parametros(i)), If(parametros(i + 1), DBNull.Value))
                            Next
                            Dim tabla As New DataTable()
                            adaptador.Fill(tabla)
                            Return tabla
                        End Using
                    End Function,
                    Function(sql, parametros)
                        autorizar()
                        Using cmd As New MySqlCommand(sql, conexion, tx)
                            cmd.CommandTimeout = 30
                            For i = 0 To parametros.Length - 1 Step 2
                                cmd.Parameters.AddWithValue(CStr(parametros(i)), If(parametros(i + 1), DBNull.Value))
                            Next
                            Return cmd.ExecuteNonQuery()
                        End Using
                    End Function)
                autorizar()
                tx.Commit()
                Return aplicado
            End Using
        End Using
    End Function

    Friend Shared Function AplicarNombreListado(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion, intencion As IntencionNombreListadoDocumental, consultar As Func(Of String, Object(), DataTable), ejecutar As Func(Of String, Object(), Integer)) As Boolean
        If comando Is Nothing OrElse consultar Is Nothing OrElse ejecutar Is Nothing Then Throw NombreListadoNoDisponible()
        NombreListadoDocumentalImportacion.ValidarIntencion(intencion, comando, resultado)
        comando.ValidarDatos(datos)
        Dim parametros As Object() = {"@documento", resultado.DocumentoId, "@inventario", resultado.InventarioId, "@empresa", comando.Contexto.AmbitoRef, "@usuario", comando.Contexto.UsuarioRef, "@expediente", comando.Raiz.IdentidadExpediente.ExpedienteId, "@gabinete", comando.Snapshot.Configuracion.GabineteId.Value, "@nombreGabinete", datos.GabineteNombre}
        Dim sql = "SELECT CONVERT(r.SEGUNDO_NOMBRE_DOCUMENTO USING utf8) AS nombre FROM registro_producion_documental r INNER JOIN `" & datos.GabineteNombre & "` g ON g.ID=r.ID_DOCUMENTO_DOCUARCHI_ALMACEN AND g.ID_INVENTARIO_DOCUMENTAL=r.ID_REGISTRO_PRODUCION_DOCUMENTAL INNER JOIN system1 s ON s.NOMBRE=r.NOMBRE_GABINETE AND s.id_gabinete=@gabinete INNER JOIN ra_cert_indice_expediente i ON i.registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=r.ID_REGISTRO_PRODUCION_DOCUMENTAL AND i.expediente_archivo_ID_EXPEDIENTE=@expediente WHERE r.ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario AND r.ID_DOCUMENTO_DOCUARCHI_ALMACEN=@documento AND r.ID_EMPRESA_DOCUMENTO=@empresa AND r.ID_USUARIO_GESTION=@usuario AND g.ID_USUARIO_GESTION=@usuario AND g.ID_EXPEDIENTE=@expediente AND r.EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=@expediente AND r.NOMBRE_GABINETE=@nombreGabinete LIMIT 2 FOR UPDATE"
        Dim filas = consultar(sql, parametros)
        If filas Is Nothing OrElse filas.Rows.Count = 0 Then Throw NombreListadoConflicto("NOMBRE_LISTADO_FILA_AUSENTE")
        If filas.Rows.Count <> 1 Then Throw NombreListadoConflicto("NOMBRE_LISTADO_FILA_DUPLICADA")
        If Not filas.Columns.Contains("nombre") OrElse filas.Rows(0).IsNull("nombre") Then Throw NombreListadoConflicto("NOMBRE_LISTADO_LECTURA_NO_COINCIDE")
        Dim actual = Convert.ToString(filas.Rows(0)("nombre"), CultureInfo.InvariantCulture)
        If String.Equals(actual, comando.NombreListadoDocumental, StringComparison.Ordinal) Then Return False
        If Not String.Equals(actual, intencion.Anterior, StringComparison.Ordinal) Then Throw NombreListadoConflicto("NOMBRE_LISTADO_ANTERIOR_CAMBIADO")
        Dim argumentos = parametros.Concat(New Object() {"@anterior", intencion.Anterior, "@objetivo", comando.NombreListadoDocumental}).ToArray()
        Dim relaciones = " AND EXISTS(SELECT 1 FROM `" & datos.GabineteNombre & "` g INNER JOIN system1 s ON s.NOMBRE=@nombreGabinete AND s.id_gabinete=@gabinete INNER JOIN ra_cert_indice_expediente i ON i.registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario AND i.expediente_archivo_ID_EXPEDIENTE=@expediente WHERE g.ID=@documento AND g.ID_INVENTARIO_DOCUMENTAL=@inventario AND g.ID_EXPEDIENTE=@expediente AND g.ID_USUARIO_GESTION=@usuario)"
        'Comparar bytes de la misma codificacion: latin1 y utf8 representan
        'la misma tilde con bytes distintos. Mantener igualdad exacta, incluidos
        'mayusculas, acentos y espacios; no usar la collation de la columna.
        If ejecutar("UPDATE registro_producion_documental SET SEGUNDO_NOMBRE_DOCUMENTO=@objetivo WHERE ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario AND ID_DOCUMENTO_DOCUARCHI_ALMACEN=@documento AND ID_EMPRESA_DOCUMENTO=@empresa AND ID_USUARIO_GESTION=@usuario AND EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=@expediente AND NOMBRE_GABINETE=@nombreGabinete AND CAST(CONVERT(SEGUNDO_NOMBRE_DOCUMENTO USING utf8) AS BINARY)=CAST(CONVERT(@anterior USING utf8) AS BINARY)" & relaciones, argumentos) <> 1 Then Throw NombreListadoConflicto("NOMBRE_LISTADO_ACTUALIZACION_RECHAZADA")
        filas = consultar(sql, parametros)
        If filas Is Nothing OrElse filas.Rows.Count <> 1 OrElse filas.Rows(0).IsNull("nombre") OrElse Not String.Equals(Convert.ToString(filas.Rows(0)("nombre"), CultureInfo.InvariantCulture), comando.NombreListadoDocumental, StringComparison.Ordinal) Then Throw NombreListadoConflicto("NOMBRE_LISTADO_LECTURA_NO_COINCIDE")
        Return True
    End Function

    Private Shared Function NombreListadoConflicto(Optional motivo As String = "NOMBRE_LISTADO_NO_CONFIRMADO") As PerfilImportacionException
        'DIAG-IC-25: subcausa cerrada; codigo principal y CAS conservados.
        Dim fallo = DirectCast(DiagnosticoOperacionImportacion.Fallo("CONFLICTO_REVISION", "almacenamiento", "NOMBRE_LISTADO_NO_CONFIRMADO"), ConfiguracionPerfilImportacionException)
        If motivo <> "NOMBRE_LISTADO_NO_CONFIRMADO" Then fallo.Incidencias.Add(DiagnosticoOperacionImportacion.Incidencia("DOCUMENTO:NOMBRE_LISTADO", motivo))
        Return fallo
    End Function
    Friend Function CapacidadNombreListado(comando As ComandoAlmacenamientoCarpetas) As String
        If comando Is Nothing OrElse comando.NombreListadoDocumental Is Nothing Then Throw NombreListadoNoDisponible()
        AutorizarGabineteImportacion(comando.Contexto, comando.Snapshot.Configuracion)
        Return LeerCapacidadNombreListado(_ra, _da, comando.NombreListadoDocumental, Function(origen, sql, parametros) LeerSinCache(If(origen = "RA", _ra, _da), sql, parametros))
    End Function

    Friend Shared Function LeerCapacidadNombreListado(cadenaRA As String, cadenaDA As String, valor As String, consultar As Func(Of String, String, Object(), DataTable)) As String
        If consultar Is Nothing OrElse String.IsNullOrWhiteSpace(valor) OrElse valor.Any(Function(c) Char.IsControl(c) OrElse Char.IsSurrogate(c)) Then Throw NombreListadoInvalido()
        Dim ra As MySqlConnectionStringBuilder, da As MySqlConnectionStringBuilder
        Try
            ra = New MySqlConnectionStringBuilder(cadenaRA) : da = New MySqlConnectionStringBuilder(cadenaDA)
        Catch
            Throw NombreListadoNoDisponible()
        End Try
        If String.IsNullOrWhiteSpace(ra.Server) OrElse String.IsNullOrWhiteSpace(ra.Database) OrElse Not String.Equals(ra.Server.Trim(), da.Server.Trim(), StringComparison.OrdinalIgnoreCase) OrElse ra.Port <> da.Port OrElse Not String.Equals(ra.Database, da.Database, StringComparison.Ordinal) Then Throw NombreListadoNoDisponible()
        Const identidadSql As String = "SELECT DATABASE() AS base_nombre,@@hostname AS servidor,@@port AS puerto,@@server_id AS instancia"
        Dim identidadRA = consultar("RA", identidadSql, New Object() {}), identidadDA = consultar("DA", identidadSql, New Object() {})
        If identidadRA Is Nothing OrElse identidadDA Is Nothing OrElse identidadRA.Rows.Count <> 1 OrElse identidadDA.Rows.Count <> 1 Then Throw NombreListadoNoDisponible()
        Dim a = identidadRA.Rows(0), b = identidadDA.Rows(0)
        For Each columna In New String() {"base_nombre", "servidor", "puerto", "instancia"}
            If Not identidadRA.Columns.Contains(columna) OrElse Not identidadDA.Columns.Contains(columna) OrElse a.IsNull(columna) OrElse b.IsNull(columna) Then Throw NombreListadoNoDisponible()
            Dim texto = Convert.ToString(a(columna), CultureInfo.InvariantCulture)
            If String.IsNullOrWhiteSpace(texto) OrElse Not String.Equals(texto, Convert.ToString(b(columna), CultureInfo.InvariantCulture), StringComparison.Ordinal) Then Throw NombreListadoNoDisponible()
        Next
        If Convert.ToString(a("base_nombre"), CultureInfo.InvariantCulture) <> ra.Database OrElse Convert.ToString(a("puerto"), CultureInfo.InvariantCulture) <> ra.Port.ToString(CultureInfo.InvariantCulture) Then Throw NombreListadoNoDisponible()
        Dim metadatos = consultar("DA", "SELECT c.DATA_TYPE,c.CHARACTER_MAXIMUM_LENGTH,c.CHARACTER_SET_NAME,t.ENGINE,t.TABLE_TYPE FROM information_schema.COLUMNS c INNER JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME='registro_producion_documental' AND c.COLUMN_NAME='SEGUNDO_NOMBRE_DOCUMENTO' LIMIT 2", New Object() {})
        If metadatos Is Nothing OrElse metadatos.Rows.Count <> 1 Then Throw NombreListadoNoDisponible()
        For Each columna In New String() {"DATA_TYPE", "CHARACTER_MAXIMUM_LENGTH", "CHARACTER_SET_NAME", "ENGINE", "TABLE_TYPE"}
            If Not metadatos.Columns.Contains(columna) OrElse metadatos.Rows(0).IsNull(columna) Then Throw NombreListadoNoDisponible()
        Next
        Dim fila = metadatos.Rows(0), tipo = Convert.ToString(fila("DATA_TYPE"), CultureInfo.InvariantCulture), charset = Convert.ToString(fila("CHARACTER_SET_NAME"), CultureInfo.InvariantCulture)
        Dim longitud As Long
        If Convert.ToString(fila("ENGINE"), CultureInfo.InvariantCulture) <> "InnoDB" OrElse Convert.ToString(fila("TABLE_TYPE"), CultureInfo.InvariantCulture) <> "BASE TABLE" OrElse Not {"char", "varchar", "text", "tinytext", "mediumtext", "longtext"}.Contains(tipo) OrElse Not {"ascii", "latin1", "utf8"}.Contains(charset) OrElse Not Long.TryParse(Convert.ToString(fila("CHARACTER_MAXIMUM_LENGTH"), CultureInfo.InvariantCulture), NumberStyles.None, CultureInfo.InvariantCulture, longitud) OrElse longitud <= 0 Then Throw NombreListadoNoDisponible()
        'CHAR elimina espacios finales al leer en MySQL 5.1: no puede acreditar
        'el valor exacto solicitado. VARCHAR/TEXT conservan ese contrato.
        If tipo = "char" AndAlso valor.EndsWith(" ", StringComparison.Ordinal) Then Throw NombreListadoInvalido()
        If Not ValorCompatible(New OpcionPerfilImportacion With {.Tipo = "TEXTO", .Longitud = CInt(Math.Min(Integer.MaxValue, longitud)), .Charset = charset, .Requerida = True}, valor) Then Throw NombreListadoInvalido()
        Return NombreListadoDocumentalImportacion.Hash(PerfilImportacionJson.Escribir(New With {.base = Convert.ToString(a("base_nombre"), CultureInfo.InvariantCulture), .servidor = Convert.ToString(a("servidor"), CultureInfo.InvariantCulture), .puerto = Convert.ToString(a("puerto"), CultureInfo.InvariantCulture), .instancia = Convert.ToString(a("instancia"), CultureInfo.InvariantCulture), .tabla = "registro_producion_documental", .columna = "SEGUNDO_NOMBRE_DOCUMENTO", .tipo = tipo, .longitud = longitud, .charset = charset, .valor = valor}))
    End Function

    Private Shared Function NombreListadoNoDisponible() As PerfilImportacionException
        Return New PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE", "No se pudo acreditar el destino del nombre del listado documental.")
    End Function
    Private Shared Function NombreListadoInvalido() As PerfilImportacionException
        Return New PerfilImportacionException("NOMBRE_LISTADO_INVALIDO", "El nombre del listado documental no es compatible con su destino.")
    End Function
End Class
