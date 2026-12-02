Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq

'Sin sesión, disco, consultas ni mutaciones de configuración.
Public NotInheritable Class ResolvedorNombreListadoDocumental
    Private Sub New()
    End Sub

    Public Shared Function Validar(configuracion As ConfiguracionNombreListadoDocumental) As List(Of IncidenciaPerfilImportacion)
        Dim errores As New List(Of IncidenciaPerfilImportacion)()
        If configuracion Is Nothing Then Return errores
        Dim valida As Boolean
        If configuracion.Modo = "COMPLETO" Then
            valida = configuracion.Separador Is Nothing AndAlso (configuracion.Posiciones Is Nothing OrElse configuracion.Posiciones.Count = 0)
        ElseIf configuracion.Modo = "SEGMENTOS" Then
            valida = Not String.IsNullOrEmpty(configuracion.Separador) AndAlso configuracion.Separador.Length <= 16 AndAlso
                Not configuracion.Separador.Any(Function(c) Char.IsControl(c) OrElse Char.IsSurrogate(c)) AndAlso
                configuracion.Posiciones IsNot Nothing AndAlso configuracion.Posiciones.Count >= 1 AndAlso configuracion.Posiciones.Count <= 128 AndAlso
                configuracion.Posiciones.All(Function(p) p >= 0 AndAlso p < 128) AndAlso configuracion.Posiciones.Distinct().Count() = configuracion.Posiciones.Count
        End If
        If Not valida Then errores.Add(New IncidenciaPerfilImportacion("NombreListadoDocumental", "CONFIGURACION_NOMBRE_LISTADO_INVALIDA", "Revise el modo, separador y posiciones del nombre del listado documental."))
        Return errores
    End Function

    Public Shared Function Resolver(nombreOriginal As String, configuracion As ConfiguracionNombreListadoDocumental) As String
        If configuracion Is Nothing OrElse Validar(configuracion).Count <> 0 Then Throw New PerfilImportacionException("CONFIGURACION_NOMBRE_LISTADO_INVALIDA", "Revise la configuración del nombre del listado documental.")
        If String.IsNullOrWhiteSpace(nombreOriginal) OrElse nombreOriginal.Any(Function(c) Char.IsControl(c) OrElse Char.IsSurrogate(c)) OrElse nombreOriginal.IndexOfAny(New Char() {"/"c, "\"c}) >= 0 Then Throw NombreInvalido()
        Dim punto = nombreOriginal.LastIndexOf("."c)
        Dim extension = If(punto >= 0, nombreOriginal.Substring(punto), "")
        Dim nombreBase = If(punto >= 0, nombreOriginal.Substring(0, punto), nombreOriginal)
        Dim compuesto = nombreBase
        If configuracion.Modo = "SEGMENTOS" Then
            Dim partes = nombreBase.Split(New String() {configuracion.Separador}, StringSplitOptions.None)
            Dim seleccion As New List(Of String)()
            For Each posicion In configuracion.Posiciones.OrderBy(Function(p) p)
                If posicion >= partes.Length OrElse String.IsNullOrWhiteSpace(partes(posicion)) Then
                    Throw New PerfilImportacionException("NOMBRE_LISTADO_INVALIDO", "Revise la posición " & (posicion + 1).ToString(CultureInfo.InvariantCulture) & " del nombre del archivo.")
                End If
                seleccion.Add(partes(posicion))
            Next
            compuesto = String.Join(configuracion.Separador, seleccion)
        End If
        If String.IsNullOrWhiteSpace(compuesto) Then Throw NombreInvalido()
        Return compuesto & If(configuracion.QuitarExtension, "", extension)
    End Function

    Private Shared Function NombreInvalido() As PerfilImportacionException
        Return New PerfilImportacionException("NOMBRE_LISTADO_INVALIDO", "El nombre del archivo no permite construir el nombre del listado documental.")
    End Function
End Class
