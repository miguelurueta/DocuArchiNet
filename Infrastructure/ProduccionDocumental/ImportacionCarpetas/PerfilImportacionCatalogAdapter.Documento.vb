Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Data
Imports System.Linq

Public Partial Class PerfilImportacionCatalogAdapter
    Public Sub ValidarArchivoNombreCorregido(contexto As ContextoImportacionCarpetas, snapshot As SnapshotPerfilImportacionOperativa, archivo As ArchivoImportacionCarpetas)
        If archivo IsNot Nothing AndAlso archivo.IndicesAlmacenamiento IsNot Nothing Then
            ValidarArchivoIndicesCorregidos(contexto, snapshot, archivo) : Return
        End If
        If snapshot Is Nothing OrElse archivo Is Nothing OrElse archivo.NombreAlmacenamiento Is Nothing OrElse Not archivo.ValoresEfectivosFijados Then Throw Invalida()
        Dim referencias = ValidarNombreCorreccion(contexto, snapshot.Configuracion, CorreccionNombreImportacion.NombreEfectivo(archivo)).Where(Function(id) snapshot.Reglas.Any(Function(r) r.DestinoTipo = "INDICE_GABINETE" AndAlso r.DestinoRef = id)).OrderBy(Function(id) id, StringComparer.Ordinal).ToList()
        If Not referencias.SequenceEqual(archivo.NombreAlmacenamiento.CamposNombre.OrderBy(Function(id) id, StringComparer.Ordinal)) Then Throw Invalida()
        Dim valores = ProyeccionValoresAlmacenamientoImportacion.Valores(archivo)
        CoordinadorImportacionCarpetas.ValidarCorrespondenciaValores(snapshot.Reglas.Where(Function(r) r.DestinoTipo <> "CAMPO_EXPEDIENTE").ToList(), valores, True)
        Dim errores = ValidarValoresOperativos(contexto, snapshot.Configuracion, valores)
        If errores.Count <> 0 Then Throw New ConfiguracionPerfilImportacionException(errores)
        For Each valor In valores
            Try
                ComandoCreacionExpedienteImportacion.TextoLegacy(valor.Valor, valor.DestinoTipo = "TIPOLOGIA")
            Catch ex As PerfilImportacionException
                Throw New ConfiguracionPerfilImportacionException(New List(Of IncidenciaPerfilImportacion) From {New IncidenciaPerfilImportacion(valor.DestinoTipo & ":" & valor.DestinoRef, "TEXTO_LEGACY_INVALIDO", "El valor histórico del índice sigue siendo incompatible con el almacenamiento.")})
            End Try
        Next
    End Sub

    Public Function ValidarNombreCorreccion(contexto As ContextoImportacionCarpetas, c As ConfiguracionPerfilImportacion, nombre As String) As List(Of String)
        CorreccionNombreImportacion.ValidarPropuesto(nombre)
        ComandoAlmacenamientoCarpetas.ValidarNombreDocumento(nombre)
        AutorizarGabineteImportacion(contexto, c)
        Dim autoridad = ParaOperacion(contexto), gabinetes = ConsultarNucleo(autoridad, "GABINETE", c, 1, 2, c.GabineteId.Value.ToString(CultureInfo.InvariantCulture))
        If gabinetes.Count <> 1 OrElse gabinetes(0).value <> c.GabineteId.Value.ToString(CultureInfo.InvariantCulture) Then Throw Denegado()
        Dim fisicos As New Dictionary(Of String, String)(StringComparer.Ordinal)
        Dim campos = CamposNucleo(autoridad, c, fisicos)
        If fisicos.Values.Distinct(StringComparer.OrdinalIgnoreCase).Count() <> fisicos.Count Then Throw Invalida()
        Dim configuracion = Leer(_da, ConsultaNombreDocumento(), "@gabinete", c.GabineteId.Value, "@nombreGabinete", gabinetes(0).text)
        If configuracion.Rows.Count <> 1 OrElse Convert.ToString(configuracion.Rows(0)("tabla_presente"), CultureInfo.InvariantCulture) <> "1" Then Throw Invalida()
        Dim fila = configuracion.Rows(0), visible = NombreDocumentoVisible(fila)
        If Not visible.HasValue OrElse (visible.Value AndAlso fila.IsNull("DATA_TYPE")) Then Throw Invalida()
        If Not fila.IsNull("DATA_TYPE") Then
            If Not {"char", "varchar", "text", "tinytext", "mediumtext", "longtext"}.Contains(CStr(fila("DATA_TYPE"))) OrElse fila.IsNull("CHARACTER_MAXIMUM_LENGTH") Then Throw Invalida()
            Dim capacidad As New OpcionPerfilImportacion With {.Tipo = "TEXTO", .Requerida = True, .Longitud = CInt(Math.Min(Integer.MaxValue, Convert.ToInt64(fila("CHARACTER_MAXIMUM_LENGTH"), CultureInfo.InvariantCulture))), .Charset = Convert.ToString(fila("CHARACTER_SET_NAME"), CultureInfo.InvariantCulture)}
            If Not ValorCompatible(capacidad, nombre) Then Throw New PerfilImportacionException("NOMBRE_ARCHIVO_INVALIDO", "El nombre no cabe o no es representable en el gabinete seleccionado.")
        End If
        Dim referencias = fisicos.Where(Function(p) String.Equals(p.Value, "NOMBRE", StringComparison.OrdinalIgnoreCase)).Select(Function(p) p.Key).ToList()
        If referencias.Count > 1 OrElse (Not visible.Value AndAlso referencias.Count <> 0) Then Throw Invalida()
        For Each referencia In referencias
            If Not campos.Any(Function(p) p.value = referencia AndAlso ValorCompatible(p, nombre)) Then Throw New PerfilImportacionException("NOMBRE_ARCHIVO_INVALIDO", "El nombre no es compatible con el campo automático del gabinete.")
        Next
        Return referencias
    End Function

    Public Function PrepararDatosAlmacenamiento(comando As ComandoAlmacenamientoCarpetas) As DatosAlmacenamientoImportacion
        If comando Is Nothing Then Throw Invalida()
        If comando.Archivo.IndicesAlmacenamiento IsNot Nothing Then ValidarArchivoIndicesCorregidos(comando.Contexto, comando.Snapshot, comando.Archivo)
        Dim contexto = comando.Contexto, c = comando.Snapshot.Configuracion, autoridad = ParaOperacion(contexto)
        AutorizarGabineteImportacion(contexto, c)
        Dim valores = comando.ValoresAlmacenamiento
        Dim antes = PerfilImportacionJson.Escribir(valores)
        If ValidarValoresOperativos(contexto, c, valores).Count <> 0 OrElse PerfilImportacionJson.Escribir(valores) <> antes Then Throw Invalida()
        Dim gabinetes = ConsultarNucleo(autoridad, "GABINETE", c, 1, 2, c.GabineteId.Value.ToString(CultureInfo.InvariantCulture))
        Dim tipos = ConsultarNucleo(autoridad, "TIPOLOGIA", c, 1, 2, comando.TipologiaId)
        If gabinetes.Count <> 1 OrElse tipos.Count <> 1 OrElse gabinetes(0).value <> c.GabineteId.Value.ToString(CultureInfo.InvariantCulture) OrElse tipos(0).value <> comando.TipologiaId Then Throw Denegado()
        Dim nombre = gabinetes(0).text
        'Legacy resuelve gabinete y clase por nombre y toma la primera fila.
        'Exigir correspondencia unica con el ID fijado antes de invocar.
        Dim gabinete = FilaCreacion(Leer(_da, "SELECT id_gabinete AS id,NOMBRE AS nombre FROM system1 WHERE NOMBRE=@nombre LIMIT 2", "@nombre", nombre), c.GabineteId.Value.ToString(CultureInfo.InvariantCulture))
        If gabinete("nombre") <> nombre Then Throw Denegado()
        Dim clase = FilaCreacion(Leer(_ra, "SELECT ID_TIPO_DOCUMENTO AS id,DOCUMENTO AS nombre FROM ra_tipo_documento WHERE DOCUMENTO=@nombre LIMIT 2", "@nombre", ComandoAlmacenamientoCarpetas.ClaseDocumentoNombre), Nothing)
        If clase("nombre") <> ComandoAlmacenamientoCarpetas.ClaseDocumentoNombre Then Throw Invalida()
        'ESTADO_NORMAL es un codigo firmado de formato (DBT), no una clave
        'positiva. Conservar el valor del catalogo PDF existente.
        Dim extensiones = Leer(_da, "SELECT ESTADO_NORMAL AS id,ESTENSION AS nombre FROM DA_EXTENSION WHERE ESTENSION=@extension LIMIT 2", "@extension", ".PDF")
        If extensiones Is Nothing OrElse Not extensiones.Columns.Contains("id") OrElse Not extensiones.Columns.Contains("nombre") Then Throw Invalida()
        If extensiones.Rows.Count <> 1 Then Throw Denegado()
        If extensiones.Rows(0).IsNull("id") OrElse extensiones.Rows(0).IsNull("nombre") Then Throw Invalida()
        Dim formato = Convert.ToString(extensiones.Rows(0)("id"), CultureInfo.InvariantCulture)
        ComandoAlmacenamientoCarpetas.CodigoFormatoLegacy(formato)
        If Not String.Equals(Convert.ToString(extensiones.Rows(0)("nombre"), CultureInfo.InvariantCulture), ".PDF", StringComparison.Ordinal) Then Throw Invalida()
        Dim fisicos As New Dictionary(Of String, String)(StringComparer.Ordinal)
        Dim campos = CamposNucleo(autoridad, c, fisicos)
        If fisicos.Values.Distinct(StringComparer.OrdinalIgnoreCase).Count() <> fisicos.Count Then Throw Invalida()
        'Legacy solo materializa NOMBRE si esta configurado como visible.
        'El original siempre queda en el inventario y en el indice del expediente.
        Dim columnaNombre = Leer(_da, ConsultaNombreDocumento(), "@gabinete", c.GabineteId.Value, "@nombreGabinete", nombre)
        If columnaNombre.Rows.Count <> 1 OrElse Convert.ToString(columnaNombre.Rows(0)("tabla_presente"), CultureInfo.InvariantCulture) <> "1" Then Throw Invalida()
        Dim nombreFisico = columnaNombre.Rows(0)
        Dim visible = NombreDocumentoVisible(nombreFisico)
        If Not visible.HasValue OrElse (nombreFisico.IsNull("DATA_TYPE") AndAlso visible.Value) Then Throw Invalida()
        If Not nombreFisico.IsNull("DATA_TYPE") Then
            If nombreFisico.IsNull("CHARACTER_MAXIMUM_LENGTH") OrElse Not {"char", "varchar", "text", "tinytext", "mediumtext", "longtext"}.Contains(Convert.ToString(nombreFisico("DATA_TYPE"), CultureInfo.InvariantCulture), StringComparer.Ordinal) Then Throw Invalida()
            Dim capacidadNombre As New OpcionPerfilImportacion With {.Tipo = "TEXTO", .Requerida = True, .Longitud = CInt(Math.Min(Integer.MaxValue, Convert.ToInt64(nombreFisico("CHARACTER_MAXIMUM_LENGTH"), CultureInfo.InvariantCulture))), .Charset = Convert.ToString(nombreFisico("CHARACTER_SET_NAME"), CultureInfo.InvariantCulture)}
            If Not ValorCompatible(capacidadNombre, comando.NombreEfectivo) Then Throw Invalida()
        End If
        Dim datos As New DatosAlmacenamientoImportacion With {.GabineteNombre = nombre, .TipologiaNombre = tipos(0).text, .ClaseDocumentoId = clase("id"), .ClaseDocumentoNombre = clase("nombre"), .TipoArchivoId = formato}
        For Each valor In valores.Where(Function(v) v.DestinoTipo = "INDICE_GABINETE")
            If Not fisicos.ContainsKey(valor.DestinoRef) Then Throw Invalida()
            datos.Campos.Add(New CampoIndiceImportacionCarpetas With {.Referencia = valor.DestinoRef, .Nombre = fisicos(valor.DestinoRef), .Valor = valor.Valor})
        Next
        comando.ValidarDatos(datos)
        Return datos
    End Function

    Private Shared Function ConsultaNombreDocumento() As String
        Dim configuracion = " FROM detalle_gabienete dn WHERE dn.GABINETE=s.NOMBRE AND UPPER(dn.CAMPO)='NOMBRE'"
        Return "SELECT ic.DATA_TYPE,ic.CHARACTER_MAXIMUM_LENGTH,ic.CHARACTER_SET_NAME," &
            "EXISTS(SELECT 1 FROM information_schema.TABLES t WHERE t.TABLE_SCHEMA=DATABASE() AND t.TABLE_NAME=s.NOMBRE) AS tabla_presente," &
            "(SELECT COUNT(*)" & configuracion & ") AS nombre_configuraciones,(SELECT COALESCE(MAX(dn.VISIBLE),-1)" & configuracion & ") AS nombre_visible" &
            " FROM system1 s LEFT JOIN information_schema.COLUMNS ic ON ic.TABLE_SCHEMA=DATABASE() AND ic.TABLE_NAME=s.NOMBRE AND ic.COLUMN_NAME='NOMBRE' WHERE s.id_gabinete=@gabinete AND s.NOMBRE=@nombreGabinete LIMIT 2"
    End Function

    Private Shared Function NombreDocumentoVisible(fila As DataRow) As Nullable(Of Boolean)
        Dim cantidad = Convert.ToString(fila("nombre_configuraciones"), CultureInfo.InvariantCulture), visible = Convert.ToString(fila("nombre_visible"), CultureInfo.InvariantCulture)
        If cantidad = "0" AndAlso visible = "-1" Then Return False
        If cantidad = "0" AndAlso visible = "0" Then Return False
        If cantidad <> "1" OrElse Not {"0", "1"}.Contains(visible) Then Return Nothing
        Return visible = "1"
    End Function

    'Solo SELECT por los IDs conocidos. No busca por nombre para atribuir un
    'efecto ni incorpora de nuevo lo que legacy ya haya registrado.
    Public Function ComprobarAlmacenamiento(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion) As Boolean
        If comando Is Nothing Then Throw Invalida()
        AutorizarGabineteImportacion(comando.Contexto, comando.Snapshot.Configuracion)
        Return LeerAlmacenamiento(comando, datos, resultado, Function(origen, sql, parametros) Leer(If(origen = "RA", _ra, _da), sql, parametros))
    End Function

    Public Function RevisarAlmacenamiento(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion) As RevisionDocumentoImportacion
        If comando Is Nothing Then Throw Invalida()
        AutorizarGabineteImportacion(comando.Contexto, comando.Snapshot.Configuracion)
        Return LeerRevisionAlmacenamiento(comando, datos, resultado, Function(origen, sql, parametros) LeerSinCache(If(origen = "RA", _ra, _da), sql, parametros), True)
    End Function

    Friend Shared Function LeerAlmacenamiento(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion, consultar As Func(Of String, String, Object(), DataTable)) As Boolean
        Return LeerAlmacenamientoConNombreListado(comando, datos, resultado, consultar, True)
    End Function

    Friend Function ComprobarRetornoOriginalNombreListado(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion) As Boolean
        AutorizarGabineteImportacion(comando.Contexto, comando.Snapshot.Configuracion)
        Return LeerAlmacenamientoConNombreListado(comando, datos, resultado, Function(origen, sql, parametros) Leer(If(origen = "RA", _ra, _da), sql, parametros), False)
    End Function

    Private Shared Function LeerAlmacenamientoConNombreListado(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion, consultar As Func(Of String, String, Object(), DataTable), usarNombreListado As Boolean) As Boolean
        Dim revision = LeerRevisionAlmacenamiento(comando, datos, resultado, consultar, usarNombreListado)
        'Conservar el contrato histórico y el motivo seguro de la primera
        'diferencia; los valores privados nunca pasan al registro técnico.
        If revision.Codigo = "COLUMNA_DOCUMENTAL_AUSENTE" Then Throw Invalida()
        If Not revision.Coincide Then Return ComprobacionFallida(revision.Codigo, revision.Campo)
        Return True
    End Function

    Friend Shared Function LeerRevisionAlmacenamiento(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, resultado As ResultadoEfectoImportacion, consultar As Func(Of String, String, Object(), DataTable), usarNombreListado As Boolean) As RevisionDocumentoImportacion
        If comando Is Nothing OrElse consultar Is Nothing OrElse resultado Is Nothing Then Throw Invalida()
        comando.ValidarDatos(datos)
        If Not ValidadorPerfilImportacion.ReferenciaValida(resultado.DocumentoId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.InventarioId) Then Return RevisionDocumentoImportacion.Incompleta("COMPROBACION_IDENTIDAD_NO_COINCIDE", "DOCUMENTO:IDENTIDAD")
        Dim contexto = comando.Contexto, c = comando.Snapshot.Configuracion, identidad = comando.Raiz.IdentidadExpediente
        If resultado.OrigenGabinete <> c.OrigenGabinete OrElse resultado.GabineteId <> c.GabineteId.Value.ToString(CultureInfo.InvariantCulture) OrElse PerfilImportacionJson.Escribir(resultado.Expediente) <> PerfilImportacionJson.Escribir(identidad) OrElse PerfilImportacionJson.Escribir(resultado.ValoresEfectivos) <> PerfilImportacionJson.Escribir(comando.ValoresAlmacenamiento) Then Return RevisionDocumentoImportacion.Incompleta("COMPROBACION_IDENTIDAD_NO_COINCIDE", "DOCUMENTO:IDENTIDAD")
        If Not MySqlImportacionCarpetasRepository.LeerClasificacionExpedienteConocido(contexto, identidad, c, Function(sql, parametros) consultar("RA", sql, parametros)) Then Return RevisionDocumentoImportacion.Incompleta("COMPROBACION_CLASIFICACION_NO_COINCIDE", "DOCUMENTO:CLASIFICACION")
        Dim metadatosNombre = consultar("DA", ConsultaNombreDocumento(), New Object() {"@gabinete", c.GabineteId.Value, "@nombreGabinete", datos.GabineteNombre})
        If metadatosNombre Is Nothing OrElse metadatosNombre.Rows.Count <> 1 OrElse Not {"tabla_presente", "DATA_TYPE", "nombre_configuraciones", "nombre_visible"}.All(Function(columna) metadatosNombre.Columns.Contains(columna)) Then Return RevisionDocumentoImportacion.Incompleta("ESQUEMA_DOCUMENTAL_NO_VERIFICABLE", "DOCUMENTO:GABINETE")
        If Convert.ToString(metadatosNombre.Rows(0)("tabla_presente"), CultureInfo.InvariantCulture) <> "1" Then Return RevisionDocumentoImportacion.Incompleta("ESQUEMA_DOCUMENTAL_NO_VERIFICABLE", "DOCUMENTO:GABINETE")
        Dim nombrePresente = Not metadatosNombre.Rows(0).IsNull("DATA_TYPE"), visible = NombreDocumentoVisible(metadatosNombre.Rows(0))
        If Not visible.HasValue OrElse (Not nombrePresente AndAlso visible.Value) Then Return RevisionDocumentoImportacion.Incompleta("CONFIGURACION_NOMBRE_NO_VERIFICABLE", "DOCUMENTO:NOMBRE_TECNICO")
        Dim parametrosSql As New List(Of Object) From {"@documento", resultado.DocumentoId, "@inventario", resultado.InventarioId, "@gabinete", c.GabineteId.Value}
        'MySQL latin1 usa cp1252, pero el driver histórico lo decodifica como
        'ISO-8859-1. Proyectar Unicode en el servidor evita diferencias falsas
        '(97 -> U+0097 en lugar de U+2014) y conserva el valor exacto del CAS.
        Dim campos = "g.ID AS documento,g.ID_INVENTARIO_DOCUMENTAL AS inventario,g.ID_EXPEDIENTE AS expediente,g.ID_USUARIO_GESTION AS usuario," & If(nombrePresente, "CONVERT(g.NOMBRE USING utf8)", "NULL") & " AS nombre,s.id_gabinete AS gabinete,r.ID_DOCUMENTO_DOCUARCHI_ALMACEN AS documento_inventario,r.EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE AS expediente_inventario,r.ID_EMPRESA_DOCUMENTO AS empresa,r.ID_USUARIO_GESTION AS usuario_inventario,r.NOMBRE_GABINETE AS gabinete_nombre,r.ID_TIPO_DOCUMENTO AS tipologia,r.ID_CLASE_DOCUMENTO AS clase,CONVERT(r.SEGUNDO_NOMBRE_DOCUMENTO USING utf8) AS segundo_nombre,i.expediente_archivo_ID_EXPEDIENTE AS expediente_indice,i.registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL AS inventario_indice,CONVERT(i.segundo_nombre USING utf8) AS nombre_indice"
        campos &= ",g.DBT AS tipo_archivo,r.FORMATO AS formato_inventario,i.formato AS formato_indice"
        'El wrapper legacy solo materializa los campos VISIBLE=1. El nombre
        'original siempre se conserva aparte en inventario e indice.
        Dim configuracionNombre = " FROM detalle_gabienete dn WHERE dn.GABINETE=s.NOMBRE AND UPPER(dn.CAMPO)='NOMBRE'"
        campos &= ",(SELECT COUNT(*)" & configuracionNombre & ") AS nombre_configuraciones,(SELECT COALESCE(MAX(dn.VISIBLE),-1)" & configuracionNombre & ") AS nombre_visible"
        For indice = 0 To datos.Campos.Count - 1
            'CAST conserva DATE como yyyy-MM-dd sin conversion cultural .NET.
            campos &= ",CAST(g.`" & datos.Campos(indice).Nombre & "` AS CHAR CHARACTER SET utf8) AS valor_" & indice.ToString(CultureInfo.InvariantCulture)
        Next
        Dim sqlDocumento = "SELECT " & campos & " FROM `" & datos.GabineteNombre & "` g INNER JOIN system1 s ON s.id_gabinete=@gabinete AND s.NOMBRE=@nombreGabinete INNER JOIN registro_producion_documental r ON r.ID_REGISTRO_PRODUCION_DOCUMENTAL=g.ID_INVENTARIO_DOCUMENTAL INNER JOIN ra_cert_indice_expediente i ON i.registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=r.ID_REGISTRO_PRODUCION_DOCUMENTAL WHERE g.ID=@documento AND g.ID_INVENTARIO_DOCUMENTAL=@inventario LIMIT 2"
        parametrosSql.AddRange(New Object() {"@nombreGabinete", datos.GabineteNombre})
        Dim filas = consultar("DA", sqlDocumento, parametrosSql.ToArray())
        If filas Is Nothing OrElse filas.Rows.Count <> 1 Then Return RevisionDocumentoImportacion.Incompleta("DOCUMENTO_NO_UNIVOCO", "DOCUMENTO:INCORPORACION")
        For Each columna In New String() {"nombre", "nombre_configuraciones", "nombre_visible"}
            If Not filas.Columns.Contains(columna) Then Return RevisionDocumentoImportacion.Incompleta("COLUMNA_DOCUMENTAL_AUSENTE", "DOCUMENTO:INCORPORACION")
        Next
        Dim configuracionesNombre = Convert.ToString(filas.Rows(0)("nombre_configuraciones"), CultureInfo.InvariantCulture)
        Dim nombreVisible = Convert.ToString(filas.Rows(0)("nombre_visible"), CultureInfo.InvariantCulture)
        If configuracionesNombre = "0" AndAlso nombreVisible = "-1" Then nombreVisible = "0"
        If Not {"0", "1"}.Contains(configuracionesNombre) OrElse Not {"0", "1"}.Contains(nombreVisible) OrElse (configuracionesNombre = "0" AndAlso nombreVisible <> "0") Then Return RevisionDocumentoImportacion.Incompleta("CONFIGURACION_NOMBRE_NO_VERIFICABLE", "DOCUMENTO:NOMBRE_TECNICO")
        If Not nombrePresente AndAlso nombreVisible = "1" Then Return RevisionDocumentoImportacion.Incompleta("CONFIGURACION_NOMBRE_NO_VERIFICABLE", "DOCUMENTO:NOMBRE_TECNICO")
        Dim nombreFisico = If(filas.Rows(0).IsNull("nombre"), "", Convert.ToString(filas.Rows(0)("nombre"), CultureInfo.InvariantCulture))
        Dim esperados As New Dictionary(Of String, String)(StringComparer.Ordinal) From {{"documento", resultado.DocumentoId}, {"inventario", resultado.InventarioId}, {"expediente", identidad.ExpedienteId}, {"usuario", contexto.UsuarioRef}, {"nombre", comando.NombreEfectivo}, {"gabinete", c.GabineteId.Value.ToString(CultureInfo.InvariantCulture)}, {"documento_inventario", resultado.DocumentoId}, {"expediente_inventario", identidad.ExpedienteId}, {"empresa", contexto.AmbitoRef}, {"usuario_inventario", contexto.UsuarioRef}, {"gabinete_nombre", datos.GabineteNombre}, {"tipologia", comando.TipologiaId}, {"clase", datos.ClaseDocumentoId}, {"segundo_nombre", comando.NombreEfectivo}, {"expediente_indice", identidad.ExpedienteId}, {"inventario_indice", resultado.InventarioId}, {"nombre_indice", comando.NombreEfectivo}}
        'Solo admitir vacio/NULL cuando el catalogo no lo incluye como visible.
        If usarNombreListado AndAlso comando.NombreListadoDocumental IsNot Nothing Then esperados("segundo_nombre") = comando.NombreListadoDocumental
        'Un nombre diferente no vacio sigue siendo discrepancia.
        If nombreVisible = "0" AndAlso nombreFisico = "" Then esperados.Remove("nombre")
        For indice = 0 To datos.Campos.Count - 1
            esperados.Add("valor_" & indice.ToString(CultureInfo.InvariantCulture), datos.Campos(indice).Valor)
        Next
        esperados.Add("tipo_archivo", datos.TipoArchivoId)
        esperados.Add("formato_inventario", ".PDF") : esperados.Add("formato_indice", ".PDF")
        Dim comparaciones As New List(Of CampoRevisionDocumentoImportacion)
        For Each par In esperados
            If Not filas.Columns.Contains(par.Key) Then Return RevisionDocumentoImportacion.Incompleta("COLUMNA_DOCUMENTAL_AUSENTE", CampoComprobacion(par.Key, datos))
            Dim esDecimal = False
            If par.Key.StartsWith("valor_", StringComparison.Ordinal) Then
                Dim campo = datos.Campos(Integer.Parse(par.Key.Substring(6), CultureInfo.InvariantCulture))
                esDecimal = comando.ValoresAlmacenamiento.Single(Function(v) v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = campo.Referencia).TipoValor = "DECIMAL"
            End If
            comparaciones.Add(New CampoRevisionDocumentoImportacion(par.Key, CampoComprobacion(par.Key, datos), If(filas.Rows(0).IsNull(par.Key), Nothing, Convert.ToString(filas.Rows(0)(par.Key), CultureInfo.InvariantCulture)), par.Value, esDecimal))
        Next
        Return RevisionDocumentoImportacion.Comparar(comparaciones)
    End Function

    Private Shared Function ComprobacionFallida(motivo As String, campo As String) As Boolean
        DiagnosticoOperacionImportacion.RegistrarMotivo(motivo, "ALMACENAMIENTO", "VERIFICACION_DOCUMENTO", campo)
        Return False
    End Function
    Private Shared Function CampoComprobacion(clave As String, datos As DatosAlmacenamientoImportacion) As String
        If clave.StartsWith("valor_", StringComparison.Ordinal) Then Return "INDICE_GABINETE:" & datos.Campos(Integer.Parse(clave.Substring(6), CultureInfo.InvariantCulture)).Referencia
        Select Case clave
            Case "segundo_nombre" : Return "DOCUMENTO:NOMBRE_LISTADO"
            Case "nombre" : Return "DOCUMENTO:NOMBRE_TECNICO"
            Case "formato_indice", "formato_inventario", "tipo_archivo" : Return "DOCUMENTO:FORMATO"
            Case "tipologia" : Return "TIPOLOGIA:TIPO_DOCUMENTAL"
            Case "clase" : Return "DOCUMENTO:CLASIFICACION"
            Case "gabinete", "gabinete_nombre" : Return "DOCUMENTO:GABINETE"
            Case "nombre_indice", "expediente_indice", "inventario_indice" : Return "DOCUMENTO:INCORPORACION"
            Case Else : Return "DOCUMENTO:IDENTIDAD"
        End Select
    End Function
End Class
