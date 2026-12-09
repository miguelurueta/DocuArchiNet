Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Collections.ObjectModel
Imports System.Globalization
Imports System.Linq

'Valores privados de negocio. Sólo el recorrido autorizado de revisión puede
'proyectarlos a la interfaz; el diagnóstico técnico recibe únicamente Campo.
Public NotInheritable Class CampoRevisionDocumentoImportacion
    Public ReadOnly Property Clave As String
    Public ReadOnly Property Campo As String
    Public ReadOnly Property Actual As String
    Public ReadOnly Property Esperado As String
    Public ReadOnly Property EsDecimal As Boolean
    Public Sub New(clave As String, campo As String, actual As String, esperado As String, Optional esDecimal As Boolean = False)
        If String.IsNullOrEmpty(clave) OrElse String.IsNullOrEmpty(campo) Then Throw New ArgumentException("Campo de revisión inválido.")
        Me.Clave = clave : Me.Campo = campo : Me.Actual = actual : Me.Esperado = esperado : Me.EsDecimal = esDecimal
    End Sub

    Public ReadOnly Property Coincide As Boolean
        Get
            If Actual Is Nothing OrElse Esperado Is Nothing Then Return Actual Is Nothing AndAlso Esperado Is Nothing
            If Not EsDecimal Then Return String.Equals(Actual, Esperado, StringComparison.Ordinal)
            Dim numeroActual As Decimal, numeroEsperado As Decimal
            Dim estilo = NumberStyles.AllowLeadingSign Or NumberStyles.AllowDecimalPoint
            Return Decimal.TryParse(Actual, estilo, CultureInfo.InvariantCulture, numeroActual) AndAlso
                Decimal.TryParse(Esperado, estilo, CultureInfo.InvariantCulture, numeroEsperado) AndAlso numeroActual = numeroEsperado
        End Get
    End Property
End Class

Public NotInheritable Class RevisionDocumentoImportacion
    Public ReadOnly Property Completa As Boolean
    Public ReadOnly Property Codigo As String
    Public ReadOnly Property Campo As String
    Public ReadOnly Property Campos As ReadOnlyCollection(Of CampoRevisionDocumentoImportacion)
    Public ReadOnly Property Diferencias As ReadOnlyCollection(Of CampoRevisionDocumentoImportacion)
    Public ReadOnly Property Coincide As Boolean
        Get
            Return Completa AndAlso Diferencias.Count = 0
        End Get
    End Property

    Private Sub New(completa As Boolean, codigo As String, campo As String, campos As List(Of CampoRevisionDocumentoImportacion))
        Me.Completa = completa : Me.Codigo = codigo : Me.Campo = campo
        Me.Campos = campos.AsReadOnly()
        Me.Diferencias = campos.Where(Function(c) Not c.Coincide).ToList().AsReadOnly()
    End Sub

    Friend Shared Function Comparar(campos As IEnumerable(Of CampoRevisionDocumentoImportacion)) As RevisionDocumentoImportacion
        If campos Is Nothing Then Throw New ArgumentNullException(NameOf(campos))
        Dim copia = campos.ToList()
        If copia.Count = 0 OrElse copia.Any(Function(c) c Is Nothing) OrElse copia.Select(Function(c) c.Clave).Distinct(StringComparer.Ordinal).Count() <> copia.Count Then Throw New ArgumentException("Proyección de revisión inválida.")
        Dim primera = copia.FirstOrDefault(Function(c) Not c.Coincide)
        Return New RevisionDocumentoImportacion(True, If(primera Is Nothing, "DOCUMENTO_VERIFICADO", "VALOR_DOCUMENTAL_NO_COINCIDE"), If(primera Is Nothing, Nothing, primera.Campo), copia)
    End Function

    Friend Shared Function Incompleta(codigo As String, campo As String) As RevisionDocumentoImportacion
        Return New RevisionDocumentoImportacion(False, codigo, campo, New List(Of CampoRevisionDocumentoImportacion))
    End Function
End Class
