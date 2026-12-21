Imports System
Imports System.Collections.Generic
Imports System.Text.RegularExpressions

' Reglas funcionales de los campos configurados; no consulta HTTP, sesion ni SQL.
Public NotInheritable Class ImportExpedientFieldPolicy
    Private Sub New()
    End Sub

    Public Shared Function Campos(ByVal configuration As ConfiguracionExpedienteImportacion) As IList(Of CampoIdentidadExpedienteImportacion)
        If configuration Is Nothing Then Return New List(Of CampoIdentidadExpedienteImportacion)()
        If configuration.CamposConfigurados IsNot Nothing AndAlso configuration.CamposConfigurados.Count > 0 Then Return configuration.CamposConfigurados
        Return If(configuration.CamposIdentidad, New List(Of CampoIdentidadExpedienteImportacion)())
    End Function

    Public Shared Function Unicos(ByVal fields As IEnumerable(Of CampoIdentidadExpedienteImportacion)) As IList(Of CampoIdentidadExpedienteImportacion)
        Dim result As New List(Of CampoIdentidadExpedienteImportacion)()
        If fields Is Nothing Then Return result
        For Each field In fields
            If field IsNot Nothing AndAlso field.Unico Then result.Add(field)
        Next
        Return result
    End Function

    Public Shared Function ValidarMetadatos(ByVal fields As IEnumerable(Of CampoIdentidadExpedienteImportacion)) As Boolean
        If fields Is Nothing Then Return False
        Dim names As New HashSet(Of String)(StringComparer.OrdinalIgnoreCase)
        For Each field In fields
            If field Is Nothing OrElse String.IsNullOrWhiteSpace(field.NombreCampo) OrElse
               Not Regex.IsMatch(field.NombreCampo, "^[A-Za-z_][A-Za-z0-9_]{0,63}$") OrElse
               Not names.Add(field.NombreCampo) Then Return False
        Next
        Return names.Count > 0
    End Function

    Public Shared Function ValidarValores(ByVal configuration As ConfiguracionExpedienteImportacion) As ResultadoEfectoExpedienteImportacion
        Dim fields = Campos(configuration)
        If Not ValidarMetadatos(fields) Then Return Failure("EXPEDIENT_IDENTITY_CONFIGURATION_INVALID", "La configuracion de campos del expediente es invalida o contiene nombres duplicados.")
        Dim missing As New List(Of String)()
        For Each field In fields
            If field.Obligatorio AndAlso String.IsNullOrWhiteSpace(field.Valor) Then missing.Add(field.NombreCampo)
        Next
        If missing.Count > 0 Then Return Failure("EXPEDIENT_REQUIRED_FIELDS_MISSING", "Faltan valores para los campos obligatorios del expediente: " & String.Join(", ", missing.ToArray()) & ". Revise los datos de origen o la configuracion del autorregistro.")
        If Unicos(fields).Count = 0 Then Return Failure("EXPEDIENT_IDENTITY_CONFIGURATION_INVALID", "El autorregistro no tiene campos configurados como unicos para identificar el expediente.")
        Dim effective As Integer = 0
        For Each field In Unicos(fields)
            If Not String.IsNullOrWhiteSpace(field.Valor) Then effective += 1
        Next
        If effective = 0 Then Return Failure("EXPEDIENT_IDENTITY_VALUES_MISSING", "No hay valores para ningun campo unico del expediente. No es posible localizarlo ni crearlo sin un criterio de identidad.")
        Return Nothing
    End Function

    Public Shared Function Criterios(ByVal configuration As ConfiguracionExpedienteImportacion) As IList(Of CampoIdentidadExpedienteImportacion)
        Dim invalid = ValidarValores(configuration)
        If invalid IsNot Nothing Then Throw New InvalidOperationException(invalid.Codigo)
        Dim result As New List(Of CampoIdentidadExpedienteImportacion)()
        For Each field In Unicos(Campos(configuration))
            If Not String.IsNullOrWhiteSpace(field.Valor) Then result.Add(field)
        Next
        result.Sort(Function(left, right) StringComparer.OrdinalIgnoreCase.Compare(left.NombreCampo, right.NombreCampo))
        Return result
    End Function

    Public Shared Function Copiar(ByVal source As ConfiguracionExpedienteImportacion) As ConfiguracionExpedienteImportacion
        If source Is Nothing Then Return Nothing
        Dim fields As New List(Of CampoIdentidadExpedienteImportacion)()
        For Each field In Campos(source)
            fields.Add(New CampoIdentidadExpedienteImportacion With {.NombreCampo = field.NombreCampo, .Valor = field.Valor, .Obligatorio = field.Obligatorio, .Unico = field.Unico})
        Next
        Return New ConfiguracionExpedienteImportacion With {
            .NombreGabinete = source.NombreGabinete, .IdAutoRegistro = source.IdAutoRegistro,
            .CreacionAutomaticaHabilitada = source.CreacionAutomaticaHabilitada,
            .ExpedienteObligatorio = source.ExpedienteObligatorio, .Modo = source.Modo,
            .MultiplesExpedientes = source.MultiplesExpedientes, .CamposConfigurados = fields,
            .CamposIdentidad = Unicos(fields),
            .TipologiasSecundarias = New List(Of Integer)(If(source.TipologiasSecundarias, New List(Of Integer)()))}
    End Function

    Public Shared Function Describir(ByVal configuration As ConfiguracionExpedienteImportacion) As String
        Dim values As New List(Of String)()
        For Each field In Campos(configuration)
            values.Add(field.NombreCampo.ToUpperInvariant() & ":" & field.Unico.ToString() & ":" & field.Obligatorio.ToString())
        Next
        values.Sort(StringComparer.Ordinal)
        Return configuration.IdAutoRegistro.ToString(Globalization.CultureInfo.InvariantCulture) & ":" & If(configuration.NombreGabinete, String.Empty).ToUpperInvariant() & ":" & String.Join(";", values.ToArray())
    End Function

    Private Shared Function Failure(ByVal code As String, ByVal message As String) As ResultadoEfectoExpedienteImportacion
        Return New ResultadoEfectoExpedienteImportacion With {.Estado = EstadoEfectoExpedienteImportacion.Fallido, .Codigo = code, .MensajeVisible = message, .Reintentable = False}
    End Function
End Class
