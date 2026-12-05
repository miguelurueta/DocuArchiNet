Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Linq

Public Partial Class PerfilImportacionCatalogAdapter
    Public Function ConsultarCamposCorreccionIndices(contexto As ContextoImportacionCarpetas, snapshot As SnapshotPerfilImportacionOperativa, archivo As ArchivoImportacionCarpetas) As List(Of CampoCorreccionIndiceImportacion)
        If snapshot Is Nothing OrElse snapshot.Configuracion Is Nothing OrElse snapshot.Reglas Is Nothing OrElse archivo Is Nothing Then Throw Invalida()
        AutorizarGabineteImportacion(contexto, snapshot.Configuracion)
        Dim fisicos As New Dictionary(Of String, String)(StringComparer.Ordinal), campos = CamposNucleo(ParaOperacion(contexto), snapshot.Configuracion, fisicos)
        If fisicos.Values.Distinct(StringComparer.OrdinalIgnoreCase).Count() <> fisicos.Count Then Throw Invalida()
        Dim valores = ProyeccionValoresAlmacenamientoImportacion.Valores(archivo), resultado As New List(Of CampoCorreccionIndiceImportacion)()
        For Each regla In snapshot.Reglas.Where(Function(r) r.DestinoTipo = "INDICE_GABINETE" AndAlso r.FuenteTipo = "ARCHIVO" AndAlso r.TipoValor = "TEXTO" AndAlso r.Proveedor Is Nothing)
            Dim coincidentes = campos.Where(Function(c) c.value = regla.DestinoRef AndAlso c.Tipo = "TEXTO").ToList()
            If coincidentes.Count <> 1 OrElse Not fisicos.ContainsKey(regla.DestinoRef) Then Continue For
            Dim nombre = fisicos(regla.DestinoRef)
            If ComandoAlmacenamientoCarpetas.EsCampoAutomatico(nombre) OrElse nombre.Equals("NOMBRETITULAR", StringComparison.OrdinalIgnoreCase) OrElse nombre.Equals("ID", StringComparison.OrdinalIgnoreCase) OrElse nombre.StartsWith("ID_", StringComparison.OrdinalIgnoreCase) OrElse {"DISC", "PAG", "DBT", "IDEX", "USER", "DATE1", "TIME1"}.Contains(nombre, StringComparer.OrdinalIgnoreCase) Then Continue For
            Dim historicos = archivo.ValoresEfectivos.Where(Function(v) v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = regla.DestinoRef AndAlso v.FuenteTipo = "ARCHIVO" AndAlso v.TipoValor = "TEXTO" AndAlso Not v.Diferido).ToList()
            If historicos.Count <> 1 OrElse snapshot.Reglas.Where(Function(r) r.DestinoTipo = regla.DestinoTipo AndAlso r.DestinoRef = regla.DestinoRef).Count() <> 1 Then Throw Invalida()
            Dim campo = coincidentes(0), efectivo = valores.Single(Function(v) v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = regla.DestinoRef)
            resultado.Add(New CampoCorreccionIndiceImportacion With {.destinoRef = regla.DestinoRef, .capacidadHash = CorreccionNombreImportacion.Huella(New With {snapshot.Huella, regla.DestinoRef, .columna = nombre, campo.TipoFisico, campo.Charset, campo.Longitud, campo.Requerida, regla.Obligatoria, regla.LongitudMaxima}), .etiqueta = campo.text, .tipo = "TEXTO", .longitudMaxima = Math.Min(regla.LongitudMaxima, campo.Longitud), .obligatorio = regla.Obligatoria OrElse campo.Requerida, .charset = campo.Charset, .valorHistorico = historicos(0).Valor, .valorEfectivo = efectivo.Valor})
        Next
        Return resultado
    End Function

    Public Sub ValidarArchivoIndicesCorregidos(contexto As ContextoImportacionCarpetas, snapshot As SnapshotPerfilImportacionOperativa, archivo As ArchivoImportacionCarpetas)
        If archivo Is Nothing OrElse archivo.IndicesAlmacenamiento Is Nothing Then Throw Invalida()
        Dim campos = ConsultarCamposCorreccionIndices(contexto, snapshot, archivo)
        For Each cambio In archivo.IndicesAlmacenamiento.Valores
            Dim campo = campos.SingleOrDefault(Function(c) c.destinoRef = cambio.DestinoRef)
            If campo Is Nothing Then Throw CorreccionIndicesImportacion.Invalida()
            If campo.capacidadHash <> cambio.CapacidadHash Then Throw New PerfilImportacionException("CONFLICTO_REVISION", "La capacidad del índice ya no coincide con la corrección confirmada.")
            If Not ValorCompatible(New OpcionPerfilImportacion With {.Tipo = "TEXTO", .Longitud = campo.longitudMaxima, .Requerida = campo.obligatorio, .Charset = campo.charset}, cambio.Valor) Then Throw New ConfiguracionPerfilImportacionException(New List(Of IncidenciaPerfilImportacion) From {New IncidenciaPerfilImportacion("INDICE_GABINETE:" & cambio.DestinoRef, "INDICE_INCOMPATIBLE", "El valor no cumple la capacidad del campo.")})
        Next
        Try
            ComandoAlmacenamientoCarpetas.ValidarNombreDocumento(CorreccionNombreImportacion.NombreEfectivo(archivo))
        Catch ex As PerfilImportacionException
            Dim causa = ex.Codigo, detalle = TryCast(ex, ConfiguracionPerfilImportacionException)
            If detalle IsNot Nothing AndAlso detalle.Incidencias IsNot Nothing AndAlso detalle.Incidencias.Count = 1 AndAlso {"TEXTO_LEGACY_INVALIDO", "NOMBRE_ARCHIVO_INVALIDO"}.Contains(detalle.Incidencias(0).Codigo, StringComparer.Ordinal) Then causa = detalle.Incidencias(0).Codigo
            Throw New ConfiguracionPerfilImportacionException(New List(Of IncidenciaPerfilImportacion) From {New IncidenciaPerfilImportacion("NOMBRE", causa, "Corrige también el nombre de almacenamiento para confirmar todos los cambios.")})
        End Try
        If archivo.NombreAlmacenamiento IsNot Nothing Then
            Dim referencias = ValidarNombreCorreccion(contexto, snapshot.Configuracion, CorreccionNombreImportacion.NombreEfectivo(archivo)).Where(Function(id) snapshot.Reglas.Any(Function(r) r.DestinoTipo = "INDICE_GABINETE" AndAlso r.DestinoRef = id)).OrderBy(Function(id) id, StringComparer.Ordinal).ToList()
            If Not referencias.SequenceEqual(archivo.NombreAlmacenamiento.CamposNombre.OrderBy(Function(id) id, StringComparer.Ordinal)) Then Throw Invalida()
        End If
        ValidarProyeccionValoresDocumento(contexto, snapshot, archivo)
    End Sub

    Private Sub ValidarProyeccionValoresDocumento(contexto As ContextoImportacionCarpetas, snapshot As SnapshotPerfilImportacionOperativa, archivo As ArchivoImportacionCarpetas)
        Dim valores = ProyeccionValoresAlmacenamientoImportacion.Valores(archivo)
        CoordinadorImportacionCarpetas.ValidarCorrespondenciaValores(snapshot.Reglas.Where(Function(r) r.DestinoTipo <> "CAMPO_EXPEDIENTE").ToList(), valores, True)
        Dim errores = ValidarValoresOperativos(contexto, snapshot.Configuracion, valores)
        If errores.Count <> 0 Then Throw New ConfiguracionPerfilImportacionException(errores)
        For Each valor In valores
            Try
                ComandoCreacionExpedienteImportacion.TextoLegacy(valor.Valor, valor.DestinoTipo = "TIPOLOGIA")
            Catch ex As PerfilImportacionException
                Throw New ConfiguracionPerfilImportacionException(New List(Of IncidenciaPerfilImportacion) From {New IncidenciaPerfilImportacion(valor.DestinoTipo & ":" & valor.DestinoRef, "TEXTO_LEGACY_INVALIDO", "El valor del campo sigue siendo incompatible con el almacenamiento.")})
            End Try
        Next
    End Sub
End Class
