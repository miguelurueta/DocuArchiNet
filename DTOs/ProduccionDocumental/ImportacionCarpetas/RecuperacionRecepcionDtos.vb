Option Strict On
Imports System.Collections.Generic

'Referencias públicas; el servidor resuelve token y rutas del intento.
Public Class ConsultarRecuperacionRecepcionSolicitud
    Public Property loteId As String
    Public Property archivoId As String
    Public Property intentoId As String
End Class

Public Class RecuperarRecepcionSolicitud
    Public Property loteId As String
    Public Property archivoId As String
    Public Property intentoId As String
    Public Property revisionLoteEsperada As UInteger
    Public Property revisionArchivoEsperada As UInteger
    Public Property claveOperacion As String
    Public Property accion As String
End Class

Public Class ConsultarResultadoRecuperacionRecepcionSolicitud
    Public Property loteId As String
    Public Property archivoId As String
    Public Property claveOperacion As String
End Class

Public Class ConsultaRecuperacionRecepcionResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property intentoId As String
    Public Property revisionLote As UInteger
    Public Property revisionArchivo As UInteger
    Public Property estadoRecepcion As String
    Public Property estadoEfecto As String
    Public Property clasificacion As String = "NO_COMPROBADO"
    Public Property acciones As New List(Of String)()
    Public Property motivoCodigo As String
    Public Property mensaje As String
End Class

Public Class RecuperacionRecepcionResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property intentoId As String
    Public Property claveOperacion As String
    Public Property accion As String
    Public Property estado As String
    Public Property codigo As String
    Public Property estadoRecepcion As String
    Public Property estadoEfecto As String
    Public Property revisionLote As UInteger
    Public Property revisionArchivo As UInteger
End Class

Public Class ConsultaResultadoRecuperacionRecepcionResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property claveOperacion As String
    'Sin resultado auditado no significa que una operación no esté en vuelo.
    Public Property estado As String = "SIN_RESULTADO_CONFIRMADO"
    Public Property resultado As RecuperacionRecepcionResultado
End Class
