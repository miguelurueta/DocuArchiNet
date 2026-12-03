Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Linq

Public Partial Class CoordinadorImportacionCarpetas
    Private ReadOnly _correccionesIndices As ICorreccionIndicesImportacionRepository
    Private ReadOnly _camposIndices As Func(Of ContextoImportacionCarpetas, SnapshotPerfilImportacionOperativa, ArchivoImportacionCarpetas, List(Of CampoCorreccionIndiceImportacion))
    Private ReadOnly _validarProyeccionIndices As Action(Of ContextoImportacionCarpetas, SnapshotPerfilImportacionOperativa, ArchivoImportacionCarpetas)

    Public Sub New(identidad As Func(Of ContextoImportacionCarpetas), repositorio As IControlLoteImportacionRepository, destino As Func(Of String, ContextoImportacionCarpetas), autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion), correcciones As ICorreccionNombreImportacionRepository, validarNombre As Func(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion, String, List(Of String)), validarProyeccion As Action(Of ContextoImportacionCarpetas, SnapshotPerfilImportacionOperativa, ArchivoImportacionCarpetas), original As Func(Of LoteImportacionCarpetas, ArchivoImportacionCarpetas, IAlmacenStagingImportacion), indices As ICorreccionIndicesImportacionRepository, campos As Func(Of ContextoImportacionCarpetas, SnapshotPerfilImportacionOperativa, ArchivoImportacionCarpetas, List(Of CampoCorreccionIndiceImportacion)), validarIndices As Action(Of ContextoImportacionCarpetas, SnapshotPerfilImportacionOperativa, ArchivoImportacionCarpetas))
        Me.New(identidad, repositorio, destino, autorizar, correcciones, validarNombre, validarProyeccion, original)
        If indices Is Nothing OrElse campos Is Nothing OrElse validarIndices Is Nothing Then Throw New ArgumentNullException()
        _correccionesIndices = indices : _camposIndices = campos : _validarProyeccionIndices = validarIndices
    End Sub

    Private Function VistaIndicesAutorizada(loteId As String, archivoId As String, clave As String) As VistaCorreccionIndicesImportacion
        If _correccionesIndices Is Nothing Then Throw New PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE", "La corrección de índices no está disponible.")
        Dim autorizada = VistaNombreAutorizada(loteId, archivoId, Nothing)
        If clave IsNot Nothing AndAlso Not CorreccionNombreImportacion.ClaveValida(clave) Then Throw NoPermitida()
        Dim vista = _correccionesIndices.ConsultarIndices(autorizada.Lote.Contexto, loteId, archivoId, clave)
        If vista Is Nothing OrElse vista.Base Is Nothing OrElse vista.Base.Lote Is Nothing OrElse vista.Base.Raiz Is Nothing OrElse vista.Base.Archivo Is Nothing OrElse vista.Base.Lote.LoteId <> loteId OrElse vista.Base.Archivo.ArchivoId <> archivoId OrElse vista.Base.Raiz.LoteId <> loteId OrElse vista.Base.Archivo.RaizId <> vista.Base.Raiz.RaizId OrElse Not MismoContextoControl(autorizada.Lote.Contexto, vista.Base.Lote.Contexto) Then Throw Denegado()
        ReautorizarFase(vista.Base.Lote.Contexto, vista.Base.Lote.Snapshot.Configuracion)
        Return vista
    End Function

    Private Shared Function BloqueoIndices(vista As VistaCorreccionIndicesImportacion) As String
        If vista Is Nothing OrElse Not vista.EsquemaDisponible Then Return "ESQUEMA_NO_DISPONIBLE"
        If vista.Base IsNot Nothing AndAlso vista.Base.Lote IsNot Nothing AndAlso vista.Base.Archivo IsNot Nothing AndAlso vista.Base.Lote.ControlArchivos IsNot Nothing AndAlso Not vista.Base.Archivo.ProcedenciaVerificada Then Return "CORRECCION_NO_PERMITIDA"
        Return CorreccionNombreImportacion.MotivoBloqueo(vista.Base)
    End Function

    Public Function ConsultarCorreccionIndices(s As ConsultarCorreccionIndicesSolicitud) As CorreccionIndicesArchivoResultado
        If s Is Nothing Then Throw NoPermitida()
        Dim vista = VistaIndicesAutorizada(s.loteId, s.archivoId, s.claveOperacion), base = vista.Base, archivo = base.Archivo
        Dim codigo = BloqueoIndices(vista), campos = _camposIndices(base.Lote.Contexto, base.Lote.Snapshot, archivo)
        If codigo Is Nothing AndAlso campos.Count = 0 Then codigo = "CORRECCION_NO_PERMITIDA"
        If codigo Is Nothing Then
            Try
                Using retenido = _originalNombre(base.Lote, archivo).ConservarVerificado(base.Lote.Contexto)
                    ComprobarRetencionNombre(archivo, retenido)
                End Using
            Catch ex As OriginalNoComprobadoImportacionException
                codigo = "ORIGINAL_NO_COMPROBADO"
            End Try
        End If
        Return New CorreccionIndicesArchivoResultado With {.loteId = base.Lote.LoteId, .archivoId = archivo.ArchivoId, .nombreOriginal = archivo.NombreOriginal,
            .nombreEfectivo = CorreccionNombreImportacion.NombreEfectivo(archivo), .revisionArchivo = archivo.Revision, .revisionLote = base.Lote.Revision,
            .versionIndices = If(vista.Vigente Is Nothing, 0UI, vista.Vigente.Indices.Version), .versionNombre = If(base.Vigente Is Nothing, 0UI, base.Vigente.Nombre.Version),
            .elegible = codigo Is Nothing, .codigo = If(codigo, "OK"), .campos = campos,
            .resultadoOperacion = If(vista.ResultadoOperacion Is Nothing, Nothing, ProyectarOperacionIndices(vista.ResultadoOperacion))}
    End Function

    Public Function CorregirIndicesArchivo(s As CorregirIndicesArchivoSolicitud) As CorreccionIndicesOperacionResultado
        CorreccionIndicesImportacion.ValidarSolicitud(s)
        Dim vista = VistaIndicesAutorizada(s.loteId, s.archivoId, s.claveOperacion), base = vista.Base, contexto = base.Lote.Contexto
        Dim reautorizar As Action = Sub() ReautorizarFase(contexto, base.Lote.Snapshot.Configuracion)
        If vista.ResultadoOperacion IsNot Nothing Then Return ProyectarOperacionIndices(_correccionesIndices.CorregirIndices(contexto, vista, s, Nothing, New List(Of String)(), reautorizar))
        Dim bloqueo = BloqueoIndices(vista)
        If bloqueo IsNot Nothing Then Throw New PerfilImportacionException(bloqueo, "Actualiza el archivo y revisa sus intentos antes de corregir los índices.")
        Dim proyectado = CorreccionNombreImportacion.ClonarArchivo(base.Archivo), camposNombre As New List(Of String)()
        If s.nombrePropuesto IsNot Nothing Then
            camposNombre = _validarNombreDestino(contexto, base.Lote.Snapshot.Configuracion, s.nombrePropuesto).Where(Function(id) base.Lote.Snapshot.Reglas.Any(Function(r) r.DestinoTipo = "INDICE_GABINETE" AndAlso r.DestinoRef = id)).ToList()
            proyectado.NombreAlmacenamiento = CorreccionNombreImportacion.CrearNombre(proyectado.ArchivoId, s.versionNombreEsperada + 1UI, s.nombrePropuesto, camposNombre)
        End If
        Dim propuesta = ProponerIndices(base.Archivo, s, _camposIndices(contexto, base.Lote.Snapshot, base.Archivo))
        proyectado.IndicesAlmacenamiento = propuesta
        _validarProyeccionIndices(contexto, base.Lote.Snapshot, proyectado)
        Using retenido = _originalNombre(base.Lote, base.Archivo).ConservarVerificado(contexto)
            ComprobarRetencionNombre(base.Archivo, retenido)
            Dim validar As Action = Sub()
                reautorizar()
                ProponerIndices(base.Archivo, s, _camposIndices(contexto, base.Lote.Snapshot, base.Archivo))
                _validarProyeccionIndices(contexto, base.Lote.Snapshot, proyectado)
            End Sub
            Return ProyectarOperacionIndices(_correccionesIndices.CorregirIndices(contexto, vista, s, propuesta, camposNombre, validar))
        End Using
    End Function

    Friend Shared Function ProponerIndices(archivo As ArchivoImportacionCarpetas, s As CorregirIndicesArchivoSolicitud, campos As List(Of CampoCorreccionIndiceImportacion)) As IndicesAlmacenamientoImportacion
        CorreccionIndicesImportacion.ValidarSolicitud(s)
        If campos Is Nothing OrElse campos.Select(Function(c) c.destinoRef).Distinct(StringComparer.Ordinal).Count() <> campos.Count Then Throw CorreccionIndicesImportacion.Invalida()
        Dim valores = ProyeccionValoresAlmacenamientoImportacion.Valores(archivo), mapa As New Dictionary(Of String, String)(StringComparer.Ordinal), capacidades As New Dictionary(Of String, String)(StringComparer.Ordinal)
        If archivo.IndicesAlmacenamiento IsNot Nothing Then
            For Each valor In archivo.IndicesAlmacenamiento.Valores
                mapa.Add(valor.DestinoRef, valor.Valor)
                capacidades.Add(valor.DestinoRef, valor.CapacidadHash)
            Next
        End If
        For Each cambio In s.cambios
            Dim campo = campos.SingleOrDefault(Function(c) c.destinoRef = cambio.destinoRef)
            If campo Is Nothing Then Throw New PerfilImportacionException("CORRECCION_NO_PERMITIDA", "El campo no admite corrección manual en este archivo.")
            If Not CorreccionIndicesImportacion.HashValido(campo.capacidadHash) OrElse campo.capacidadHash <> cambio.capacidadEsperada Then Throw New PerfilImportacionException("CONFLICTO_REVISION", "La capacidad del campo cambió. Actualiza su revisión antes de confirmar.")
            Dim previo = valores.SingleOrDefault(Function(v) v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = cambio.destinoRef)
            If previo Is Nothing OrElse Not String.Equals(previo.Valor, cambio.valorAnteriorEsperado, StringComparison.Ordinal) Then Throw New PerfilImportacionException("CONFLICTO_REVISION", "El valor cambió. Actualiza el archivo antes de confirmar.")
            Dim capacidad As New OpcionPerfilImportacion With {.Tipo = campo.tipo, .Longitud = campo.longitudMaxima, .Requerida = campo.obligatorio, .Charset = campo.charset}
            Dim causa As String = Nothing
            If campo.tipo <> "TEXTO" OrElse Not PerfilImportacionCatalogAdapter.ValorCompatible(capacidad, cambio.valorPropuesto) Then causa = "INDICE_INCOMPATIBLE"
            Try
                ComandoCreacionExpedienteImportacion.TextoLegacy(cambio.valorPropuesto, False)
            Catch ex As PerfilImportacionException
                If causa Is Nothing Then causa = "TEXTO_LEGACY_INVALIDO"
            End Try
            If causa IsNot Nothing Then Throw New ConfiguracionPerfilImportacionException(New List(Of IncidenciaPerfilImportacion) From {New IncidenciaPerfilImportacion("INDICE_GABINETE:" & cambio.destinoRef, causa, "El valor propuesto no es compatible con el campo de destino.")})
            mapa(cambio.destinoRef) = cambio.valorPropuesto
            capacidades(cambio.destinoRef) = cambio.capacidadEsperada
        Next
        Return CorreccionIndicesImportacion.Crear(archivo, s.versionIndicesEsperada + 1UI, mapa.Select(Function(p) New ValorIndiceCorregidoImportacion With {.DestinoRef = p.Key, .CapacidadHash = capacidades(p.Key), .Valor = p.Value}).ToList())
    End Function

    Private Shared Function ProyectarOperacionIndices(registro As CorreccionIndicesRegistroImportacion) As CorreccionIndicesOperacionResultado
        If registro Is Nothing Then Throw NoPermitida()
        Return New CorreccionIndicesOperacionResultado With {.claveOperacion = registro.ClaveOperacion, .archivoId = registro.ArchivoId, .versionIndices = registro.Indices.Version, .versionNombre = registro.VersionNombre, .revisionArchivo = registro.RevisionArchivo, .revisionLote = registro.RevisionLote}
    End Function
End Class
