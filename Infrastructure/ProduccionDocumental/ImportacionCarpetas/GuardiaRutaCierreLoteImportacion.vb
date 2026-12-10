Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.Diagnostics
Imports MySql.Data.MySqlClient

'SYSTEM1RUT es configuración MyISAM en instalaciones legacy. Se protege con
'READ en una conexión propia sin pool, fuera de la transacción InnoDB: un
'START TRANSACTION en esa conexión liberaría el bloqueo de tabla.
Friend NotInheritable Class GuardiaRutaCierreLoteImportacion
    Implements IDisposable
    Private ReadOnly _leer As Func(Of String, Object)
    Private ReadOnly _ejecutar As Action(Of String)
    Private ReadOnly _cerrar As Action
    Private _sesion As String
    Private _cerrada As Boolean
    Private ReadOnly _reloj As Stopwatch = Stopwatch.StartNew()
    Private _ultimaComprobacion As Long = -1
    Friend Sub New(leer As Func(Of String, Object), ejecutar As Action(Of String), cerrar As Action)
        _leer = leer : _ejecutar = ejecutar : _cerrar = cerrar
        Try
            _ejecutar("SET SESSION wait_timeout=360")
            _ejecutar("LOCK TABLES `SYSTEM1RUT` READ")
            _sesion = Convert.ToString(_leer("SELECT CONNECTION_ID()"), CultureInfo.InvariantCulture)
            Dim id As ULong
            If Not ULong.TryParse(_sesion, NumberStyles.None, CultureInfo.InvariantCulture, id) OrElse id = 0 Then Throw CierreLoteImportacion.Fallo("CIERRE_RUTA_NO_BLOQUEABLE")
            Validar()
        Catch
            Dispose() : Throw CierreLoteImportacion.Fallo("CIERRE_RUTA_NO_BLOQUEABLE")
        End Try
    End Sub
    Friend Shared Function Abrir(cadena As String) As GuardiaRutaCierreLoteImportacion
        Dim b As New MySqlConnectionStringBuilder(cadena) With {.Pooling = False, .ConnectionTimeout = 5UI}
        Dim cn As New MySqlConnection(b.ConnectionString)
        Try
            cn.Open()
            Return New GuardiaRutaCierreLoteImportacion(
                Function(sql)
                    Using cmd As New MySqlCommand(sql, cn)
                        cmd.CommandTimeout = 5 : Return cmd.ExecuteScalar()
                    End Using
                End Function,
                Sub(sql)
                    Using cmd As New MySqlCommand(sql, cn)
                        cmd.CommandTimeout = 5 : cmd.ExecuteNonQuery()
                    End Using
                End Sub, Sub() cn.Dispose())
        Catch
            cn.Dispose() : Throw CierreLoteImportacion.Fallo("CIERRE_RUTA_NO_BLOQUEABLE")
        End Try
    End Function
    Friend Sub Validar()
        If _cerrada OrElse _sesion Is Nothing Then Throw CierreLoteImportacion.Fallo("CIERRE_RUTA_NO_BLOQUEABLE")
        Try
            If Convert.ToString(_leer("SELECT CONNECTION_ID()"), CultureInfo.InvariantCulture) <> _sesion Then Throw CierreLoteImportacion.Fallo("CIERRE_RUTA_NO_BLOQUEABLE")
            _ultimaComprobacion = _reloj.ElapsedMilliseconds
        Catch
            Throw CierreLoteImportacion.Fallo("CIERRE_RUTA_NO_BLOQUEABLE")
        End Try
    End Sub
    Friend Sub MantenerVigencia()
        If _cerrada Then Throw CierreLoteImportacion.Fallo("CIERRE_RUTA_NO_BLOQUEABLE")
        If _ultimaComprobacion < 0 OrElse _reloj.ElapsedMilliseconds - _ultimaComprobacion >= 250 Then Validar()
    End Sub
    Friend Function ProtegerConsulta(sql As String) As String
        Const ruta As String = "SELECT ruta_gabi FROM SYSTEM1RUT WHERE gabinete=@gabineteNombre AND tipo_rut=1 AND Est_rut=1 LIMIT 2 FOR UPDATE"
        If sql = ruta Then
            Validar()
            'El READ ya protege la tabla MyISAM; FOR UPDATE desde otra conexión
            'podría pedir un WRITE incompatible con nuestra propia guarda.
            Return sql.Substring(0, sql.Length - " FOR UPDATE".Length)
        End If
        Return sql
    End Function
    Public Sub Dispose() Implements IDisposable.Dispose
        If _cerrada Then Return
        _cerrada = True
        Try
            Try
                _ejecutar("UNLOCK TABLES")
            Catch
                'Dispose físico sin pooling también libera el bloqueo.
            End Try
        Finally
            _cerrar()
        End Try
    End Sub
End Class
