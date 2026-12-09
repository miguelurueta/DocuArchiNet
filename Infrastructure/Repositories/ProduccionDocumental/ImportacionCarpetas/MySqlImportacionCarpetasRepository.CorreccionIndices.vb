Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Implements ICorreccionIndicesImportacionRepository
    Private Const EventoCorreccionIndices As String = "CORREGIR_INDICES_ARCHIVO"
    Private Const TablasIndices As String = "'ra_integracion_indice_correccion','ra_integracion_intento_indice'"

    Public Function ConsultarIndices(contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, clave As String) As VistaCorreccionIndicesImportacion Implements ICorreccionIndicesImportacionRepository.ConsultarIndices
        AutorizarOperacion(contexto) : IdOperacion(loteId) : IdOperacion(archivoId)
        If clave IsNot Nothing AndAlso Not CorreccionNombreImportacion.ClaveValida(clave) Then Throw SolicitudInvalida()
        Return Operar(Function(conexion, tx) CargarVistaCorreccionIndices(conexion, tx, contexto, loteId, archivoId, clave))
    End Function

    Private Shared Function CargarVistaCorreccionIndices(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, clave As String) As VistaCorreccionIndicesImportacion
        Dim base = CargarVistaCorreccionNombre(conexion, tx, contexto, loteId, archivoId, Nothing)
        If base.Lote.ControlArchivos IsNot Nothing Then VerificarArchivoFocal(conexion, tx, base.Lote, base.Raiz, base.Archivo)
        base.Archivo.NombreAlmacenamiento = If(base.Vigente Is Nothing, Nothing, base.Vigente.Nombre)
        Dim vista As New VistaCorreccionIndicesImportacion With {.Base = base, .EsquemaDisponible = EsquemaIndicesDisponible(conexion, tx)}
        Dim marcado = HayCorreccionIndices(conexion, tx, loteId, archivoId)
        If marcado AndAlso Not vista.EsquemaDisponible Then Throw CorreccionIndicesImportacion.Invalida()
        If vista.EsquemaDisponible Then
            vista.Vigente = LeerCorreccionIndices(conexion, tx, contexto, base.Lote, base.Archivo, Nothing)
            If marcado <> (vista.Vigente IsNot Nothing) Then Throw CorreccionIndicesImportacion.Invalida()
            If clave IsNot Nothing Then vista.ResultadoOperacion = LeerCorreccionIndices(conexion, tx, contexto, base.Lote, base.Archivo, clave)
        End If
        base.Archivo.IndicesAlmacenamiento = If(vista.Vigente Is Nothing, Nothing, vista.Vigente.Indices)
        Return vista
    End Function

    Private Shared Function HayCorreccionIndices(conexion As MySqlConnection, tx As MySqlTransaction, loteId As String, archivoId As String) As Boolean
        Dim datos = LeerTablaConsulta(conexion, tx, "SELECT evento_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND accion=@accion ORDER BY evento_id LIMIT 1", New Object() {"@lote", IdOperacion(loteId), "@archivo", IdOperacion(archivoId), "@accion", EventoCorreccionIndices})
        Return datos.Rows.Count = 1
    End Function

    Private Shared Function LeerCorreccionIndices(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, lote As LoteImportacionCarpetas, archivo As ArchivoImportacionCarpetas, clave As String) As CorreccionIndicesRegistroImportacion
        Dim sql = "SELECT n.*,e.accion,e.recurso_tipo,e.recurso_id,e.actor_ref,e.detalle_doc FROM ra_integracion_indice_correccion n INNER JOIN ra_integracion_evento e ON e.evento_id=n.evento_id AND e.lote_id=n.lote_id WHERE n.archivo_id=@archivo AND n.lote_id=@lote"
        Dim parametros As New List(Of Object) From {"@archivo", IdOperacion(archivo.ArchivoId), "@lote", IdOperacion(lote.LoteId)}
        If clave IsNot Nothing Then sql &= " AND n.clave_operacion=@clave" : parametros.AddRange(New Object() {"@clave", clave})
        Dim tabla = LeerTablaConsulta(conexion, tx, sql & " ORDER BY n.version DESC LIMIT 1", parametros.ToArray())
        If tabla.Rows.Count = 0 Then Return Nothing
        Dim fila = tabla.Rows(0), registro = LeerPersistido(Of CorreccionIndicesRegistroImportacion)(CStr(fila("datos_doc")))
        CorreccionIndicesImportacion.Validar(archivo, registro.Indices)
        If registro.ArchivoId <> archivo.ArchivoId OrElse registro.RaizId <> archivo.RaizId OrElse registro.LoteId <> lote.LoteId OrElse registro.PlanId <> lote.PlanId OrElse registro.SnapshotHash <> lote.Snapshot.Huella OrElse PerfilImportacionJson.Escribir(registro.Contexto) <> PerfilImportacionJson.Escribir(contexto) OrElse registro.Indices.Version <> Convert.ToUInt32(fila("version"), CultureInfo.InvariantCulture) OrElse registro.ClaveOperacion <> CStr(fila("clave_operacion")) OrElse registro.SolicitudHash <> Hexadecimal(DirectCast(fila("solicitud_hash"), Byte())) OrElse CStr(fila("accion")) <> EventoCorreccionIndices OrElse CStr(fila("recurso_tipo")) <> "ARCHIVO" OrElse CStr(fila("actor_ref")) <> contexto.UsuarioRef OrElse Convert.ToString(fila("recurso_id"), CultureInfo.InvariantCulture) <> archivo.ArchivoId OrElse CStr(fila("detalle_doc")) <> CStr(fila("datos_doc")) Then Throw CorreccionIndicesImportacion.Invalida()
        If clave Is Nothing Then
            Dim ultimo = LeerTablaConsulta(conexion, tx, "SELECT evento_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND accion=@accion ORDER BY evento_id DESC LIMIT 1", New Object() {"@lote", IdOperacion(lote.LoteId), "@archivo", IdOperacion(archivo.ArchivoId), "@accion", EventoCorreccionIndices})
            If ultimo.Rows.Count <> 1 OrElse Convert.ToUInt32(ultimo.Rows(0)("evento_id"), CultureInfo.InvariantCulture) <> Convert.ToUInt32(fila("evento_id"), CultureInfo.InvariantCulture) Then Throw CorreccionIndicesImportacion.Invalida()
        End If
        Return registro
    End Function

    Public Function CorregirIndices(contexto As ContextoImportacionCarpetas, esperada As VistaCorreccionIndicesImportacion, solicitud As CorregirIndicesArchivoSolicitud, propuesta As IndicesAlmacenamientoImportacion, camposNombre As List(Of String), reautorizar As Action) As CorreccionIndicesRegistroImportacion Implements ICorreccionIndicesImportacionRepository.CorregirIndices
        AutorizarOperacion(contexto) : CorreccionIndicesImportacion.ValidarSolicitud(solicitud)
        If esperada Is Nothing OrElse reautorizar Is Nothing Then Throw SolicitudInvalida()
        Return OperarConContinuidad(contexto, solicitud.loteId, Function(conexion, tx)
            Dim actual = CargarVistaCorreccionIndices(conexion, tx, contexto, solicitud.loteId, solicitud.archivoId, solicitud.claveOperacion)
            reautorizar()
            Dim instante = Ahora(), registro = PrepararCorreccionIndices(contexto, esperada, actual, solicitud, propuesta, camposNombre, instante)
            If actual.ResultadoOperacion IsNot Nothing Then Return registro
            If registro.Nombre IsNot Nothing Then PersistirCorreccionNombre(conexion, tx, contexto, registro.Nombre, instante)
            Dim documento = PerfilImportacionJson.Escribir(registro), eventoId As UInteger
            Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,NULL,'ARCHIVO',@archivo,@accion,'INDICES_CORREGIDOS',@actor,@instante,@detalle)", "@lote", IdOperacion(registro.LoteId), "@archivo", IdOperacion(registro.ArchivoId), "@accion", EventoCorreccionIndices, "@actor", contexto.UsuarioRef, "@instante", instante, "@detalle", documento)
                If _observadorConfirmacion IsNot Nothing Then _observadorConfirmacion("CONTROL_ANTES_EVENTO", conexion, tx)
                UnaFila(cmd.ExecuteNonQuery()) : eventoId = Convert.ToUInt32(IdentidadInsertada(cmd), CultureInfo.InvariantCulture)
            End Using
            Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_indice_correccion (archivo_id,version,lote_id,raiz_id,clave_operacion,solicitud_hash,datos_doc,evento_id,creado_utc) VALUES (@archivo,@version,@lote,@raiz,@clave,@hash,@doc,@evento,@instante)", "@archivo", IdOperacion(registro.ArchivoId), "@version", registro.Indices.Version, "@lote", IdOperacion(registro.LoteId), "@raiz", IdOperacion(registro.RaizId), "@clave", registro.ClaveOperacion, "@hash", BytesHuella(registro.SolicitudHash), "@doc", documento, "@evento", eventoId, "@instante", instante)
                UnaFila(cmd.ExecuteNonQuery())
            End Using
            Using cmd = ComandoOperacion(conexion, tx, "UPDATE ra_integracion_archivo SET revision=revision+1,actualizado_utc=@instante WHERE archivo_id=@archivo AND raiz_id=@raiz AND revision=@revision AND estado_recepcion='RECIBIDO' AND estado_efecto='NO_INICIADO' AND intento_activo_id IS NULL AND resultado_doc IS NULL", "@instante", instante, "@archivo", IdOperacion(registro.ArchivoId), "@raiz", IdOperacion(registro.RaizId), "@revision", registro.RevisionArchivoAnterior)
                UnaFila(cmd.ExecuteNonQuery())
            End Using
            Using cmd = ComandoOperacion(conexion, tx, "UPDATE ra_integracion_lote SET revision=revision+1,actualizado_utc=@instante WHERE lote_id=@lote AND revision=@revision AND estado=@estado AND detencion_solicitada=@detencion", "@instante", instante, "@lote", IdOperacion(registro.LoteId), "@revision", registro.RevisionLoteAnterior, "@estado", actual.Base.Lote.Estado, "@detencion", actual.Base.Lote.DetencionSolicitada)
                UnaFila(cmd.ExecuteNonQuery())
            End Using
            Return registro
        End Function, Function(conexion, tx) CargarVistaCorreccionIndices(conexion, tx, contexto, solicitud.loteId, solicitud.archivoId, solicitud.claveOperacion).ResultadoOperacion IsNot Nothing, True)
    End Function

    Friend Shared Function PrepararCorreccionIndices(contexto As ContextoImportacionCarpetas, esperada As VistaCorreccionIndicesImportacion, actual As VistaCorreccionIndicesImportacion, solicitud As CorregirIndicesArchivoSolicitud, propuesta As IndicesAlmacenamientoImportacion, camposNombre As List(Of String), instante As DateTime) As CorreccionIndicesRegistroImportacion
        AutorizarOperacion(contexto) : CorreccionIndicesImportacion.ValidarSolicitud(solicitud)
        If esperada Is Nothing OrElse actual Is Nothing OrElse actual.Base Is Nothing OrElse actual.Base.Lote Is Nothing OrElse actual.Base.Archivo Is Nothing OrElse actual.Base.Raiz Is Nothing Then Throw SolicitudInvalida()
        Dim vista = actual.Base, archivo = vista.Archivo
        If vista.Lote.LoteId <> solicitud.loteId OrElse archivo.ArchivoId <> solicitud.archivoId OrElse archivo.RaizId <> vista.Raiz.RaizId OrElse vista.Raiz.LoteId <> vista.Lote.LoteId OrElse PerfilImportacionJson.Escribir(vista.Lote.Contexto) <> PerfilImportacionJson.Escribir(contexto) Then Throw AccesoDenegado()
        Dim hash = CorreccionIndicesImportacion.SolicitudHash(solicitud, contexto)
        If actual.ResultadoOperacion IsNot Nothing Then
            If actual.ResultadoOperacion.SolicitudHash <> hash Then Throw New PerfilImportacionException("OPERACION_REUTILIZADA", "La clave ya pertenece a otra corrección. Consulta su resultado.")
            Return actual.ResultadoOperacion
        End If
        Dim bloqueo = CorreccionNombreImportacion.MotivoBloqueo(vista)
        If Not actual.EsquemaDisponible Then bloqueo = "ESQUEMA_NO_DISPONIBLE"
        If vista.Lote.ControlArchivos IsNot Nothing AndAlso Not archivo.ProcedenciaVerificada Then bloqueo = "CORRECCION_NO_PERMITIDA"
        If bloqueo IsNot Nothing Then Throw New PerfilImportacionException(bloqueo, "Actualiza el archivo y revisa sus intentos antes de corregir los índices.")
        Dim version = If(actual.Vigente Is Nothing, 0UI, actual.Vigente.Indices.Version), nombreVersion = If(vista.Vigente Is Nothing, 0UI, vista.Vigente.Nombre.Version)
        If archivo.Revision <> solicitud.revisionArchivoEsperada OrElse vista.Lote.Revision <> solicitud.revisionLoteEsperada OrElse version <> solicitud.versionIndicesEsperada OrElse nombreVersion <> solicitud.versionNombreEsperada OrElse PerfilImportacionJson.Escribir(esperada) <> PerfilImportacionJson.Escribir(actual) Then Throw ConflictoOperacion()
        Dim valores = ProyeccionValoresAlmacenamientoImportacion.Valores(archivo), mapa As New Dictionary(Of String, String)(StringComparer.Ordinal), capacidades As New Dictionary(Of String, String)(StringComparer.Ordinal)
        If actual.Vigente IsNot Nothing Then
            For Each valor In actual.Vigente.Indices.Valores
                mapa.Add(valor.DestinoRef, valor.Valor)
                capacidades.Add(valor.DestinoRef, valor.CapacidadHash)
            Next
        End If
        For Each cambio In solicitud.cambios
            Dim anterior = valores.SingleOrDefault(Function(v) v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = cambio.destinoRef)
            If anterior Is Nothing OrElse Not String.Equals(anterior.Valor, cambio.valorAnteriorEsperado, StringComparison.Ordinal) Then Throw ConflictoOperacion()
            mapa(cambio.destinoRef) = cambio.valorPropuesto
            capacidades(cambio.destinoRef) = cambio.capacidadEsperada
        Next
        Dim indices = CorreccionIndicesImportacion.Crear(archivo, version + 1UI, mapa.Select(Function(p) New ValorIndiceCorregidoImportacion With {.DestinoRef = p.Key, .CapacidadHash = capacidades(p.Key), .Valor = p.Value}).ToList())
        If PerfilImportacionJson.Escribir(indices) <> PerfilImportacionJson.Escribir(propuesta) Then Throw ConflictoOperacion()
        Dim nombre As CorreccionNombreRegistroImportacion = Nothing
        If solicitud.nombrePropuesto IsNot Nothing Then
            Dim pedido As New CorregirNombreArchivoSolicitud With {.loteId = solicitud.loteId, .archivoId = solicitud.archivoId, .revisionArchivoEsperada = solicitud.revisionArchivoEsperada, .revisionLoteEsperada = solicitud.revisionLoteEsperada, .versionCorreccionEsperada = solicitud.versionNombreEsperada, .claveOperacion = "INDICES_" & hash.Substring(0, 56), .motivo = solicitud.motivo, .nombrePropuesto = solicitud.nombrePropuesto}
            nombre = PrepararCorreccionNombre(contexto, vista, vista, pedido, camposNombre, instante)
        End If
        Return New CorreccionIndicesRegistroImportacion With {.LoteId = vista.Lote.LoteId, .RaizId = archivo.RaizId, .ArchivoId = archivo.ArchivoId,
            .Contexto = LeerPersistido(Of ContextoImportacionCarpetas)(PerfilImportacionJson.Escribir(contexto)), .PlanId = vista.Lote.PlanId, .SnapshotHash = vista.Lote.Snapshot.Huella,
            .Indices = indices, .Nombre = nombre, .VersionNombre = If(nombre Is Nothing, nombreVersion, nombre.Nombre.Version),
            .Cambios = LeerPersistido(Of List(Of CambioIndiceImportacion))(PerfilImportacionJson.Escribir(solicitud.cambios.OrderBy(Function(c) c.destinoRef, StringComparer.Ordinal).ToList())),
            .ClaveOperacion = solicitud.claveOperacion, .SolicitudHash = hash, .Motivo = solicitud.motivo,
            .RevisionArchivoAnterior = archivo.Revision, .RevisionLoteAnterior = vista.Lote.Revision, .RevisionArchivo = archivo.Revision + 1UI, .RevisionLote = vista.Lote.Revision + 1UI,
            .FechaUtc = instante.ToString("yyyy-MM-ddTHH:mm:ssZ", CultureInfo.InvariantCulture)}
    End Function

    Private Shared Function EsquemaIndicesDisponible(conexion As MySqlConnection, tx As MySqlTransaction) As Boolean
        Dim tablas = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (" & TablasIndices & ")", New Object() {})
        Dim columnas = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,CHARACTER_SET_NAME,COLLATION_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (" & TablasIndices & ")", New Object() {})
        Dim indices = LeerTablaConsulta(conexion, tx, "SELECT TABLE_NAME,INDEX_NAME,NON_UNIQUE,SEQ_IN_INDEX,COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN (" & TablasIndices & ")", New Object() {})
        Dim relaciones = LeerRelacionesCorreccion(conexion, tx, TablasIndices)
        Return ValidarEsquemaIndices(tablas, columnas, indices, relaciones)
    End Function

    Friend Shared Function ValidarEsquemaIndices(tablas As DataTable, columnas As DataTable, indices As DataTable, relaciones As DataTable) As Boolean
        Return ValidarEsquemaCorreccion(tablas, columnas, indices, relaciones, "indice")
    End Function

    Private Shared Function LeerVinculoIndices(conexion As MySqlConnection, tx As MySqlTransaction, loteId As String, archivo As ArchivoImportacionCarpetas, intentoId As String) As VinculoIndicesIntentoImportacion
        Dim tabla = LeerTablaConsulta(conexion, tx, "SELECT v.datos_doc,v.huella,v.version,i.solicitud_hash FROM ra_integracion_intento_indice v INNER JOIN ra_integracion_intento i ON i.intento_id=v.intento_id AND i.archivo_id=v.archivo_id WHERE v.intento_id=@intento AND v.archivo_id=@archivo AND i.lote_id=@lote AND i.raiz_id=@raiz LIMIT 2", New Object() {"@intento", IdOperacion(intentoId), "@archivo", IdOperacion(archivo.ArchivoId), "@lote", IdOperacion(loteId), "@raiz", IdOperacion(archivo.RaizId)})
        If tabla.Rows.Count = 0 Then
            Dim orden = LeerTablaConsulta(conexion, tx, "SELECT MIN(CASE WHEN accion=@accion AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo THEN evento_id ELSE NULL END) AS correccion,MIN(CASE WHEN intento_id=@intento AND accion='RESERVAR_INTENTO' AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo THEN evento_id ELSE NULL END) AS reserva FROM ra_integracion_evento WHERE lote_id=@lote AND (intento_id=@intento OR (recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND accion=@accion))", New Object() {"@lote", IdOperacion(loteId), "@archivo", IdOperacion(archivo.ArchivoId), "@intento", IdOperacion(intentoId), "@accion", EventoCorreccionIndices})
            If orden.Rows.Count = 1 AndAlso Not orden.Rows(0).IsNull("correccion") AndAlso Not orden.Rows(0).IsNull("reserva") AndAlso Convert.ToUInt32(orden.Rows(0)("reserva"), CultureInfo.InvariantCulture) < Convert.ToUInt32(orden.Rows(0)("correccion"), CultureInfo.InvariantCulture) Then Return Nothing
            Throw CorreccionIndicesImportacion.Invalida()
        End If
        If tabla.Rows.Count <> 1 Then Throw CorreccionIndicesImportacion.Invalida()
        Dim fila = tabla.Rows(0), v = LeerPersistido(Of VinculoIndicesIntentoImportacion)(CStr(fila("datos_doc")))
        If v.IntentoId <> intentoId OrElse v.ArchivoId <> archivo.ArchivoId OrElse v.Indices Is Nothing OrElse v.Indices.Version <> Convert.ToUInt32(fila("version"), CultureInfo.InvariantCulture) OrElse v.SolicitudHash <> Hexadecimal(DirectCast(fila("solicitud_hash"), Byte())) OrElse v.Huella <> Hexadecimal(DirectCast(fila("huella"), Byte())) OrElse v.Huella <> CorreccionIndicesImportacion.HuellaVinculo(v) Then Throw CorreccionIndicesImportacion.Invalida()
        Return v
    End Function

    Private Shared Function HashPrevioIndices(conexion As MySqlConnection, tx As MySqlTransaction, loteId As String, archivo As ArchivoImportacionCarpetas, intentoId As String, hashIntento As String) As String
        If Not HayCorreccionIndices(conexion, tx, loteId, archivo.ArchivoId) Then Return hashIntento
        If Not EsquemaIndicesDisponible(conexion, tx) Then Throw CorreccionIndicesImportacion.Invalida()
        Dim vinculo = LeerVinculoIndices(conexion, tx, loteId, archivo, intentoId)
        Return If(vinculo Is Nothing, hashIntento, vinculo.SolicitudAnteriorHash)
    End Function

    Private Shared Sub CompletarIndicesArchivo(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, loteId As String, archivo As ArchivoImportacionCarpetas, intentoId As String)
        archivo.IndicesAlmacenamiento = Nothing
        If Not HayCorreccionIndices(conexion, tx, loteId, archivo.ArchivoId) Then Return
        If Not EsquemaIndicesDisponible(conexion, tx) Then Throw CorreccionIndicesImportacion.Invalida()
        Dim lote = BloquearLoteRecepcion(conexion, tx, contexto, loteId)
        Dim vigente = LeerCorreccionIndices(conexion, tx, contexto, lote, archivo, Nothing)
        If vigente Is Nothing Then Throw CorreccionIndicesImportacion.Invalida()
        If intentoId Is Nothing Then intentoId = archivo.IntentoActivoId
        If intentoId Is Nothing AndAlso archivo.EstadoEfecto <> "NO_INICIADO" Then
            Dim confirmados = LeerTablaConsulta(conexion, tx, "SELECT intento_id FROM ra_integracion_intento WHERE lote_id=@lote AND raiz_id=@raiz AND archivo_id=@archivo AND fase='ALMACENAR' AND estado='CONFIRMADO' ORDER BY intento_id DESC LIMIT 2", New Object() {"@lote", IdOperacion(loteId), "@raiz", IdOperacion(archivo.RaizId), "@archivo", IdOperacion(archivo.ArchivoId)})
            If confirmados.Rows.Count <> 1 Then Throw CorreccionIndicesImportacion.Invalida()
            intentoId = Convert.ToString(confirmados.Rows(0)("intento_id"), CultureInfo.InvariantCulture)
        End If
        If intentoId Is Nothing Then
            archivo.IndicesAlmacenamiento = vigente.Indices : Return
        End If
        Dim v = LeerVinculoIndices(conexion, tx, loteId, archivo, intentoId)
        If v Is Nothing Then Return
        Dim datos = LeerTablaConsulta(conexion, tx, "SELECT clave_operacion FROM ra_integracion_indice_correccion WHERE archivo_id=@archivo AND lote_id=@lote AND version=@version LIMIT 2", New Object() {"@archivo", IdOperacion(archivo.ArchivoId), "@lote", IdOperacion(loteId), "@version", v.Indices.Version})
        If datos.Rows.Count <> 1 Then Throw CorreccionIndicesImportacion.Invalida()
        Dim registro = LeerCorreccionIndices(conexion, tx, contexto, lote, archivo, CStr(datos.Rows(0)("clave_operacion")))
        If registro Is Nothing OrElse PerfilImportacionJson.Escribir(registro.Indices) <> PerfilImportacionJson.Escribir(v.Indices) Then Throw CorreccionIndicesImportacion.Invalida()
        archivo.IndicesAlmacenamiento = registro.Indices
        CompletarObjetivoNombreListado(conexion, tx, lote, CargarRaizControl(conexion, tx, loteId, archivo.RaizId), archivo)
        CorreccionIndicesImportacion.ValidarVinculo(archivo, v)
    End Sub

    Friend Shared Sub ValidarIndicesReserva(archivo As ArchivoImportacionCarpetas, solicitud As ReclamacionImportacionCarpetas, hashSinIndices As String)
        If Not MismosIndicesReserva(archivo.IndicesAlmacenamiento, solicitud.IndicesAlmacenamiento) OrElse CorreccionIndicesImportacion.HashReclamacion(archivo, hashSinIndices) <> solicitud.SolicitudHash Then Throw ConflictoOperacion()
    End Sub

    Private Shared Function MismosIndicesReserva(archivo As IndicesAlmacenamientoImportacion, solicitud As IndicesAlmacenamientoImportacion) As Boolean
        'La ausencia de corrección es histórica; Escribir exige un objeto no nulo.
        If archivo Is Nothing OrElse solicitud Is Nothing Then Return archivo Is Nothing AndAlso solicitud Is Nothing
        Return String.Equals(PerfilImportacionJson.Escribir(archivo), PerfilImportacionJson.Escribir(solicitud), StringComparison.Ordinal)
    End Function

    Private Shared Sub VincularIndicesReserva(conexion As MySqlConnection, tx As MySqlTransaction, archivo As ArchivoImportacionCarpetas, intentoId As String, solicitud As ReclamacionImportacionCarpetas)
        If archivo.IndicesAlmacenamiento Is Nothing Then
            If solicitud.IndicesAlmacenamiento IsNot Nothing OrElse solicitud.SolicitudIndicesBaseHash IsNot Nothing Then Throw ConflictoOperacion()
            Return
        End If
        If Not MismosIndicesReserva(archivo.IndicesAlmacenamiento, solicitud.IndicesAlmacenamiento) Then Throw ConflictoOperacion()
        Dim vinculo = CorreccionIndicesImportacion.CrearVinculo(archivo, intentoId, solicitud.SolicitudIndicesBaseHash)
        If vinculo.SolicitudHash <> solicitud.SolicitudHash Then Throw ConflictoOperacion()
        Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_intento_indice (intento_id,archivo_id,version,datos_doc,huella) VALUES (@intento,@archivo,@version,@doc,@huella)", "@intento", IdOperacion(intentoId), "@archivo", IdOperacion(archivo.ArchivoId), "@version", vinculo.Indices.Version, "@doc", PerfilImportacionJson.Escribir(vinculo), "@huella", BytesHuella(vinculo.Huella))
            UnaFila(cmd.ExecuteNonQuery())
        End Using
    End Sub
End Class
