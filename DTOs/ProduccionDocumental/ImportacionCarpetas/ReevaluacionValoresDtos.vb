Option Strict On
Public Class ConsultarReevaluacionValoresSolicitud
    Public Property loteId As String
    Public Property archivoId As String
End Class

Public Class ReevaluarValoresArchivoSolicitud
    Inherits ConsultarReevaluacionValoresSolicitud
    Public Property revisionLoteEsperada As UInteger
    Public Property revisionArchivoEsperada As UInteger
    Public Property claveOperacion As String
End Class

Public Class ConsultarResultadoReevaluacionValoresSolicitud
    Inherits ConsultarReevaluacionValoresSolicitud
    Public Property claveOperacion As String
End Class

Public Class ConsultaReevaluacionValoresResultado
    Public Property loteId As String
    Public Property raizId As String
    Public Property archivoId As String
    Public Property revisionLote As UInteger
    Public Property revisionArchivo As UInteger
    Public Property elegible As Boolean
    Public Property motivoCodigo As String
End Class

Public Class ReevaluacionValoresArchivoResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property claveOperacion As String
    Public Property revisionLote As UInteger
    Public Property revisionArchivo As UInteger
    Public Property estado As String
    Public Property codigo As String
End Class

Public Class ConsultaResultadoReevaluacionValoresResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property claveOperacion As String
    Public Property estado As String = "SIN_RESULTADO_CONFIRMADO"
    Public Property resultado As ReevaluacionValoresArchivoResultado
End Class
