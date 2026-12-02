Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Linq

Public Partial Class CoordinadorImportacionCarpetas
    Private ReadOnly _correccionesNombre As ICorreccionNombreImportacionRepository
    Private ReadOnly _validarNombreDestino As Func(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion, String, List(Of String))
    Private ReadOnly _originalNombre As Func(Of LoteImportacionCarpetas, ArchivoImportacionCarpetas, IAlmacenStagingImportacion)
    Private ReadOnly _validarProyeccionNombre As Action(Of ContextoImportacionCarpetas, SnapshotPerfilImportacionOperativa, ArchivoImportacionCarpetas)

    Public Sub New(identidad As Func(Of ContextoImportacionCarpetas), repositorio As IControlLoteImportacionRepository, destino As Func(Of String, ContextoImportacionCarpetas), autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion), correcciones As ICorreccionNombreImportacionRepository, validarNombre As Func(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion, String, List(Of String)), validarProyeccion As Action(Of ContextoImportacionCarpetas, SnapshotPerfilImportacionOperativa, ArchivoImportacionCarpetas), original As Func(Of LoteImportacionCarpetas, ArchivoImportacionCarpetas, IAlmacenStagingImportacion))
        Me.New(identidad, repositorio, destino, autorizar)
        If correcciones Is Nothing OrElse validarNombre Is Nothing OrElse validarProyeccion Is Nothing OrElse original Is Nothing Then Throw New ArgumentNullException()
        _correccionesNombre = correcciones : _validarNombreDestino = validarNombre : _originalNombre = original
        _validarProyeccionNombre = validarProyeccion
    End Sub

    Private Function VistaNombreAutorizada(loteId As String, archivoId As String, clave As String) As VistaCorreccionNombreImportacion
        If _correccionesNombre Is Nothing Then Throw New PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE", "La corrección no está disponible.")
        If Not ValidadorPerfilImportacion.ReferenciaValida(loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(archivoId) OrElse (clave IsNot Nothing AndAlso Not CorreccionNombreImportacion.ClaveValida(clave)) Then Throw NoPermitida()
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw Denegado()
        Dim referencia = _repositorio.ObtenerContextoLote(identidad, loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef Then Throw Denegado()
        Dim contexto = _destino(referencia.NivelRef)
        If Not MismoContextoControl(contexto, referencia) Then Throw Denegado()
        Dim lote = _repositorio.ObtenerLote(contexto, loteId)
        If lote Is Nothing OrElse Not MismoContextoControl(contexto, lote.Contexto) Then Throw Denegado()
        ReautorizarFase(contexto, lote.Snapshot.Configuracion)
        Dim vista = _correccionesNombre.ConsultarCorreccion(contexto, loteId, archivoId, clave)
        If vista Is Nothing OrElse vista.Lote Is Nothing OrElse vista.Archivo Is Nothing OrElse vista.Raiz Is Nothing OrElse vista.Lote.LoteId <> loteId OrElse vista.Archivo.ArchivoId <> archivoId OrElse vista.Archivo.RaizId <> vista.Raiz.RaizId OrElse vista.Raiz.LoteId <> loteId OrElse Not MismoContextoControl(contexto, vista.Lote.Contexto) Then Throw Denegado()
        ReautorizarFase(contexto, vista.Lote.Snapshot.Configuracion)
        DiagnosticoOperacionImportacion.VincularDiagnostico(contexto, vista.Lote.LoteId, vista.Raiz.RaizId, vista.Archivo.ArchivoId, planId:=vista.Lote.PlanId)
        Return vista
    End Function

    Public Function ConsultarCorreccionNombre(s As ConsultarCorreccionNombreSolicitud) As CorreccionNombreArchivoResultado
        If s Is Nothing Then Throw NoPermitida()
        Dim vista = VistaNombreAutorizada(s.loteId, s.archivoId, s.claveOperacion)
        Dim resultado = ProyectarNombre(vista)
        If resultado.elegible Then
            Try
                Using retenido = _originalNombre(vista.Lote, vista.Archivo).ConservarVerificado(vista.Lote.Contexto)
                    ComprobarRetencionNombre(vista.Archivo, retenido)
                End Using
            Catch ex As OriginalNoComprobadoImportacionException
                resultado.elegible = False : resultado.codigo = "ORIGINAL_NO_COMPROBADO"
            End Try
        End If
        Return resultado
    End Function

    Public Function CorregirNombreArchivo(s As CorregirNombreArchivoSolicitud) As CorreccionNombreOperacionResultado
        CorreccionNombreImportacion.ValidarSolicitud(s)
        Dim vista = VistaNombreAutorizada(s.loteId, s.archivoId, s.claveOperacion), contexto = vista.Lote.Contexto
        Dim reautorizar As Action = Sub() ReautorizarFase(contexto, vista.Lote.Snapshot.Configuracion)
        'Replay autorizado antes de requerir un original todavía disponible:
        'puede tratarse de un acuse perdido seguido de un guardado confirmado.
        If vista.ResultadoOperacion IsNot Nothing Then Return ProyectarOperacionNombre(_correccionesNombre.CorregirNombre(contexto, vista, s, New List(Of String)(), reautorizar))
        Dim bloqueo = CorreccionNombreImportacion.MotivoBloqueo(vista)
        If bloqueo IsNot Nothing Then Throw New PerfilImportacionException(bloqueo, "Actualiza el archivo y revisa sus intentos antes de corregir el nombre.")
        Dim campos = _validarNombreDestino(contexto, vista.Lote.Snapshot.Configuracion, s.nombrePropuesto)
        campos = campos.Where(Function(id) vista.Lote.Snapshot.Reglas.Any(Function(r) r.DestinoTipo = "INDICE_GABINETE" AndAlso r.DestinoRef = id)).ToList()
        If vista.Archivo.ValoresEfectivosFijados Then
            Dim proyectado = CorreccionNombreImportacion.ClonarArchivo(vista.Archivo)
            proyectado.NombreAlmacenamiento = CorreccionNombreImportacion.CrearNombre(proyectado.ArchivoId, s.versionCorreccionEsperada + 1UI, s.nombrePropuesto, campos)
            _validarProyeccionNombre(contexto, vista.Lote.Snapshot, proyectado)
        End If
        Using retenido = _originalNombre(vista.Lote, vista.Archivo).ConservarVerificado(contexto)
            ComprobarRetencionNombre(vista.Archivo, retenido)
            reautorizar()
            Return ProyectarOperacionNombre(_correccionesNombre.CorregirNombre(contexto, vista, s, campos, reautorizar))
        End Using
    End Function

    Private Shared Sub ComprobarRetencionNombre(archivo As ArchivoImportacionCarpetas, retenido As IRetencionVerificadaImportacion)
        If retenido Is Nothing OrElse retenido.Recepcion Is Nothing OrElse retenido.Recepcion.StagingRef <> archivo.StagingRef OrElse retenido.Recepcion.ContenidoHash <> archivo.ContenidoHash OrElse retenido.Recepcion.BytesRecibidos <> archivo.BytesPrevistos Then Throw New PerfilImportacionException("ORIGINAL_NO_COMPROBADO", "El PDF recibido debe conservarse íntegro para corregir su nombre.")
    End Sub

    Private Shared Function ProyectarNombre(vista As VistaCorreccionNombreImportacion) As CorreccionNombreArchivoResultado
        Dim codigo = CorreccionNombreImportacion.MotivoBloqueo(vista)
        Return New CorreccionNombreArchivoResultado With {.loteId = vista.Lote.LoteId, .archivoId = vista.Archivo.ArchivoId,
            .nombreOriginal = vista.Archivo.NombreOriginal, .nombreEfectivo = If(vista.Vigente Is Nothing, vista.Archivo.NombreOriginal, vista.Vigente.Nombre.Nombre),
            .versionCorreccion = If(vista.Vigente Is Nothing, 0UI, vista.Vigente.Nombre.Version),
            .revisionArchivo = vista.Archivo.Revision, .revisionLote = vista.Lote.Revision,
            .elegible = codigo Is Nothing, .codigo = If(codigo, "OK"), .requiereIndices = Not vista.Archivo.ValoresEfectivosFijados,
            .resultadoOperacion = If(vista.ResultadoOperacion Is Nothing, Nothing, ProyectarOperacionNombre(vista.ResultadoOperacion))}
    End Function

    Private Shared Function ProyectarOperacionNombre(registro As CorreccionNombreRegistroImportacion) As CorreccionNombreOperacionResultado
        If registro Is Nothing Then Throw NoPermitida()
        Return New CorreccionNombreOperacionResultado With {.claveOperacion = registro.ClaveOperacion, .nombre = registro.Nombre.Nombre, .versionCorreccion = registro.Nombre.Version, .revisionArchivo = registro.RevisionArchivo, .revisionLote = registro.RevisionLote}
    End Function
End Class
