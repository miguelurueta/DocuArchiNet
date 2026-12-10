Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Diagnostics
Imports System.Globalization
Imports System.Linq
Imports System.Text.RegularExpressions
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Friend Function ConsultarResultadoCierreLote(c As ContextoImportacionCarpetas, loteId As String, clave As String, autorizar As Action(Of ConfiguracionPerfilImportacion)) As CierreLoteImportacionResultado
        AutorizarOperacion(c) : CierreLoteImportacion.Validar(loteId, clave)
        Return Operar(Function(cn, tx)
                          Dim lote = BloquearLoteRecepcion(cn, tx, c, loteId)
                          autorizar(lote.Snapshot.Configuracion)
                          Return LeerHistorialCierreLote(cn, tx, lote, clave, Nothing)
                      End Function)
    End Function

    Private Shared Function LeerHistorialCierreLote(cn As MySqlConnection, tx As MySqlTransaction, lote As LoteImportacionCarpetas, clave As String, hash As String) As CierreLoteImportacionResultado
        Return LeerHistorialCierreVerificado(lote, clave, hash, Function(sql, p) LeerTablaConsulta(cn, tx, sql, p))
    End Function
    Friend Shared Function LeerHistorialCierreVerificado(lote As LoteImportacionCarpetas, clave As String, hash As String, consultar As Func(Of String, Object(), DataTable)) As CierreLoteImportacionResultado
        Dim filtro = "%" & ChrW(34) & "ClaveOperacion" & ChrW(34) & ":" & ChrW(34) & clave & ChrW(34) & "%"
        Dim filas = consultar("SELECT codigo,detalle_doc,recurso_id,intento_id,actor_ref FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='LOTE' AND accion=@accion AND detalle_doc LIKE @filtro ORDER BY evento_id LIMIT 2 FOR UPDATE", New Object() {"@lote", IdOperacion(lote.LoteId), "@accion", CierreLoteImportacion.Accion, "@filtro", filtro})
        If filas.Rows.Count = 0 Then Return Nothing
        If filas.Rows.Count <> 1 Then Throw ConflictoOperacion()
        Dim fila = filas.Rows(0), a = CierreLoteImportacion.Leer(Texto(fila, "detalle_doc"), lote)
        If Texto(fila, "codigo") <> CierreLoteImportacion.Codigo OrElse Texto(fila, "recurso_id") <> lote.LoteId OrElse Not fila.IsNull("intento_id") OrElse Texto(fila, "actor_ref") <> lote.Contexto.UsuarioRef OrElse a.ClaveOperacion <> clave Then Throw ConflictoOperacion()
        If hash IsNot Nothing AndAlso a.SolicitudHash <> hash Then Throw CierreLoteImportacion.Fallo("OPERACION_REUTILIZADA")
        Dim raices = consultar("SELECT raiz_id,revision,estado FROM ra_integracion_raiz WHERE lote_id=@lote ORDER BY raiz_id LIMIT @limite FOR UPDATE", New Object() {"@lote", IdOperacion(lote.LoteId), "@limite", CierreLoteImportacion.MaximoRaices + 1})
        If raices.Rows.Count <> a.Raices.Count OrElse a.Raices.Any(Function(r) Not raices.Rows.Cast(Of DataRow)().Any(Function(f) Texto(f, "raiz_id") = r.RaizId AndAlso Convert.ToUInt32(f("revision"), CultureInfo.InvariantCulture) = r.RevisionNueva AndAlso Texto(f, "estado") = "COMPLETADA")) Then Throw ConflictoOperacion()
        Return CierreLoteImportacion.Proyectar(a, True)
    End Function

    Private Shared Function EventoAnteriorCierre(cn As MySqlConnection, tx As MySqlTransaction, lote As String, tipo As String, recurso As String) As String
        Dim tabla = LeerTablaConsulta(cn, tx, "SELECT evento_id FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo=@tipo AND recurso_id=@recurso AND accion IN ('CONSOLIDAR_ESTADO','CONSOLIDAR_CAUSAS_V1') ORDER BY evento_id DESC LIMIT 1 FOR UPDATE", New Object() {"@lote", IdOperacion(lote), "@tipo", tipo, "@recurso", IdOperacion(recurso)})
        Return If(tabla.Rows.Count = 0, Nothing, Texto(tabla.Rows(0), "evento_id"))
    End Function

    'Los handles viven FUERA de Operar: Dispose sólo ocurre después de que
    'Operar haya confirmado o revertido su transacción, incluso ante excepción.
    Friend Function VerificarCerrarLote(c As ContextoImportacionCarpetas, s As VerificarCerrarLoteSolicitud, conexionDA As String, autorizar As Action(Of ConfiguracionPerfilImportacion), comprobarPeticion As Action) As CierreLoteImportacionResultado
        AutorizarOperacion(c) : CierreLoteImportacion.Validar(s.loteId, s.claveOperacion)
        Dim hashSolicitud = CorreccionNombreImportacion.Huella(New With {.solicitud = s, .contexto = c})
        Dim historial = Operar(Function(cn, tx)
                                   Dim lote = BloquearLoteRecepcion(cn, tx, c, s.loteId)
                                   autorizar(lote.Snapshot.Configuracion)
                                   Return LeerHistorialCierreLote(cn, tx, lote, s.claveOperacion, hashSolicitud)
                               End Function)
        If historial IsNot Nothing Then Return historial
        Dim guardas As New List(Of IGuardiaOriginalV2Importacion), reloj = Stopwatch.StartNew()
        Dim ruta As GuardiaRutaCierreLoteImportacion = Nothing
        Dim vigencia As Action = Sub()
                                     comprobarPeticion()
                                     If reloj.Elapsed.TotalSeconds >= CierreLoteImportacion.MaximoSegundos Then Throw CierreLoteImportacion.Fallo("CIERRE_TIEMPO_AGOTADO")
                                     If ruta IsNot Nothing Then ruta.MantenerVigencia()
                                 End Sub
        Try
            ruta = GuardiaRutaCierreLoteImportacion.Abrir(_conexion)
            Return Operar(Function(cn, tx)
                              Dim lote = BloquearLoteRecepcion(cn, tx, c, s.loteId)
                              autorizar(lote.Snapshot.Configuracion) : vigencia()
                              Dim hash = CorreccionNombreImportacion.Huella(New With {.solicitud = s, .contexto = c})
                              Dim previo = LeerHistorialCierreLote(cn, tx, lote, s.claveOperacion, hash)
                              If previo IsNot Nothing Then Return previo
                              If lote.Revision <> s.revisionEsperada Then Throw ConflictoOperacion()
                              Dim salida As New CierreLoteImportacionResultado With {.loteId = lote.LoteId, .claveOperacion = s.claveOperacion, .revisionLote = lote.Revision, .estado = lote.Estado, .totalArchivos = CInt(lote.TotalArchivos), .codigo = "INTEGRIDAD_CONTROL_NO_ACREDITADA"}
                              If lote.Estado <> "PENDIENTE_VERIFICACION" OrElse lote.DetencionSolicitada OrElse lote.TotalArchivos = 0 OrElse lote.TotalArchivos > CierreLoteImportacion.MaximoArchivos OrElse lote.TotalRaices > CierreLoteImportacion.MaximoRaices Then
                                  salida.codigo = "CIERRE_NO_DISPONIBLE" : Return salida
                              End If
                              Try
                                  Dim vista = CargarVistaConsolidacion(cn, tx, c, lote.LoteId)
                                  For Each f In vista.Archivos
                                      If f.EstadoEfecto <> "COMPLETADO" OrElse f.EstadoRecepcion <> "RECIBIDO" OrElse f.IntentoActivoId IsNot Nothing Then
                                          salida.archivoId = f.ArchivoId : salida.raizId = f.RaizId : salida.codigo = "ARCHIVO_NO_CONFIRMADO" : Return salida
                                      End If
                                  Next
                                  Dim consolidada = CoordinadorImportacionCarpetas.EvaluarIntegridadCierre(vista)
                                  Dim ra As New MySqlConnectionStringBuilder(_conexion), da As New MySqlConnectionStringBuilder(conexionDA)
                                  If Not String.Equals(ra.Server.Trim(), da.Server.Trim(), StringComparison.OrdinalIgnoreCase) OrElse ra.Port <> da.Port OrElse ra.Database <> da.Database Then
                                      salida.codigo = "ORIGEN_NO_VERIFICABLE" : Return salida
                                  End If
                                  Dim tablasVerificadas As New HashSet(Of String)(StringComparer.OrdinalIgnoreCase)
                                  Dim consultas As New LecturasCierreLoteImportacion(Function(sql, p)
                                                                                       vigencia()
                                                                                       Return LeerTablaConsulta(cn, tx, ruta.ProtegerConsulta(sql), p)
                                                                                   End Function)
                                  Dim consultar As Func(Of String, String, Object(), DataTable) = Function(cadena, sql, p)
                                                                                                   vigencia()
                                                                                                   If cadena <> _conexion AndAlso cadena <> conexionDA Then Throw AccesoDenegado()
                                                                                                   If Not sql.StartsWith("SELECT ", StringComparison.Ordinal) Then Throw NoDisponible()
                                                                                                   For Each referencia As Match In Regex.Matches(sql, "\b(?:FROM|JOIN)\s+`?([A-Za-z_][A-Za-z0-9_]*)`?(?:\.([A-Za-z_][A-Za-z0-9_]*))?", RegexOptions.IgnoreCase Or RegexOptions.CultureInvariant)
                                                                                                       Dim tabla = referencia.Groups(1).Value
                                                                                                       If referencia.Groups(2).Success Then
                                                                                                           If tabla <> "information_schema" Then Throw NoDisponible()
                                                                                                           Continue For
                                                                                                       End If
                                                                                                       If tablasVerificadas.Add(tabla) Then
                                                                                                           Dim motor = LeerTablaConsulta(cn, tx, "SELECT ENGINE,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=@tabla LIMIT 2", New Object() {"@tabla", tabla})
                                                                                                           If motor.Rows.Count <> 1 OrElse Texto(motor.Rows(0), "TABLE_TYPE") <> "BASE TABLE" Then Throw CierreLoteImportacion.Fallo("TRANSACCION_NO_DISPONIBLE")
                                                                                                           If String.Equals(tabla, "SYSTEM1RUT", StringComparison.OrdinalIgnoreCase) AndAlso Texto(motor.Rows(0), "ENGINE") = "MyISAM" Then
                                                                                                               ruta.Validar()
                                                                                                           ElseIf Texto(motor.Rows(0), "ENGINE") <> "InnoDB" Then
                                                                                                               Throw CierreLoteImportacion.Fallo("TRANSACCION_NO_DISPONIBLE")
                                                                                                           End If
                                                                                                       End If
                                                                                                   Next
                                                                                                   Return consultas.Leer(sql, p)
                                                                                               End Function
                                  Dim catalogos As New PerfilImportacionCatalogAdapter(_conexion, conexionDA, consultar)
                                  Dim auditoria As New AuditoriaCierreLoteImportacion With {.LoteId = lote.LoteId, .ClaveOperacion = s.claveOperacion, .ContextoHash = CorreccionNombreImportacion.Huella(c), .SolicitudHash = hash, .SnapshotHash = lote.Snapshot.Huella, .PlanHash = vista.Plan.Huella, .RevisionAnterior = lote.Revision, .RevisionNueva = lote.Revision + 1UI, .TotalArchivos = vista.Archivos.Count, .EventoLoteAnterior = EventoAnteriorCierre(cn, tx, lote.LoteId, "LOTE", lote.LoteId)}
                                  Dim pruebas = CorreccionNombreImportacion.Huella(New With {.plan = vista.Plan.Huella, .snapshot = lote.Snapshot.Huella, .revision = lote.Revision})
                                  For Each raiz In vista.Raices.OrderBy(Function(r) IdOperacion(r.RaizId))
                                      vigencia() : salida.raizId = raiz.RaizId : salida.archivoId = Nothing
                                      Dim creacion = vista.Intentos.Single(Function(i) i.RaizId = raiz.RaizId AndAlso i.Fase = "CREAR_EXPEDIENTE" AndAlso i.Estado = "CONFIRMADO")
                                      Dim comando = ComandoCreacionExpedienteImportacion.PrepararCreacionConfirmada(c, lote, raiz, creacion)
                                      Dim datos = catalogos.PrepararDatosCreacionLegacy(comando)
                                      If datos("CICLO_ARCHIVO_ID") <> creacion.Resultado.Creacion.CicloArchivoId OrElse Not LeerResultadoCreacion(comando, raiz.IdentidadExpediente, datos, Function(sql, p) consultar(_conexion, sql, p)) Then
                                          salida.codigo = "CREACION_NO_ACREDITADA" : Return salida
                                      End If
                                      Dim estado = consolidada.Raices.Single(Function(r) r.RaizId = raiz.RaizId)
                                      auditoria.Raices.Add(New MarcadorCierreLoteImportacion With {.RaizId = raiz.RaizId, .RevisionAnterior = raiz.Revision, .RevisionNueva = raiz.Revision + If(estado.Estado = estado.EstadoOriginal, 0UI, 1UI), .EventoId = EventoAnteriorCierre(cn, tx, lote.LoteId, "RAIZ", raiz.RaizId)})
                                      pruebas = CorreccionNombreImportacion.Huella(New With {.anterior = pruebas, .raiz = raiz.RaizId, .revision = raiz.Revision, .identidad = raiz.IdentidadExpediente, .creacion = creacion.Resultado})
                                  Next
                                  Dim padres = vista.Raices.ToDictionary(Function(r) r.RaizId, StringComparer.Ordinal)
                                  For Each archivo In vista.Archivos.OrderBy(Function(f) IdOperacion(f.ArchivoId))
                                      vigencia() : salida.archivoId = archivo.ArchivoId : salida.raizId = archivo.RaizId
                                      Dim raiz = padres(archivo.RaizId), intento = vista.Intentos.Single(Function(i) i.ArchivoId = archivo.ArchivoId AndAlso i.Fase = "ALMACENAR" AndAlso i.Estado = "CONFIRMADO")
                                      Dim comando = ComandoAlmacenamientoCarpetas.PrepararCierreVerificado(c, raiz, archivo, lote.Snapshot, intento)
                                      Dim datos = catalogos.PrepararDatosAlmacenamiento(comando), revision = catalogos.RevisarAlmacenamiento(comando, datos, intento.Resultado)
                                      If Not revision.Completa OrElse Not revision.Coincide Then
                                          salida.codigo = revision.Codigo : Return salida
                                      End If
                                      Dim capacidad = catalogos.ConsultarCapacidadRevision(comando, datos, revision)
                                      If Not capacidad.Disponible Then
                                          salida.codigo = capacidad.Codigo : Return salida
                                      End If
                                      Dim control As New VistaReconciliacionImportacion With {.Lote = lote, .Raiz = raiz, .Archivo = archivo, .Intento = intento, .Plan = vista.Plan}
                                      Dim rutaPdf = LeerRutaRestauracionDocumento(control, datos, Function(sql, p) consultar(_conexion, sql, p))
                                      Dim guarda = AlmacenStagingImportacion.AbrirOriginalDocumental(rutaPdf, archivo.BytesRecibidos, archivo.ContenidoHash)
                                      guardas.Add(guarda)
                                      pruebas = CorreccionNombreImportacion.Huella(New With {.anterior = pruebas, .archivo = archivo.ArchivoId, .revision = archivo.Revision, .resultado = archivo.Resultado, .esquema = capacidad.Huella, .pdf = guarda.Original})
                                      salida.archivosVerificados += 1
                                  Next
                                  autorizar(lote.Snapshot.Configuracion) : vigencia()
                                  consultas.Revalidar()
                                  auditoria.IntegridadHash = pruebas
                                  auditoria.PlanId = lote.PlanId
                                  Return PersistirCierreLoteVerificado(vista, auditoria, Ahora(),
                                      Function(sql, p)
                                          vigencia()
                                          Using cmd = ComandoOperacion(cn, tx, sql, p)
                                              Return cmd.ExecuteNonQuery()
                                          End Using
                                      End Function, Sub()
                                                        autorizar(lote.Snapshot.Configuracion) : vigencia()
                                                        ruta.Validar()
                                                        For Each guarda In guardas
                                                            vigencia() : guarda.Validar()
                                                        Next
                                                    End Sub)
                              Catch ex As PerfilImportacionException
                                  If salida.archivosVerificados = salida.totalArchivos OrElse {"ACCESO_DENEGADO", "SESION_REQUERIDA", "CONFLICTO_REVISION", "SOLICITUD_CANCELADA"}.Contains(ex.Codigo) Then Throw
                                  salida.codigo = ex.Codigo : Return salida
                              End Try
                          End Function, IsolationLevel.Serializable)
        Finally
            Try
                For indice = guardas.Count - 1 To 0 Step -1
                    guardas(indice).Dispose()
                Next
            Finally
                If ruta IsNot Nothing Then ruta.Dispose()
            End Try
        End Try
    End Function

    'El llamante mantiene transacción y guardas durante TODO este helper.
    'Cualquier excepción debe propagarse para que Operar haga rollback.
    Friend Shared Function PersistirCierreLoteVerificado(vista As VistaConsolidacionImportacion, auditoria As AuditoriaCierreLoteImportacion, instante As DateTime, ejecutar As Func(Of String, Object(), Integer), revalidar As Action) As CierreLoteImportacionResultado
        Dim estado = CoordinadorImportacionCarpetas.EvaluarIntegridadCierre(vista), lote = vista.Lote
        Dim final As New LoteImportacionCarpetas With {.LoteId = lote.LoteId, .PlanId = lote.PlanId, .Estado = "COMPLETADO", .Contexto = lote.Contexto, .Snapshot = lote.Snapshot, .Revision = lote.Revision + 1UI, .TotalArchivos = lote.TotalArchivos, .TotalRaices = lote.TotalRaices}
        Dim documento = PerfilImportacionJson.Escribir(auditoria)
        Dim a = CierreLoteImportacion.Leer(documento, final)
        If a.RevisionAnterior <> lote.Revision OrElse a.PlanHash <> vista.Plan.Huella OrElse a.Raices.Any(Function(r) Not estado.Raices.Any(Function(e) e.RaizId = r.RaizId AndAlso e.Revision = r.RevisionAnterior AndAlso r.RevisionNueva = e.Revision + If(e.Estado = e.EstadoOriginal, 0UI, 1UI))) Then Throw ConflictoOperacion()
        revalidar()
        PersistirEstadosConsolidados(estado, instante, ejecutar,
            Sub(resultado)
                revalidar()
                UnaFila(ejecutar("INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,NULL,'LOTE',@lote,@accion,@codigo,@actor,@ahora,@detalle)", New Object() {"@lote", IdOperacion(lote.LoteId), "@accion", CierreLoteImportacion.Accion, "@codigo", CierreLoteImportacion.Codigo, "@actor", lote.Contexto.UsuarioRef, "@ahora", instante, "@detalle", documento}))
            End Sub)
        Return CierreLoteImportacion.Proyectar(a, False)
    End Function
End Class
