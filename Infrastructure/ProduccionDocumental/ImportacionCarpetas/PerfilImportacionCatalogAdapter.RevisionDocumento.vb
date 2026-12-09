Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports MySql.Data.MySqlClient

Public NotInheritable Class CapacidadRevisionDocumentoImportacion
    Public ReadOnly Property Disponible As Boolean
    Public ReadOnly Property Codigo As String
    Public ReadOnly Property Huella As String
    Friend Sub New(disponible As Boolean, codigo As String, Optional huella As String = Nothing)
        Me.Disponible = disponible : Me.Codigo = codigo : Me.Huella = huella
    End Sub
End Class

Public Partial Class PerfilImportacionCatalogAdapter
    Public Function ConsultarCapacidadRevision(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, revision As RevisionDocumentoImportacion) As CapacidadRevisionDocumentoImportacion
        If comando Is Nothing Then Throw Invalida()
        AutorizarGabineteImportacion(comando.Contexto, comando.Snapshot.Configuracion)
        Return LeerCapacidadRevision(_ra, _da, comando, datos, revision, Function(origen, sql, parametros) LeerSinCache(If(origen = "RA", _ra, _da), sql, parametros))
    End Function

    Friend Shared Function LeerCapacidadRevision(cadenaRA As String, cadenaDA As String, comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, revision As RevisionDocumentoImportacion, consultar As Func(Of String, String, Object(), DataTable)) As CapacidadRevisionDocumentoImportacion
        If comando Is Nothing OrElse consultar Is Nothing Then Throw Invalida()
        comando.ValidarDatos(datos)
        If revision Is Nothing OrElse Not revision.Completa Then Return SinCapacidadRevision("REVISION_INCOMPLETA")
        'Capacidad de metadatos, no permiso de reparación: la identidad física,
        'el diario y la exclusión del escritor todavía deben acreditarse.
        If revision.Diferencias.Any(Function(c) Not {"nombre", "nombre_indice", "segundo_nombre"}.Contains(c.Clave, StringComparer.Ordinal)) Then Return SinCapacidadRevision("DIFERENCIA_NO_REPARABLE")
        Dim ra As MySqlConnectionStringBuilder, da As MySqlConnectionStringBuilder
        Try
            ra = New MySqlConnectionStringBuilder(cadenaRA) : da = New MySqlConnectionStringBuilder(cadenaDA)
        Catch
            Return SinCapacidadRevision("ORIGEN_NO_VERIFICABLE")
        End Try
        If String.IsNullOrWhiteSpace(ra.Server) OrElse String.IsNullOrWhiteSpace(ra.Database) OrElse Not String.Equals(ra.Server.Trim(), da.Server.Trim(), StringComparison.OrdinalIgnoreCase) OrElse ra.Port <> da.Port OrElse Not String.Equals(ra.Database, da.Database, StringComparison.Ordinal) Then Return SinCapacidadRevision("ORIGEN_NO_VERIFICABLE")
        Const identidadSql As String = "SELECT DATABASE() AS base_nombre,@@hostname AS servidor,@@port AS puerto,@@server_id AS instancia"
        Dim identidadRA = consultar("RA", identidadSql, New Object() {}), identidadDA = consultar("DA", identidadSql, New Object() {})
        If Not UnaFilaRevision(identidadRA, "base_nombre", "servidor", "puerto", "instancia") OrElse Not UnaFilaRevision(identidadDA, "base_nombre", "servidor", "puerto", "instancia") Then Return SinCapacidadRevision("ORIGEN_NO_VERIFICABLE")
        For Each columna In New String() {"base_nombre", "servidor", "puerto", "instancia"}
            Dim texto = Convert.ToString(identidadRA.Rows(0)(columna), CultureInfo.InvariantCulture)
            If String.IsNullOrWhiteSpace(texto) OrElse Not String.Equals(texto, Convert.ToString(identidadDA.Rows(0)(columna), CultureInfo.InvariantCulture), StringComparison.Ordinal) Then Return SinCapacidadRevision("ORIGEN_NO_VERIFICABLE")
        Next
        If Convert.ToString(identidadRA.Rows(0)("base_nombre"), CultureInfo.InvariantCulture) <> ra.Database OrElse Convert.ToString(identidadRA.Rows(0)("puerto"), CultureInfo.InvariantCulture) <> ra.Port.ToString(CultureInfo.InvariantCulture) Then Return SinCapacidadRevision("ORIGEN_NO_VERIFICABLE")
        Dim pruebas As New List(Of Object) From {identidadRA}
        Dim tablas = New String() {"ra_integracion_lote", "ra_integracion_raiz", "ra_integracion_archivo", "ra_integracion_intento", "ra_integracion_evento", "registro_producion_documental", "ra_cert_indice_expediente", datos.GabineteNombre}
        If tablas.Distinct(StringComparer.OrdinalIgnoreCase).Count() <> tablas.Length Then Return SinCapacidadRevision("ESQUEMA_NO_VERIFICABLE")
        For Each tabla In tablas
            Dim filas = consultar("RA", "SELECT TABLE_NAME,ENGINE,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=@tabla LIMIT 2", New Object() {"@tabla", tabla})
            If Not UnaFilaRevision(filas, "TABLE_NAME", "ENGINE", "TABLE_TYPE") OrElse Not String.Equals(Convert.ToString(filas.Rows(0)("TABLE_NAME"), CultureInfo.InvariantCulture), tabla, StringComparison.OrdinalIgnoreCase) Then Return SinCapacidadRevision("ESQUEMA_NO_VERIFICABLE")
            If Convert.ToString(filas.Rows(0)("ENGINE"), CultureInfo.InvariantCulture) <> "InnoDB" OrElse Convert.ToString(filas.Rows(0)("TABLE_TYPE"), CultureInfo.InvariantCulture) <> "BASE TABLE" Then Return SinCapacidadRevision("TRANSACCION_NO_DISPONIBLE")
            pruebas.Add(filas)
        Next
        Dim columnas As New Dictionary(Of String, String())(StringComparer.Ordinal) From {
            {"nombre_indice", New String() {"ra_cert_indice_expediente", "segundo_nombre"}},
            {"segundo_nombre", New String() {"registro_producion_documental", "SEGUNDO_NOMBRE_DOCUMENTO"}},
            {"nombre", New String() {datos.GabineteNombre, "NOMBRE"}}}
        For Each par In columnas
            Dim campo = revision.Campos.SingleOrDefault(Function(c) c.Clave = par.Key)
            If campo Is Nothing Then
                If par.Key = "nombre" Then Continue For 'Columna oculta/ausente acreditada por el comparador nativo.
                Return SinCapacidadRevision("REVISION_INCOMPLETA")
            End If
            Dim filas = consultar("RA", "SELECT COLUMN_NAME,DATA_TYPE,CHARACTER_MAXIMUM_LENGTH,CHARACTER_SET_NAME,IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=@tabla AND COLUMN_NAME=@columna LIMIT 2", New Object() {"@tabla", par.Value(0), "@columna", par.Value(1)})
            If Not UnaFilaRevision(filas, "COLUMN_NAME", "DATA_TYPE", "CHARACTER_MAXIMUM_LENGTH", "CHARACTER_SET_NAME", "IS_NULLABLE") OrElse Not String.Equals(Convert.ToString(filas.Rows(0)("COLUMN_NAME"), CultureInfo.InvariantCulture), par.Value(1), StringComparison.OrdinalIgnoreCase) Then Return SinCapacidadRevision("ESQUEMA_NO_VERIFICABLE")
            Dim fila = filas.Rows(0), tipo = Convert.ToString(fila("DATA_TYPE"), CultureInfo.InvariantCulture), charset = Convert.ToString(fila("CHARACTER_SET_NAME"), CultureInfo.InvariantCulture)
            Dim longitud As Long
            If Not {"char", "varchar", "text", "tinytext", "mediumtext", "longtext"}.Contains(tipo) OrElse Not {"ascii", "latin1", "utf8"}.Contains(charset) OrElse Not Long.TryParse(Convert.ToString(fila("CHARACTER_MAXIMUM_LENGTH"), CultureInfo.InvariantCulture), NumberStyles.None, CultureInfo.InvariantCulture, longitud) OrElse longitud <= 0 Then Return SinCapacidadRevision("ESQUEMA_NO_VERIFICABLE")
            If Not {"YES", "NO"}.Contains(Convert.ToString(fila("IS_NULLABLE"), CultureInfo.InvariantCulture)) Then Return SinCapacidadRevision("ESQUEMA_NO_VERIFICABLE")
            Dim valor = campo.Esperado
            If valor Is Nothing Then
                If Convert.ToString(fila("IS_NULLABLE"), CultureInfo.InvariantCulture) <> "YES" Then Return SinCapacidadRevision("VALOR_NO_REPRESENTABLE")
            ElseIf valor.Any(Function(c) Char.IsControl(c) OrElse Char.IsSurrogate(c)) OrElse (tipo = "char" AndAlso valor.EndsWith(" ", StringComparison.Ordinal)) OrElse Not ValorCompatible(New OpcionPerfilImportacion With {.Tipo = "TEXTO", .Longitud = CInt(Math.Min(Integer.MaxValue, longitud)), .Charset = charset}, valor) Then
                Return SinCapacidadRevision("VALOR_NO_REPRESENTABLE")
            End If
            pruebas.Add(filas)
        Next
        Return New CapacidadRevisionDocumentoImportacion(True, "CAPACIDAD_DOCUMENTAL_VERIFICADA", CorreccionNombreImportacion.Huella(pruebas))
    End Function

    Private Shared Function UnaFilaRevision(filas As DataTable, ParamArray columnas As String()) As Boolean
        Return filas IsNot Nothing AndAlso filas.Rows.Count = 1 AndAlso columnas.All(Function(c) filas.Columns.Contains(c) AndAlso Not filas.Rows(0).IsNull(c))
    End Function
    Private Shared Function SinCapacidadRevision(codigo As String) As CapacidadRevisionDocumentoImportacion
        Return New CapacidadRevisionDocumentoImportacion(False, codigo)
    End Function
End Class
