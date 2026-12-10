Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Linq

'Sólo vive dentro de UNA transacción SERIALIZABLE. Los documentos/intentos,
'lecturas con locks explícitos y parámetros de recurso nunca se reutilizan.
'Catálogos/esquemas compartidos se vuelven a leer antes de persistir estados.
Friend NotInheritable Class LecturasCierreLoteImportacion
    Private NotInheritable Class Lectura
        Friend Sql As String
        Friend Parametros As Object()
        Friend Datos As DataTable
        Friend Huella As String
    End Class
    Private ReadOnly _consultar As Func(Of String, Object(), DataTable)
    Private ReadOnly _entradas As New Dictionary(Of String, Lectura)(StringComparer.Ordinal)
    Friend Sub New(consultar As Func(Of String, Object(), DataTable))
        If consultar Is Nothing Then Throw New ArgumentNullException("consultar")
        _consultar = consultar
    End Sub
    Friend Function Leer(sql As String, parametros As Object()) As DataTable
        If sql Is Nothing OrElse Not sql.StartsWith("SELECT ", StringComparison.Ordinal) OrElse parametros Is Nothing OrElse parametros.Length Mod 2 <> 0 Then Throw CierreLoteImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim reutilizable = sql.IndexOf("FOR UPDATE", StringComparison.OrdinalIgnoreCase) < 0 AndAlso sql.IndexOf("LOCK IN SHARE MODE", StringComparison.OrdinalIgnoreCase) < 0
        For indice = 0 To parametros.Length - 1 Step 2
            Dim nombre = TryCast(parametros(indice), String)
            If nombre Is Nothing Then Throw CierreLoteImportacion.Fallo("SOLICITUD_INVALIDA")
            If {"@documento", "@inventario", "@archivo", "@intento", "@lote"}.Contains(nombre, StringComparer.OrdinalIgnoreCase) Then reutilizable = False
        Next
        If Not reutilizable Then Return _consultar(sql, parametros)
        Dim clave = CorreccionNombreImportacion.Huella(New With {.sql = sql, .parametros = parametros})
        Dim entrada As Lectura = Nothing
        If _entradas.TryGetValue(clave, entrada) Then Return entrada.Datos.Copy()
        Dim datos = _consultar(sql, parametros)
        If datos Is Nothing Then Throw CierreLoteImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE")
        If _entradas.Count < 512 Then
            _entradas.Add(clave, New Lectura With {.Sql = sql, .Parametros = DirectCast(parametros.Clone(), Object()), .Datos = datos.Copy(), .Huella = Huella(datos)})
        End If
        Return datos
    End Function
    Friend Sub Revalidar()
        For Each entrada In _entradas.Values
            Dim actual = _consultar(entrada.Sql, entrada.Parametros)
            If actual Is Nothing OrElse Huella(actual) <> entrada.Huella Then Throw CierreLoteImportacion.Fallo("CONFLICTO_REVISION")
        Next
    End Sub
    Private Shared Function Huella(tabla As DataTable) As String
        Return CorreccionNombreImportacion.Huella(New With {
            .columnas = tabla.Columns.Cast(Of DataColumn)().Select(Function(c) New With {.nombre = c.ColumnName, .tipo = c.DataType.FullName}).ToArray(),
            .filas = tabla.Rows.Cast(Of DataRow)().Select(Function(f) f.ItemArray).ToArray()})
    End Function
End Class
