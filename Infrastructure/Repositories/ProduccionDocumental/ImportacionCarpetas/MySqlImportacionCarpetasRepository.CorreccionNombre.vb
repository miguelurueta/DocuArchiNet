Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Implements ICorreccionNombreImportacionRepository
    Private Const EventoCorreccionNombre As String = "CORREGIR_NOMBRE_ARCHIVO"
    Private Const TablasNombre As String = "'ra_integracion_nombre_correccion','ra_integracion_intento_nombre'"

    Public Function ConsultarCorreccion(contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, clave As String) As VistaCorreccionNombreImportacion Implements ICorreccionNombreImportacionRepository.ConsultarCorreccion
        AutorizarOperacion(contexto) : IdOperacion(loteId) : IdOperacion(archivoId)
        If clave IsNot Nothing AndAlso Not CorreccionNombreImportacion.ClaveValida(clave) Then Throw SolicitudInvalida()
        Return Operar(Function(conexion, tx) CargarVistaCorreccionNombre(conexion, tx, contexto, loteId, archivoId, clave))
    End Function

    Private Shared Function CargarVistaCorreccionNombre(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, clave As String) As VistaCorreccionNombreImportacion
        Dim lote = BloquearLoteRecepcion(conexion, tx, contexto, loteId)
        Dim archivo = CargarArchivoRecepcion(conexion, tx, contexto, loteId, archivoId, False)
        Dim raiz = CargarRaizControl(conexion, tx, loteId, archivo.RaizId)
        archivo = CargarArchivoRecepcion(conexion, tx, contexto, loteId, archivoId, True)
        Dim vista As New VistaCorreccionNombreImportacion With {.Lote = lote, .Raiz = raiz, .Archivo = archivo, .EsquemaDisponible = EsquemaNombreDisponible(conexion, tx)}
        Dim marcado = HayCorreccionNombre(conexion, tx, loteId, archivoId)
        If marcado AndAlso Not vista.EsquemaDisponible Then Throw CorreccionNombreImportacion.Invalida()
        If vista.EsquemaDisponible Then
            vista.Vigente = LeerCorreccionNombre(conexion, tx, contexto, loteId, archivo, Nothing)
            If marcado <> (vista.Vigente IsNot Nothing) Then Throw CorreccionNombreImportacion.Invalida()
            If clave IsNot Nothing Then vista.ResultadoOperacion = LeerCorreccionNombre(conexion, tx, contexto, loteId, archivo, clave)
        End If
        Dim bloqueo = LeerTablaConsulta(conexion, tx,
            "SELECT EXISTS(SELECT 1 FROM ra_integracion_intento WHERE lote_id=@lote AND estado IN ('RESERVADO','EN_CURSO','INCIERTO')) OR EXISTS(SELECT 1 FROM ra_integracion_raiz WHERE lote_id=@lote AND (intento_activo_id IS NOT NULL OR estado IN ('CREANDO','INCIERTO'))) OR EXISTS(SELECT 1 FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE r.lote_id=@lote AND (a.intento_activo_id IS NOT NULL OR a.estado_efecto IN ('EN_CURSO','INCIERTO') OR a.estado_recepcion IN ('RECIBIENDO','INCIERTO'))) AS bloqueo", New Object() {"@lote", IdOperacion(loteId)})
        vista.HayEscritoresOIncertidumbre = bloqueo.Rows.Count <> 1 OrElse Convert.ToBoolean(bloqueo.Rows(0)("bloqueo"), CultureInfo.InvariantCulture)
        vista.HistorialSinInicio = HistorialNombreSinInicio(conexion, tx, contexto, loteId, archivoId)
        archivo.NombreAlmacenamiento = If(vista.Vigente Is Nothing, Nothing, vista.Vigente.Nombre)
        CompletarIndicesArchivo(conexion, tx, contexto, loteId, archivo, Nothing)
        If lote.ControlArchivos IsNot Nothing Then
            Try
                Dim seguridad = CargarSeguridadContinuidad(conexion, tx, contexto, loteId)
                VerificarArchivoFocal(conexion, tx, lote, raiz, archivo)
                vista.CapacidadIndependiente = seguridad.Motivo Is Nothing AndAlso MotivoRecursoContinuidad(lote, raiz, archivo) Is Nothing AndAlso vista.HistorialSinInicio
                If vista.CapacidadIndependiente Then vista.SeguridadIndependienteHash = ContinuidadSeguraImportacion.Huella(seguridad)
            Catch ex As PerfilImportacionException
                vista.CapacidadIndependiente = False
            End Try
        End If
        Return vista
    End Function

    Private Shared Function HistorialNombreSinInicio(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String) As Boolean
        Dim intentos = LeerTablaConsulta(conexion, tx, "SELECT intento_id,fase FROM ra_integracion_intento WHERE lote_id=@lote AND archivo_id=@archivo AND fase IN ('ALMACENAR','INCORPORAR') ORDER BY intento_id LIMIT 201", New Object() {"@lote", IdOperacion(loteId), "@archivo", IdOperacion(archivoId)})
        If intentos.Rows.Count > 200 Then Return False
        For Each fila As DataRow In intentos.Rows
            If Texto(fila, "fase") <> "ALMACENAR" Then Return False
            Dim vista = CargarRecuperacionDocumentoV2(conexion, tx, contexto, loteId, Texto(fila, "intento_id"))
            If Not ClasificarCierreSinInvocacion(vista) Then Return False
        Next
        Return True
    End Function

    'Compartido por el editor de nombre y el editor de índices (que carga esta
    'misma vista). Un código final aislado nunca acredita ausencia de invocación.
    Friend Shared Function ClasificarCierreSinInvocacion(vista As VistaRecuperacionDocumentoV2Importacion) As Boolean
        If vista Is Nothing OrElse vista.Operacion Is Nothing OrElse vista.Operacion.Intento Is Nothing OrElse vista.Operacion.Diario Is Nothing OrElse vista.Operacion.Lote Is Nothing OrElse vista.Operacion.Lote.Contexto Is Nothing OrElse vista.Operacion.Archivo Is Nothing OrElse vista.Operacion.Raiz Is Nothing Then Return False
        If Not {"accion", "codigo", "detalle_doc", "recurso_tipo", "recurso_id", "lote_id", "intento_id", "actor_ref"}.All(Function(c) vista.Operacion.Diario.Columns.Contains(c)) Then Return False
        Dim o = vista.Operacion, i = o.Intento, resultado = i.Resultado
        If resultado Is Nothing OrElse i.Estado <> "RECHAZADO" OrElse i.FinUtc Is Nothing OrElse i.EjecutorRef <> "WEB_DOCUMENTO" OrElse i.Fase <> "ALMACENAR" OrElse resultado.Estado <> "RECHAZADO" OrElse resultado.DocumentoId IsNot Nothing OrElse resultado.InventarioId IsNot Nothing OrElse o.Evidencia <> PerfilImportacionJson.Escribir(resultado) Then Return False
        Try
            CoordinadorImportacionCarpetas.ValidarVistaRecuperacionV2(vista, o.Lote.Contexto, o.Lote.LoteId, i.IntentoId)
            If resultado.Codigo = "EJECUCION_CERRADA_SIN_INVOCACION" Then Return vista.CreacionVerificada AndAlso LeerHistorialPreparado(vista) IsNot Nothing
            If resultado.Codigo <> "RESERVA_CERRADA_SIN_INICIO" OrElse o.Diario.Rows.Count <> 2 Then Return False
            If PerfilImportacionJson.Escribir(resultado.Expediente) <> PerfilImportacionJson.Escribir(o.Raiz.IdentidadExpediente) OrElse resultado.OrigenGabinete <> o.Lote.Snapshot.Configuracion.OrigenGabinete OrElse resultado.GabineteId <> o.Lote.Snapshot.Configuracion.GabineteId.Value.ToString(CultureInfo.InvariantCulture) OrElse PerfilImportacionJson.Escribir(resultado.ValoresEfectivos) <> PerfilImportacionJson.Escribir(o.Archivo.ValoresEfectivos) Then Return False
            Dim reserva = o.Diario.Rows(0), cierre = o.Diario.Rows(1)
            If Texto(reserva, "accion") <> "RESERVAR_INTENTO" OrElse Texto(reserva, "codigo") <> "INTENTO_RESERVADO" OrElse Texto(cierre, "accion") <> "CERRAR_RESERVA_SIN_INICIO" OrElse Texto(cierre, "codigo") <> resultado.Codigo OrElse Texto(cierre, "detalle_doc") <> o.Evidencia Then Return False
            For Each evento As DataRow In o.Diario.Rows
                If Texto(evento, "recurso_tipo") <> "ARCHIVO" OrElse Texto(evento, "recurso_id") <> o.Archivo.ArchivoId OrElse Texto(evento, "lote_id") <> o.Lote.LoteId OrElse Texto(evento, "intento_id") <> i.IntentoId OrElse Texto(evento, "actor_ref") <> o.Lote.Contexto.UsuarioRef Then Return False
            Next
            Return True
        Catch ex As PerfilImportacionException
            Return False
        End Try
    End Function

    Public Function CorregirNombre(contexto As ContextoImportacionCarpetas, esperada As VistaCorreccionNombreImportacion, solicitud As CorregirNombreArchivoSolicitud, camposNombre As List(Of String), reautorizar As Action) As CorreccionNombreRegistroImportacion Implements ICorreccionNombreImportacionRepository.CorregirNombre
        AutorizarOperacion(contexto) : CorreccionNombreImportacion.ValidarSolicitud(solicitud)
        If esperada Is Nothing OrElse reautorizar Is Nothing Then Throw SolicitudInvalida()
        Return OperarConContinuidad(contexto, solicitud.loteId, Function(conexion, tx)
            Dim actual = CargarVistaCorreccionNombre(conexion, tx, contexto, solicitud.loteId, solicitud.archivoId, solicitud.claveOperacion)
            reautorizar()
            Dim instante = Ahora()
            Dim registro = PrepararCorreccionNombre(contexto, esperada, actual, solicitud, camposNombre, instante)
            If actual.ResultadoOperacion IsNot Nothing Then Return registro
            PersistirCorreccionNombre(conexion, tx, contexto, registro, instante)
            Using cmd = ComandoOperacion(conexion, tx, "UPDATE ra_integracion_archivo SET revision=revision+1,actualizado_utc=@instante WHERE archivo_id=@archivo AND raiz_id=@raiz AND revision=@revision AND estado_recepcion='RECIBIDO' AND estado_efecto='NO_INICIADO' AND intento_activo_id IS NULL AND resultado_doc IS NULL", "@instante", instante, "@archivo", IdOperacion(registro.ArchivoId), "@raiz", IdOperacion(registro.RaizId), "@revision", registro.RevisionArchivoAnterior)
                UnaFila(cmd.ExecuteNonQuery())
            End Using
            Using cmd = ComandoOperacion(conexion, tx, "UPDATE ra_integracion_lote SET revision=revision+1,actualizado_utc=@instante WHERE lote_id=@lote AND revision=@revision AND estado=@estado AND detencion_solicitada=@detencion", "@instante", instante, "@lote", IdOperacion(registro.LoteId), "@revision", registro.RevisionLoteAnterior, "@estado", actual.Lote.Estado, "@detencion", actual.Lote.DetencionSolicitada)
                UnaFila(cmd.ExecuteNonQuery())
            End Using
            Return registro
        End Function, Function(conexion, tx) CargarVistaCorreccionNombre(conexion, tx, contexto, solicitud.loteId, solicitud.archivoId, solicitud.claveOperacion).ResultadoOperacion IsNot Nothing, True)
    End Function

    Private Sub PersistirCorreccionNombre(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, registro As CorreccionNombreRegistroImportacion, instante As DateTime)
        Dim documento = PerfilImportacionJson.Escribir(registro), eventoId As UInteger
        Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,NULL,'ARCHIVO',@archivo,@accion,'NOMBRE_CORREGIDO',@actor,@instante,@detalle)", "@lote", IdOperacion(registro.LoteId), "@archivo", IdOperacion(registro.ArchivoId), "@accion", EventoCorreccionNombre, "@actor", contexto.UsuarioRef, "@instante", instante, "@detalle", documento)
            If _observadorConfirmacion IsNot Nothing Then _observadorConfirmacion("CONTROL_ANTES_EVENTO", conexion, tx)
            UnaFila(cmd.ExecuteNonQuery()) : eventoId = Convert.ToUInt32(IdentidadInsertada(cmd), CultureInfo.InvariantCulture)
        End Using
        Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_nombre_correccion (archivo_id,version,lote_id,raiz_id,clave_operacion,solicitud_hash,datos_doc,evento_id,creado_utc) VALUES (@archivo,@version,@lote,@raiz,@clave,@hash,@doc,@evento,@instante)", "@archivo", IdOperacion(registro.ArchivoId), "@version", registro.Nombre.Version, "@lote", IdOperacion(registro.LoteId), "@raiz", IdOperacion(registro.RaizId), "@clave", registro.ClaveOperacion, "@hash", BytesHuella(registro.SolicitudHash), "@doc", documento, "@evento", eventoId, "@instante", instante)
            UnaFila(cmd.ExecuteNonQuery())
        End Using
    End Sub

    Friend Shared Function PrepararCorreccionNombre(contexto As ContextoImportacionCarpetas, esperada As VistaCorreccionNombreImportacion, actual As VistaCorreccionNombreImportacion, solicitud As CorregirNombreArchivoSolicitud, camposNombre As List(Of String), instante As DateTime) As CorreccionNombreRegistroImportacion
        AutorizarOperacion(contexto) : CorreccionNombreImportacion.ValidarSolicitud(solicitud)
        If esperada Is Nothing OrElse actual Is Nothing OrElse actual.Lote Is Nothing OrElse actual.Archivo Is Nothing OrElse actual.Raiz Is Nothing OrElse actual.Lote.LoteId <> solicitud.loteId OrElse actual.Archivo.ArchivoId <> solicitud.archivoId OrElse actual.Archivo.RaizId <> actual.Raiz.RaizId OrElse actual.Raiz.LoteId <> actual.Lote.LoteId OrElse PerfilImportacionJson.Escribir(actual.Lote.Contexto) <> PerfilImportacionJson.Escribir(contexto) Then Throw AccesoDenegado()
        Dim hash = CorreccionNombreImportacion.SolicitudHash(solicitud, contexto)
        If actual.ResultadoOperacion IsNot Nothing Then
            If actual.ResultadoOperacion.SolicitudHash <> hash Then Throw New PerfilImportacionException("OPERACION_REUTILIZADA", "La clave ya pertenece a otra corrección. Consulta su resultado.")
            Return actual.ResultadoOperacion
        End If
        Dim bloqueo = CorreccionNombreImportacion.MotivoBloqueo(actual)
        If bloqueo IsNot Nothing Then Throw New PerfilImportacionException(bloqueo, "El archivo no admite una corrección en este estado. Actualiza y revisa sus intentos.")
        Dim version = If(actual.Vigente Is Nothing, 0UI, actual.Vigente.Nombre.Version)
        If actual.Archivo.Revision <> solicitud.revisionArchivoEsperada OrElse actual.Lote.Revision <> solicitud.revisionLoteEsperada OrElse version <> solicitud.versionCorreccionEsperada OrElse PerfilImportacionJson.Escribir(esperada) <> PerfilImportacionJson.Escribir(actual) Then Throw ConflictoOperacion()
        Dim anterior = If(actual.Vigente Is Nothing, actual.Archivo.NombreOriginal, actual.Vigente.Nombre.Nombre)
        If String.Equals(anterior, solicitud.nombrePropuesto, StringComparison.Ordinal) Then Throw SolicitudInvalida()
        Dim registro As New CorreccionNombreRegistroImportacion With {.LoteId = actual.Lote.LoteId, .RaizId = actual.Raiz.RaizId, .ArchivoId = actual.Archivo.ArchivoId,
            .NombreOriginal = actual.Archivo.NombreOriginal, .NombreAnterior = anterior,
            .Nombre = CorreccionNombreImportacion.CrearNombre(actual.Archivo.ArchivoId, version + 1UI, solicitud.nombrePropuesto, camposNombre),
            .UsuarioRef = contexto.UsuarioRef, .AmbitoRef = contexto.AmbitoRef, .NivelRef = contexto.NivelRef, .SelloDestino = contexto.SelloDestino,
            .Motivo = solicitud.motivo, .ClaveOperacion = solicitud.claveOperacion, .SolicitudHash = hash,
            .RevisionArchivoAnterior = actual.Archivo.Revision, .RevisionLoteAnterior = actual.Lote.Revision,
            .RevisionArchivo = actual.Archivo.Revision + 1UI, .RevisionLote = actual.Lote.Revision + 1UI,
            .FechaUtc = instante.ToString("yyyy-MM-ddTHH:mm:ssZ", CultureInfo.InvariantCulture)}
        Return registro
    End Function

    Private Shared Function HayCorreccionNombre(conexion As MySqlConnection, tx As MySqlTransaction, loteId As String, archivoId As String) As Boolean
        Dim datos = LeerTablaConsulta(conexion, tx, "SELECT evento_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND accion=@accion ORDER BY evento_id LIMIT 1", New Object() {"@lote", IdOperacion(loteId), "@archivo", IdOperacion(archivoId), "@accion", EventoCorreccionNombre})
        Return datos.Rows.Count = 1
    End Function

    Private Shared Function LeerCorreccionNombre(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivo As ArchivoImportacionCarpetas, clave As String) As CorreccionNombreRegistroImportacion
        Dim sql = "SELECT n.*,e.accion,e.recurso_id,e.recurso_tipo,e.detalle_doc FROM ra_integracion_nombre_correccion n INNER JOIN ra_integracion_evento e ON e.evento_id=n.evento_id AND e.lote_id=n.lote_id WHERE n.archivo_id=@archivo AND n.lote_id=@lote"
        Dim parametros As New List(Of Object) From {"@archivo", IdOperacion(archivo.ArchivoId), "@lote", IdOperacion(loteId)}
        If clave IsNot Nothing Then
            sql &= " AND n.clave_operacion=@clave" : parametros.AddRange(New Object() {"@clave", clave})
        End If
        Dim tabla = LeerTablaConsulta(conexion, tx, sql & " ORDER BY n.version DESC LIMIT 1", parametros.ToArray())
        If tabla.Rows.Count = 0 Then Return Nothing
        Dim fila = tabla.Rows(0), registro = PerfilImportacionJson.Leer(Of CorreccionNombreRegistroImportacion)(CStr(fila("datos_doc")))
        CorreccionNombreImportacion.ValidarNombre(registro.Nombre, archivo.ArchivoId)
        If registro.LoteId <> loteId OrElse registro.ArchivoId <> archivo.ArchivoId OrElse registro.RaizId <> archivo.RaizId OrElse registro.NombreOriginal <> archivo.NombreOriginal OrElse registro.UsuarioRef <> contexto.UsuarioRef OrElse registro.AmbitoRef <> contexto.AmbitoRef OrElse registro.NivelRef <> contexto.NivelRef OrElse registro.SelloDestino <> contexto.SelloDestino OrElse registro.Nombre.Version <> Convert.ToUInt32(fila("version"), CultureInfo.InvariantCulture) OrElse registro.ClaveOperacion <> CStr(fila("clave_operacion")) OrElse registro.SolicitudHash <> Hexadecimal(DirectCast(fila("solicitud_hash"), Byte())) OrElse CStr(fila("accion")) <> EventoCorreccionNombre OrElse CStr(fila("recurso_tipo")) <> "ARCHIVO" OrElse Convert.ToString(fila("recurso_id"), CultureInfo.InvariantCulture) <> archivo.ArchivoId OrElse CStr(fila("detalle_doc")) <> CStr(fila("datos_doc")) Then Throw CorreccionNombreImportacion.Invalida()
        If clave Is Nothing Then
            Dim ultimo = LeerTablaConsulta(conexion, tx, "SELECT evento_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND accion=@accion ORDER BY evento_id DESC LIMIT 1", New Object() {"@lote", IdOperacion(loteId), "@archivo", IdOperacion(archivo.ArchivoId), "@accion", EventoCorreccionNombre})
            If ultimo.Rows.Count <> 1 OrElse Convert.ToUInt32(ultimo.Rows(0)("evento_id"), CultureInfo.InvariantCulture) <> Convert.ToUInt32(fila("evento_id"), CultureInfo.InvariantCulture) Then Throw CorreccionNombreImportacion.Invalida()
        End If
        Return registro
    End Function

    'Solo se consulta el esquema nuevo para un recurso marcado en el diario.
    'Un esquema retirado no permite volver silenciosamente al nombre original.
    Private Shared Sub CompletarNombreArchivo(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivo As ArchivoImportacionCarpetas, Optional intentoId As String = Nothing)
        CompletarNombreArchivoBase(conexion, tx, contexto, loteId, archivo, intentoId)
        CompletarIndicesArchivo(conexion, tx, contexto, loteId, archivo, intentoId)
    End Sub

    Private Shared Sub CompletarNombreArchivoBase(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivo As ArchivoImportacionCarpetas, Optional intentoId As String = Nothing)
        archivo.NombreAlmacenamiento = Nothing
        If Not HayCorreccionNombre(conexion, tx, loteId, archivo.ArchivoId) Then Return
        If Not EsquemaNombreDisponible(conexion, tx) Then Throw CorreccionNombreImportacion.Invalida()
        Dim vigente = LeerCorreccionNombre(conexion, tx, contexto, loteId, archivo, Nothing)
        If vigente Is Nothing Then Throw CorreccionNombreImportacion.Invalida()
        If intentoId Is Nothing Then intentoId = archivo.IntentoActivoId
        If intentoId Is Nothing Then
            archivo.NombreAlmacenamiento = vigente.Nombre : Return
        End If
        Dim datos = LeerTablaConsulta(conexion, tx, "SELECT v.datos_doc,v.version,v.huella,n.datos_doc AS correccion,i.solicitud_hash AS intento_hash,l.plan_id,l.contexto_doc,l.config_doc,r.cliente_raiz_id FROM ra_integracion_intento_nombre v INNER JOIN ra_integracion_nombre_correccion n ON n.archivo_id=v.archivo_id AND n.version=v.version AND n.lote_id=@lote INNER JOIN ra_integracion_intento i ON i.intento_id=v.intento_id AND i.archivo_id=v.archivo_id AND i.lote_id=n.lote_id INNER JOIN ra_integracion_lote l ON l.lote_id=i.lote_id INNER JOIN ra_integracion_raiz r ON r.raiz_id=i.raiz_id AND r.lote_id=l.lote_id WHERE v.intento_id=@intento AND v.archivo_id=@archivo AND i.raiz_id=@raiz", New Object() {"@intento", IdOperacion(intentoId), "@archivo", IdOperacion(archivo.ArchivoId), "@lote", IdOperacion(loteId), "@raiz", IdOperacion(archivo.RaizId)})
        If datos.Rows.Count = 1 Then
            Dim vinculo = PerfilImportacionJson.Leer(Of VinculoNombreIntentoImportacion)(CStr(datos.Rows(0)("datos_doc")))
            Dim correccion = PerfilImportacionJson.Leer(Of CorreccionNombreRegistroImportacion)(CStr(datos.Rows(0)("correccion")))
            CorreccionNombreImportacion.ValidarVinculo(archivo, vinculo)
            Dim snapshot = LeerPersistido(Of SnapshotPerfilImportacionOperativa)(CStr(datos.Rows(0)("config_doc")))
            If snapshot Is Nothing OrElse snapshot.Configuracion Is Nothing Then Throw CorreccionNombreImportacion.Invalida()
            If snapshot.Configuracion.NombreListadoDocumental IsNot Nothing Then
                'El vínculo DOC130 conserva su hash interno. El intento contiene
                'la envoltura DOC132, acreditada con el objetivo durable del lote.
                Dim lote As New LoteImportacionCarpetas With {.LoteId = loteId, .PlanId = Convert.ToString(datos.Rows(0)("plan_id"), CultureInfo.InvariantCulture), .Contexto = LeerPersistido(Of ContextoImportacionCarpetas)(CStr(datos.Rows(0)("contexto_doc"))), .Snapshot = snapshot}
                Dim raiz As New RaizImportacionCarpetas With {.LoteId = loteId, .RaizId = archivo.RaizId, .ClienteRaizId = CStr(datos.Rows(0)("cliente_raiz_id"))}
                CompletarObjetivoNombreListado(conexion, tx, lote, raiz, archivo)
            End If
            ValidarHashNombreVinculado(archivo, vinculo, HashPrevioIndices(conexion, tx, loteId, archivo, intentoId, Hexadecimal(DirectCast(datos.Rows(0)("intento_hash"), Byte()))))
            If vinculo.IntentoId <> intentoId OrElse vinculo.Huella <> Hexadecimal(DirectCast(datos.Rows(0)("huella"), Byte())) OrElse vinculo.Nombre.Version <> Convert.ToUInt32(datos.Rows(0)("version"), CultureInfo.InvariantCulture) OrElse PerfilImportacionJson.Escribir(correccion.Nombre) <> PerfilImportacionJson.Escribir(vinculo.Nombre) Then Throw CorreccionNombreImportacion.Invalida()
            archivo.NombreAlmacenamiento = vinculo.Nombre : Return
        End If
        Dim orden = LeerTablaConsulta(conexion, tx, "SELECT MIN(CASE WHEN accion=@accion AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo THEN evento_id ELSE NULL END) AS correccion,MIN(CASE WHEN intento_id=@intento AND accion='RESERVAR_INTENTO' AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo THEN evento_id ELSE NULL END) AS reserva FROM ra_integracion_evento WHERE lote_id=@lote AND (intento_id=@intento OR (recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND accion=@accion))", New Object() {"@lote", IdOperacion(loteId), "@archivo", IdOperacion(archivo.ArchivoId), "@intento", IdOperacion(intentoId), "@accion", EventoCorreccionNombre})
        If orden.Rows.Count <> 1 OrElse orden.Rows(0).IsNull("correccion") OrElse orden.Rows(0).IsNull("reserva") OrElse Convert.ToUInt32(orden.Rows(0)("reserva"), CultureInfo.InvariantCulture) >= Convert.ToUInt32(orden.Rows(0)("correccion"), CultureInfo.InvariantCulture) Then Throw CorreccionNombreImportacion.Invalida()
    End Sub

    Private Shared Sub CompletarNombresConsolidacion(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivos As List(Of ArchivoImportacionCarpetas))
        Dim marcados = LeerTablaConsulta(conexion, tx, "SELECT DISTINCT recurso_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND accion IN (@accion,@indices)", New Object() {"@lote", IdOperacion(loteId), "@accion", EventoCorreccionNombre, "@indices", EventoCorreccionIndices})
        Dim porId = archivos.ToDictionary(Function(a) a.ArchivoId, StringComparer.Ordinal)
        For Each fila As DataRow In marcados.Rows
            Dim id = Convert.ToString(fila("recurso_id"), CultureInfo.InvariantCulture)
            If Not porId.ContainsKey(id) Then Throw CorreccionNombreImportacion.Invalida()
            CompletarNombreArchivo(conexion, tx, contexto, loteId, porId(id))
        Next
    End Sub

    Private Shared Sub VincularNombreReserva(conexion As MySqlConnection, tx As MySqlTransaction, archivo As ArchivoImportacionCarpetas, intentoId As String, solicitud As ReclamacionImportacionCarpetas)
        If archivo.NombreAlmacenamiento IsNot Nothing Then
            Dim vinculo = CrearVinculoNombreReserva(archivo, intentoId, solicitud)
            Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_intento_nombre (intento_id,archivo_id,version,datos_doc,huella) VALUES (@intento,@archivo,@version,@doc,@huella)", "@intento", IdOperacion(intentoId), "@archivo", IdOperacion(archivo.ArchivoId), "@version", vinculo.Nombre.Version, "@doc", PerfilImportacionJson.Escribir(vinculo), "@huella", BytesHuella(vinculo.Huella))
                UnaFila(cmd.ExecuteNonQuery())
            End Using
        End If
        VincularIndicesReserva(conexion, tx, archivo, intentoId, solicitud)
    End Sub

    Friend Shared Function CrearVinculoNombreReserva(archivo As ArchivoImportacionCarpetas, intentoId As String, solicitud As ReclamacionImportacionCarpetas) As VinculoNombreIntentoImportacion
        Dim vinculo = CorreccionNombreImportacion.CrearVinculo(archivo, intentoId, solicitud.SolicitudBaseHash)
        Dim hash = vinculo.SolicitudHash
        If archivo.ObjetivoNombreListado IsNot Nothing Then
            If Not NombreListadoDocumentalImportacion.MismoObjetivo(archivo.ObjetivoNombreListado, solicitud.ObjetivoNombreListado) OrElse solicitud.SolicitudNombreBaseHash <> hash Then Throw ConflictoOperacion()
            hash = NombreListadoDocumentalImportacion.HashReclamacion(archivo, hash)
        ElseIf solicitud.ObjetivoNombreListado IsNot Nothing OrElse solicitud.SolicitudNombreBaseHash IsNot Nothing Then
            Throw ConflictoOperacion()
        End If
        If archivo.IndicesAlmacenamiento IsNot Nothing Then hash = CorreccionIndicesImportacion.HashReclamacion(archivo, hash)
        If hash <> solicitud.SolicitudHash Then Throw ConflictoOperacion()
        Return vinculo
    End Function

    Friend Shared Sub ValidarHashNombreVinculado(archivo As ArchivoImportacionCarpetas, vinculo As VinculoNombreIntentoImportacion, hashIntento As String)
        Dim hash = vinculo.SolicitudHash
        If archivo.ObjetivoNombreListado IsNot Nothing Then hash = NombreListadoDocumentalImportacion.HashReclamacion(archivo, hash)
        If hash <> hashIntento Then Throw CorreccionNombreImportacion.Invalida()
    End Sub

    Private Shared Function EsquemaNombreDisponible(conexion As MySqlConnection, tx As MySqlTransaction) As Boolean
        Dim tablas = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (" & TablasNombre & ")", New Object() {})
        Dim columnas = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,CHARACTER_SET_NAME,COLLATION_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (" & TablasNombre & ")", New Object() {})
        Dim indices = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,INDEX_NAME,NON_UNIQUE,SEQ_IN_INDEX,COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (" & TablasNombre & ")", New Object() {})
        Dim relaciones = LeerRelacionesCorreccion(conexion, tx, TablasNombre)
        Return ValidarEsquemaNombre(tablas, columnas, indices, relaciones)
    End Function

    Private Shared Function LeerRelacionesCorreccion(conexion As MySqlConnection, tx As MySqlTransaction, tablas As String) As DataTable
        If tablas <> TablasNombre AndAlso tablas <> TablasIndices Then Throw New InvalidOperationException()
        'MySQL5.1: mismo patrón acotado de LeerMetadatos; no cachear capacidad.
        Dim claves = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,CONSTRAINT_NAME,COLUMN_NAME,REFERENCED_TABLE_NAME,REFERENCED_COLUMN_NAME,ORDINAL_POSITION,CONSTRAINT_SCHEMA FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (" & tablas & ") AND REFERENCED_TABLE_NAME IS NOT NULL", New Object() {})
        Dim reglas = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,CONSTRAINT_NAME,CONSTRAINT_SCHEMA,UPDATE_RULE,DELETE_RULE FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME IN (" & tablas & ")", New Object() {})
        Return ComponerRelacionesCorreccion(claves, reglas)
    End Function

    Friend Shared Function ComponerRelacionesCorreccion(claves As DataTable, reglas As DataTable) As DataTable
        Dim identidad = New String() {"CONSTRAINT_SCHEMA", "TABLE_NAME", "CONSTRAINT_NAME"}
        Dim camposClave = New String() {"TABLE_NAME", "CONSTRAINT_NAME", "COLUMN_NAME", "REFERENCED_TABLE_NAME", "REFERENCED_COLUMN_NAME", "ORDINAL_POSITION"}
        Dim camposRegla = New String() {"UPDATE_RULE", "DELETE_RULE"}
        If claves Is Nothing OrElse reglas Is Nothing OrElse Not camposClave.Concat(identidad).All(Function(n) claves.Columns.Contains(n)) OrElse Not camposRegla.Concat(identidad).All(Function(n) reglas.Columns.Contains(n)) Then Return Nothing
        Dim resultado As New DataTable()
        For Each campo In camposClave
            resultado.Columns.Add(campo, claves.Columns(campo).DataType)
        Next
        For Each campo In camposRegla
            resultado.Columns.Add(campo, reglas.Columns(campo).DataType)
        Next
        For Each clave As DataRow In claves.Rows
            For Each regla As DataRow In reglas.Rows
                If Not identidad.All(Function(n) Not clave.IsNull(n) AndAlso Not regla.IsNull(n) AndAlso String.Equals(Convert.ToString(clave(n), CultureInfo.InvariantCulture), Convert.ToString(regla(n), CultureInfo.InvariantCulture), StringComparison.Ordinal)) Then Continue For
                Dim fila = resultado.NewRow()
                For Each campo In camposClave
                    fila(campo) = clave(campo)
                Next
                For Each campo In camposRegla
                    fila(campo) = regla(campo)
                Next
                resultado.Rows.Add(fila)
            Next
        Next
        Return resultado
    End Function

    Friend Shared Function ValidarEsquemaNombre(tablas As DataTable, columnas As DataTable, indices As DataTable, relaciones As DataTable) As Boolean
        Return ValidarEsquemaCorreccion(tablas, columnas, indices, relaciones, "nombre")
    End Function

    Private Shared Function ValidarEsquemaCorreccion(tablas As DataTable, columnas As DataTable, indices As DataTable, relaciones As DataTable, dominio As String) As Boolean
        If Not {"nombre", "indice"}.Contains(dominio, StringComparer.Ordinal) Then Return False
        Dim historial = "ra_integracion_" & dominio & "_correccion", vinculo = "ra_integracion_intento_" & dominio
        If tablas Is Nothing OrElse columnas Is Nothing OrElse indices Is Nothing OrElse relaciones Is Nothing OrElse tablas.Rows.Count <> 2 OrElse columnas.Rows.Count <> 14 OrElse indices.Rows.Count <> 12 OrElse relaciones.Rows.Count <> 7 Then Return False
        For Each nombre In New String() {historial, vinculo}
            Dim tabla = tablas.Rows.Cast(Of DataRow)().Where(Function(r) CStr(r("TABLE_NAME")) = nombre).ToList()
            If tabla.Count <> 1 OrElse CStr(tabla(0)("ENGINE")) <> "InnoDB" OrElse CStr(tabla(0)("TABLE_COLLATION")) <> "ascii_bin" Then Return False
            Dim esperadas = If(nombre = historial, New String() {"archivo_id:int", "version:int", "lote_id:int", "raiz_id:int", "clave_operacion:varchar(64)", "solicitud_hash:binary(32)", "datos_doc:longtext", "evento_id:int", "creado_utc:datetime"}, New String() {"intento_id:int", "archivo_id:int", "version:int", "datos_doc:longtext", "huella:binary(32)"})
            For Each definicion In esperadas
                Dim partes = definicion.Split(":"c), filas = columnas.Rows.Cast(Of DataRow)().Where(Function(r) CStr(r("TABLE_NAME")) = nombre AndAlso CStr(r("COLUMN_NAME")) = partes(0)).ToList()
                If filas.Count <> 1 Then Return False
                Dim fila = filas(0), tipo = CStr(fila("COLUMN_TYPE")).ToLowerInvariant()
                If CStr(fila("IS_NULLABLE")) <> "NO" Then Return False
                If partes(1) = "int" Then
                    If Not System.Text.RegularExpressions.Regex.IsMatch(tipo, "\Aint(?:\(\d+\))? unsigned\z") Then Return False
                ElseIf tipo <> partes(1) Then
                    Return False
                End If
                If {"longtext", "varchar(64)"}.Contains(partes(1)) AndAlso (Convert.ToString(fila("CHARACTER_SET_NAME"), CultureInfo.InvariantCulture) <> "ascii" OrElse Convert.ToString(fila("COLLATION_NAME"), CultureInfo.InvariantCulture) <> "ascii_bin") Then Return False
            Next
        Next
        For Each definicion In New String() {historial & ":PRIMARY:0:archivo_id,version", historial & ":uq_nombre_clave:0:archivo_id,clave_operacion", historial & ":uq_nombre_evento:0:evento_id", historial & ":ix_nombre_lote:1:lote_id,archivo_id,version", historial & ":ix_nombre_raiz:1:raiz_id", vinculo & ":PRIMARY:0:intento_id", vinculo & ":ix_intento_nombre_version:1:archivo_id,version"}
            Dim p = definicion.Replace("_nombre", "_" & dominio).Split(":"c), filas = indices.Rows.Cast(Of DataRow)().Where(Function(r) CStr(r("TABLE_NAME")) = p(0) AndAlso CStr(r("INDEX_NAME")) = p(1)).OrderBy(Function(r) Convert.ToInt32(r("SEQ_IN_INDEX"))).ToList()
            If String.Join(",", filas.Select(Function(r) CStr(r("COLUMN_NAME")))) <> p(3) OrElse filas.Any(Function(r) Convert.ToString(r("NON_UNIQUE"), CultureInfo.InvariantCulture) <> p(2)) Then Return False
        Next
        For Each definicion In New String() {historial & ":fk_nombre_archivo:archivo_id:ra_integracion_archivo:archivo_id", historial & ":fk_nombre_lote:lote_id:ra_integracion_lote:lote_id", historial & ":fk_nombre_raiz:raiz_id:ra_integracion_raiz:raiz_id", historial & ":fk_nombre_evento:evento_id:ra_integracion_evento:evento_id", vinculo & ":fk_intento_nombre_intento:intento_id:ra_integracion_intento:intento_id", vinculo & ":fk_intento_nombre_version:archivo_id,version:" & historial & ":archivo_id,version"}
            Dim p = definicion.Replace("_nombre", "_" & dominio).Split(":"c), filas = relaciones.Rows.Cast(Of DataRow)().Where(Function(r) CStr(r("TABLE_NAME")) = p(0) AndAlso CStr(r("CONSTRAINT_NAME")) = p(1)).OrderBy(Function(r) Convert.ToInt32(r("ORDINAL_POSITION"))).ToList()
            If String.Join(",", filas.Select(Function(r) CStr(r("COLUMN_NAME")))) <> p(2) OrElse String.Join(",", filas.Select(Function(r) CStr(r("REFERENCED_COLUMN_NAME")))) <> p(4) OrElse filas.Any(Function(r) CStr(r("REFERENCED_TABLE_NAME")) <> p(3) OrElse Not {"RESTRICT", "NO ACTION"}.Contains(CStr(r("UPDATE_RULE"))) OrElse Not {"RESTRICT", "NO ACTION"}.Contains(CStr(r("DELETE_RULE")))) Then Return False
        Next
        Return True
    End Function
End Class
