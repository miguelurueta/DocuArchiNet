using System;
using System.Collections.Generic;
using System.Data;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Web;

public static partial class ImportacionCarpetasBehaviorTests {
    sealed class DiagnosticBadSessionValue {public override string ToString(){throw new IOException("PRIVATE_SESSION_VALUE");}}
    public static void RunDiagnosticoPersistente(){DiagnosticCases();}
    sealed partial class QueryRepository : IDiagnosticoImportacionRepository {
        public List<DiagnosticoPublicoImportacion> Diagnostics=new List<DiagnosticoPublicoImportacion>();
        public int DiagnosticWrites,DiagnosticReads;
        public string GuardarDiagnostico(RegistroDiagnosticoImportacion r){
            Owner(r.Contexto,Lot.LoteId);DiagnosticWrites++;
            var old=Diagnostics.FirstOrDefault(d=>d.operacionId==r.Observacion.operacionId);
            if(old!=null)return "REGISTRADO";
            var row=ReceiptClone(r.Observacion);row.diagnosticoId=(Diagnostics.Count+1).ToString(CultureInfo.InvariantCulture);Diagnostics.Add(row);return "REGISTRADO";
        }
        public PaginaDiagnosticosImportacion ConsultarDiagnosticos(ContextoImportacionCarpetas c,ConsultarDiagnosticosImportacionSolicitud f){
            Owner(c,Lot.LoteId);DiagnosticReads++;
            var selected=Diagnostics.Where(d=>f.loteId==null?d.loteId==null:d.loteId==f.loteId).OrderByDescending(d=>uint.Parse(d.diagnosticoId)).ToList();
            var top=f.hastaId??selected.Select(d=>d.diagnosticoId).FirstOrDefault();
            var rows=selected.Where(d=>(top==null||uint.Parse(d.diagnosticoId)<=uint.Parse(top))&&(f.antesDeId==null||uint.Parse(d.diagnosticoId)<uint.Parse(f.antesDeId))).Take(f.tamanoPagina+1).ToList();
            var result=new PaginaDiagnosticosImportacion{disponible=true,hastaId=top,elementos=ReceiptClone(rows.Take(f.tamanoPagina).ToList())};
            if(rows.Count>f.tamanoPagina)result.siguienteCursor=result.elementos.Last().diagnosticoId;return result;
        }
    }
    static DiagnosticoOperacionImportacion.Captura DiagnosticCapture(QueryRepository r,string operation=null,Func<RegistroDiagnosticoImportacion,string> store=null){
        var capture=new DiagnosticoOperacionImportacion.Captura(operation??Guid.NewGuid().ToString("N"),"ALMACENAMIENTO",store??r.GuardarDiagnostico);
        capture.Vincular(r.Lot.Contexto,r.Lot.LoteId,"40","30");return capture;
    }
    static ServicioConsultaImportacion DiagnosticReader(QueryRepository r,Func<ContextoImportacionCarpetas> identity=null,Action<ContextoImportacionCarpetas,ConfiguracionPerfilImportacion> authorize=null){
        return new ServicioConsultaImportacion(identity??(()=>ReceiptClone(r.Lot.Contexto)),r,id=>ReceiptClone(r.Lot.Contexto),authorize??((c,config)=>{}),100);
    }
    static ConfiguracionPerfilImportacionException DiagnosticFailure(){return DiagnosticoOperacionImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE","almacenamiento","NOMBRE_ARCHIVO_INVALIDO") as ConfiguracionPerfilImportacionException;}
    static DiagnosticoPublicoImportacion CapturarDiagnostico(ContextoImportacionCarpetas context,Func<RespuestaPerfilImportacion> action){
        var previous=HttpContext.Current;var rows=new List<DiagnosticoPublicoImportacion>();
        try{var http=new HttpContext(new HttpRequest("","http://localhost/synthetic",""),new HttpResponse(new StringWriter()));HttpContext.Current=http;
            var operation=Guid.NewGuid().ToString("N");http.Items["DOC120_OPERACION"]=operation;var capture=new DiagnosticoOperacionImportacion.Captura(operation,"ALMACENAMIENTO",r=>{rows.Add(DiagnosticoOperacionImportacion.ProyectarDiagnostico(r.Observacion));return "REGISTRADO";});capture.Vincular(context);DiagnosticoOperacionImportacion.InstalarCaptura(http,capture);capture.Finalizar(action());return rows.Single();
        }finally{HttpContext.Current=previous;}
    }
    static bool TieneMotivo(DiagnosticoPublicoImportacion row,string cause){Check(!PerfilImportacionJson.Escribir(row).Contains("PRIVATE_"),"DOC132 diagnostic leaked private details");return row.incidencias.Any(i=>i.Codigo==cause);}
    static void DiagnosticCases(){
        int cases=0;Action<string,Action> run=(name,action)=>{action();cases++;Console.WriteLine("DOC131 native PASS "+name);};
        run("doc132_video120018_receipt_after_isolated_uncertainty_keeps_lot_state",()=>{
            using(var f=new ReceiptFixture()){
                f.Repository.Lot.Estado="PENDIENTE_VERIFICACION";f.Repository.Lot.ControlArchivos=new CabeceraControlArchivosImportacion{LoteId="20"};f.Repository.File.ProcedenciaVerificada=true;
                using(var input=new StagingStream(f.Pdf)){var result=f.Service.Recibir(f.Request,input);Check(result.estadoRecepcion=="RECIBIDO"&&input.BytesRead==f.Pdf.Length,"DOC132 independent second receipt rejected");}
                Check(f.Repository.Lot.Estado=="PENDIENTE_VERIFICACION"&&f.Repository.Reservations==1&&f.Repository.Commits==1,"DOC132 receipt erased unrelated uncertainty or replayed");
            }
        });
        run("doc132_video120018_receipt_rejections_retain_specific_cause_and_no_effect",()=>{
            foreach(var mode in new[]{"legacy","provenance","stopped","revision","effect","active"})using(var f=new ReceiptFixture()){
                f.Repository.Lot.Estado="PENDIENTE_VERIFICACION";
                if(mode!="legacy")f.Repository.Lot.ControlArchivos=new CabeceraControlArchivosImportacion{LoteId="20"};
                f.Repository.File.ProcedenciaVerificada=mode!="provenance";
                if(mode=="stopped")f.Repository.Lot.DetencionSolicitada=true;
                if(mode=="effect")f.Repository.File.EstadoEfecto="INCIERTO";
                if(mode=="active")f.Repository.File.IntentoActivoId="99";
                var request=new ReclamacionImportacionCarpetas{LoteId="20",RecursoTipo="ARCHIVO",RecursoId="30",Fase="RECEPCION",RevisionEsperada=f.Repository.File.Revision+(mode=="revision"?1U:0U),EjecutorRef="fixture",TokenReclamacion=new string('a',32),SolicitudHash=new string('b',64)};
                var cause=mode=="legacy"?"RECEPCION_LOTE_PENDIENTE_VERIFICACION":mode=="provenance"?"RECEPCION_PROCEDENCIA_NO_ACREDITADA":mode=="stopped"?"RECEPCION_LOTE_DETENIDO":mode=="revision"?"RECEPCION_REVISION_ARCHIVO_CAMBIADA":mode=="effect"?"RECEPCION_EFECTO_ARCHIVO_PENDIENTE":"RECEPCION_INTENTO_ARCHIVO_ACTIVO";
                var before=PerfilImportacionJson.Escribir(new{f.Repository.Lot,f.Repository.File});
                MessageFailure(()=>RepositoryHelper("ValidarReservaRecepcion",f.Repository.Lot,f.Repository.File,request),mode=="active"?"OPERACION_EN_CURSO":"CONFLICTO_REVISION",cause);
                Check(PerfilImportacionJson.Escribir(new{f.Repository.Lot,f.Repository.File})==before&&f.Repository.Reservations==0&&f.StageFactories==0,"DOC132 receipt rejection mutated business");
            }
        });
        run("doc132_video120018_live_writer_blocks_receipt_without_expiry_inference",()=>{
            RepositoryHelper("ExigirSinEscritorRecepcion",false);
            MessageFailure(()=>RepositoryHelper("ExigirSinEscritorRecepcion",true),"OPERACION_EN_CURSO","RECEPCION_ESCRITOR_ACTIVO");
        });
        run("doc132_video120018_upload_publishes_and_persists_actual_guard_reason",()=>{
            var previous=HttpContext.Current;
            try{foreach(var mode in new[]{"legacy","stopped","effect"})using(var f=new ReceiptFixture()){
                f.Repository.Lot.Estado="PENDIENTE_VERIFICACION";
                if(mode=="stopped")f.Repository.Lot.DetencionSolicitada=true;
                if(mode=="effect")f.Repository.File.EstadoEfecto="INCIERTO";
                DiagnosticoPublicoImportacion saved=null;int writes=0;
                Func<HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> factory=(http,op,input)=>new DiagnosticoOperacionImportacion.Captura(op,"RECEPCION",record=>{saved=record.Observacion;writes++;return "REGISTRADO";});
                var constructor=typeof(ImportacionCarpetasUpload).GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single(c=>c.GetParameters().Length==4);
                Func<HttpContext,ImportacionCarpetasContextAdapter,LimitesImportacionCarpetas,ServicioRecepcionImportacion> service=(h,a,l)=>f.Service;
                var handler=(ImportacionCarpetasUpload)constructor.Invoke(new object[]{f.Resources.Adapter,(Func<LimitesImportacionCarpetas>)(()=>f.Limits),service,factory});
                var worker=new ImportRequest{Body=ReceiptMultipart(f.Pdf),Mime="multipart/form-data; boundary=doc111-receipt"};var http=SessionFixture(worker:worker);worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());HttpContext.Current=http;
                handler.ProcessRequest(http);http.Response.Flush();
                var output=Newtonsoft.Json.Linq.JObject.Parse(worker.ResponseText);
                var cause=mode=="legacy"?"RECEPCION_LOTE_PENDIENTE_VERIFICACION":mode=="stopped"?"RECEPCION_LOTE_DETENIDO":"RECEPCION_EFECTO_ARCHIVO_PENDIENTE";
                Check(http.Response.StatusCode==409&&(string)output["codigo"]=="CONFLICTO_REVISION"&&output["incidencias"].Any(i=>(string)i["Codigo"]==cause),"DOC132 upload hides actual rejection behind generic revision");
                Check(writes==1&&TieneMotivo(saved,cause)&&f.Repository.Reservations==0&&f.StageFactories==0,"DOC132 rejection lost history or started staging");
            }}finally{HttpContext.Current=previous;}
        });
        run("doc132_shared_writer_original_exception_reaches_capture_without_changing_return",()=>{
            foreach(var failure in new Exception[]{new TimeoutException("PRIVATE_TIMEOUT"),new UnauthorizedAccessException("PRIVATE_PERMISSION"),new IOException("PRIVATE_IO"),new Exception("PRIVATE_UNKNOWN")}){
                var row=CapturarDiagnostico(new QueryRepository().Lot.Contexto,()=>{
                    var result=SharedWriterCatchProbe.AlmacenamientoDocumentoProduccionDocumental(failure);
                    Check(result=="PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO","DOC132 shared writer return changed");
                    return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};
                });
                Check(row.puntos.Contains("ESCRITOR_DOCUMENTO")&&row.certezaObservada=="INCIERTO","DOC132 shared writer lost boundary or fabricated certainty");
                var cause=failure is TimeoutException?"FALLO_TIEMPO_ESPERA":failure is UnauthorizedAccessException?"FALLO_PERMISO_ARCHIVO":failure is IOException?"FALLO_ENTRADA_SALIDA":null;
                Check(!PerfilImportacionJson.Escribir(row).Contains("PRIVATE_"),"DOC132 shared writer leaked raw exception");
                if(cause!=null)Check(TieneMotivo(row,cause),"DOC132 shared writer swallowed original typed cause");
                else Check(row.clasificacion=="ERROR_NO_CLASIFICADO","DOC132 shared writer invented unknown cause");
            }
        });
        run("doc132_shared_writer_without_import_capture_preserves_return_and_emits_no_trace",()=>{
            var previous=HttpContext.Current;var log=new StringWriter();var listener=new System.Diagnostics.TextWriterTraceListener(log);
            try{System.Diagnostics.Trace.Listeners.Add(listener);
                foreach(var http in new HttpContext[]{null,new HttpContext(new HttpRequest("","http://localhost/synthetic",""),new HttpResponse(new StringWriter()))}){
                    HttpContext.Current=http;if(http!=null)http.Items["DOC120_OPERACION"]=new string('a',32);
                    Check(SharedWriterCatchProbe.AlmacenamientoDocumentoProduccionDocumental(new IOException("PRIVATE_NO_CAPTURE"))=="PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO","DOC132 writer without capture changed return");
                }
                listener.Flush();Check(log.ToString()=="","DOC132 writer outside import emitted diagnostic");
            }finally{System.Diagnostics.Trace.Listeners.Remove(listener);listener.Dispose();HttpContext.Current=previous;}
        });
        run("doc132_shared_writer_cause_survives_legacy_adapter_with_one_invocation",()=>{
            using(var f=new DocumentAdapterFixture()){
                typeof(AdaptadorDocumentoImportacion).GetField("_invocar",BindingFlags.NonPublic|BindingFlags.Instance).SetValue(f.Adapter,new Action<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,string,SalidaAlmacenamientoLegacy>((c,d,p,o)=>{
                    f.Writers++;o.Respuesta=SharedWriterCatchProbe.AlmacenamientoDocumentoProduccionDocumental(new TimeoutException("PRIVATE_WRITER_TIMEOUT"));File.Delete(p);
                }));
                var row=CapturarDiagnostico(f.Lot.Contexto,()=>{Check(f.Run().Estado=="INCIERTO","DOC132 legacy rejection became confirmation");return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(row.codigo=="ERROR_INTERNO"&&TieneMotivo(row,"FALLO_TIEMPO_ESPERA")&&TieneMotivo(row,"LEGACY_ALMACENAMIENTO_RECHAZADO")&&f.Writers==1,"DOC132 original writer cause overwritten or writer replayed");
            }
        });
        run("doc132_shared_writer_failed_lookup_or_observer_preserves_original_rejection",()=>{
            foreach(var lookup in new[]{true,false}){
                WriterDiagnosticFailureProbe.DiagnosticoOperacionImportacion.FailLookup=lookup;WriterDiagnosticFailureProbe.DiagnosticoOperacionImportacion.Calls=0;
                var result=WriterDiagnosticFailureProbe.SharedWriterCatchProbe.AlmacenamientoDocumentoProduccionDocumental(new IOException("PRIVATE_ORIGINAL"));
                Check(result=="PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO"&&WriterDiagnosticFailureProbe.DiagnosticoOperacionImportacion.Calls==(lookup?1:2),"DOC132 shared writer diagnostic failure escaped or original return changed");
            }
        });
        run("doc132_legacy_unstructured_rejection_explicitly_limits_internal_cause_without_replay",()=>{
            using(var f=new DocumentAdapterFixture()){
                f.RejectWriter=true;ResultadoEfectoImportacion result=null;
                var row=CapturarDiagnostico(f.Lot.Contexto,()=>{result=f.Run();return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(TieneMotivo(row,"RETORNO_DOCUMENTAL_NO_CONFIRMADO")&&TieneMotivo(row,"LIMITE_LEGACY_NO_DETALLADO")&&result.Estado=="INCIERTO"&&f.Writers==1,"DOC132 legacy unknown cause was hidden/invented or replayed");
            }
        });
        run("doc132_legacy_exact_rejection_codes_are_translated_without_parsing_free_text",()=>{
            foreach(var suffix in new[]{"ARCHIVO_NO_DISPONIBLE","EXPEDIENTE_INVALIDO","CONTEXTO_INVALIDO","CLASE_DOCUMENTAL_INVALIDA","FECHA_INVALIDA","INDICE_GABINETE_INVALIDO","EXTENSION_INVALIDA","PERSISTENCIA_RECHAZADA","ALMACENAMIENTO_RECHAZADO"})using(var f=new DocumentAdapterFixture()){
                typeof(AdaptadorDocumentoImportacion).GetField("_invocar",BindingFlags.NonPublic|BindingFlags.Instance).SetValue(f.Adapter,new Action<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,string,SalidaAlmacenamientoLegacy>((c,d,p,o)=>{f.Writers++;o.Respuesta="PRODUCCION_CARGA_"+suffix;File.Delete(p);}));
                var row=CapturarDiagnostico(f.Lot.Contexto,()=>{Check(f.Run().Estado=="INCIERTO","DOC132 legacy rejection confirmed");return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(TieneMotivo(row,"LEGACY_"+suffix)&&f.Writers==1,"DOC132 known legacy rejection lost safe reason or replayed");
            }
        });
        run("doc132_asmx_failed_capture_installation_preserves_business_and_independent_trace",()=>{
            var previous=HttpContext.Current;var log=new StringWriter();var listener=new System.Diagnostics.TextWriterTraceListener(log);
            try{System.Diagnostics.Trace.Listeners.Add(listener);var resources=new ResourceFixture();int calls=0;
                Func<HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> factory=(http,op,input)=>{throw new IOException("PRIVATE_CAPTURE_FACTORY");};
                var constructor=typeof(WebServiceImportacionCarpetas).GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single(c=>c.GetParameters().Length==7);
                var endpoint=(WebServiceImportacionCarpetas)constructor.Invoke(new object[]{resources.Adapter,(Func<LimitesImportacionCarpetas>)(()=>RequestLimits()),null,null,null,null,factory});
                var worker=new ImportRequest{Body=System.Text.Encoding.UTF8.GetBytes("{\"solicitud\":{\"nivelRef\":\"7\"}}")};var http=SessionFixture(worker:worker);worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());HttpContext.Current=http;
                Func<HttpContext,LimitesImportacionCarpetas,AbrirImportacionSolicitud,object> operation=(h,l,r)=>{calls++;return new AvanceLoteImportacionResultado{loteId="20",estado="CONFIRMADO"};};
                var method=typeof(WebServiceImportacionCarpetas).GetMethod("EjecutarEntradaOperativa",BindingFlags.Instance|BindingFlags.NonPublic).MakeGenericMethod(typeof(AbrirImportacionSolicitud));var output=(RespuestaPerfilImportacion)method.Invoke(endpoint,new object[]{new AbrirImportacionSolicitud{nivelRef="7"},operation});listener.Flush();
                Check(output.ok&&calls==1&&output.diagnostico.estadoPersistencia=="NO_DISPONIBLE"&&log.ToString().Contains("punto=CAPTURA_DIAGNOSTICO")&&!log.ToString().Contains("PRIVATE_"),"DOC132 ASMX missing capture failure trace or changed business");
            }finally{System.Diagnostics.Trace.Listeners.Remove(listener);listener.Dispose();HttpContext.Current=previous;}
        });
        run("doc132_administration_unexpected_exception_is_traced_before_any_database_access",()=>{
            var previous=HttpContext.Current;var log=new StringWriter();var listener=new System.Diagnostics.TextWriterTraceListener(log);
            try{System.Diagnostics.Trace.Listeners.Add(listener);var http=SessionFixture();http.Session["GA_IDUSUARIOGESTION"]=new DiagnosticBadSessionValue();HttpContext.Current=http;
                var endpoint=new WebServiceImportacionCarpetas();var method=typeof(WebServiceImportacionCarpetas).GetMethod("Ejecutar",BindingFlags.Instance|BindingFlags.NonPublic).MakeGenericMethod(typeof(AbrirImportacionSolicitud));
                Func<ContextoPerfilImportacion,ServicioPerfilImportacion,PerfilImportacionCatalogAdapter,AbrirImportacionSolicitud,object> operation=(c,s,a,r)=>{throw new Exception("DOC132 unexpected admin business execution");};
                var output=(RespuestaPerfilImportacion)method.Invoke(endpoint,new object[]{new AbrirImportacionSolicitud{nivelRef="7"},operation});listener.Flush();
                Check(!output.ok&&output.codigo=="ERROR_INTERNO"&&log.ToString().Contains("punto=ENTRADA_ADMINISTRACION")&&log.ToString().Contains("operacion="+output.operacionId)&&!log.ToString().Contains("PRIVATE_"),"DOC132 admin boundary lost safe trace or changed response");
            }finally{System.Diagnostics.Trace.Listeners.Remove(listener);listener.Dispose();HttpContext.Current=previous;}
        });
        run("doc132_repository_translation_preserves_public_code_and_safe_phase_without_network",()=>{
            var context=new QueryRepository().Lot.Contexto;
            foreach(var mode in new[]{"schema","query","open","json"}){
                // Cadena invalida sintacticamente: falla antes de abrir conexion; nunca SQL real.
                var repo=new MySqlImportacionCarpetasRepository("PRIVATE_INVALID_CONNECTION_STRING");
                var row=CapturarDiagnostico(context,()=>{
                    Rejected("CAPACIDAD_NO_DISPONIBLE",()=>{
                        if(mode=="schema")repo.VerificarEsquema();
                        else if(mode=="query")repo.ComprobarCoincidencias(context,null,null,null);
                        else if(mode=="open")repo.SolicitarDetencion(context,"20",1);
                        else {var method=typeof(MySqlImportacionCarpetasRepository).GetMethod("LeerPersistido",BindingFlags.Static|BindingFlags.NonPublic).MakeGenericMethod(typeof(LoteImportacionCarpetas));try{method.Invoke(null,new object[]{"PRIVATE_INVALID_JSON"});}catch(TargetInvocationException e){throw e.InnerException;}}
                    });return new RespuestaPerfilImportacion{codigo="CAPACIDAD_NO_DISPONIBLE"};
                });
                var cause=mode=="schema"?"ESQUEMA_CONTROL_NO_DISPONIBLE":mode=="query"?"CONSULTA_CONTROL_FALLIDA":mode=="open"?"APERTURA_CONTROL_FALLIDA":"CONTRATO_PERSISTIDO_INVALIDO";
                Check(row.codigo=="CAPACIDAD_NO_DISPONIBLE"&&TieneMotivo(row,cause),"DOC132 repository lost phase/original public translation");
            }
            foreach(var stage in new[]{"OPERACION_CONTROL_FALLIDA","COMMIT_CONTROL_NO_CONFIRMADO"}){
                var row=CapturarDiagnostico(context,()=>{RepositoryHelper("ObservarFalloControl",new InvalidOperationException("PRIVATE_TRANSACTION"),stage,"CAPACIDAD_NO_DISPONIBLE");return new RespuestaPerfilImportacion{codigo="CAPACIDAD_NO_DISPONIBLE"};});
                Check(TieneMotivo(row,stage)&&row.certezaObservada=="INCIERTO","DOC132 transaction phase lost or inferred rollback");
            }
        });
        run("doc132_post_write_read_failure_preserves_confirmed_effect_with_specific_reason",()=>{
            var field=typeof(CoordinadorImportacionCarpetas).GetField("_vistaDocumental",BindingFlags.Instance|BindingFlags.NonPublic);
            using(var f=new DocumentPhaseFixture()){
                var original=(Func<ContextoImportacionCarpetas,string,string,VistaBarreraCreacionImportacion>)field.GetValue(f.Coordinator);field.SetValue(f.Coordinator,new Func<ContextoImportacionCarpetas,string,string,VistaBarreraCreacionImportacion>((c,l,r)=>{if(f.Source.Writers>0)throw new IOException("PRIVATE_FINAL_READ");return original(c,l,r);}));
                ResultadoFaseDocumentoImportacion result=null;var row=CapturarDiagnostico(f.Source.Lot.Contexto,()=>{result=f.Run();return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(result.Resultado.DocumentoId=="90"&&f.Source.Attempt.Estado=="CONFIRMADO"&&f.Source.Writers==1&&TieneMotivo(row,"LECTURA_POSTERIOR_DOCUMENTO_FALLIDA"),"DOC132 document refresh hides reason or invalidates durable effect");
                Check(result.Resultado.Estado=="INCIERTO"&&row.certezaObservada=="INCIERTO","DOC132 failed refresh fabricated authoritative final read");
            }
            using(var f=new CreationPhaseFixture()){
                var original=(Func<ContextoImportacionCarpetas,string,string,VistaBarreraCreacionImportacion>)field.GetValue(f.Coordinator);field.SetValue(f.Coordinator,new Func<ContextoImportacionCarpetas,string,string,VistaBarreraCreacionImportacion>((c,l,r)=>{if(f.Writers>0)throw new IOException("PRIVATE_FINAL_READ");return original(c,l,r);}));
                ResultadoFaseCreacionImportacion result=null;var row=CapturarDiagnostico(f.Stage.View.Lote.Contexto,()=>{result=f.Run();return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(result.Resultado.Expediente.ExpedienteId=="60"&&f.Attempt.Estado=="CONFIRMADO"&&f.Writers==1&&TieneMotivo(row,"LECTURA_POSTERIOR_CREACION_FALLIDA"),"DOC132 creation refresh hides reason or invalidates durable effect");
            }
        });
        run("doc132_receipt_failure_retains_cause_and_failed_failure_log_uses_independent_trace",()=>{
            foreach(var loggerFails in new[]{false,true})using(var f=new ReceiptFixture()){
                f.Repository.FailBeforeCommit=true;f.Repository.FailFailure=loggerFails;var log=new StringWriter();var listener=new System.Diagnostics.TextWriterTraceListener(log);
                try{System.Diagnostics.Trace.Listeners.Add(listener);var row=CapturarDiagnostico(f.Repository.Lot.Contexto,()=>{using(var input=new StagingStream(f.Pdf))Rejected("RESULTADO_INCIERTO",()=>f.Service.Recibir(f.Request,input));return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});listener.Flush();
                    Check(TieneMotivo(row,"RECEPCION_CONFIRMACION_FALLIDA")&&f.Completed().Length==1&&f.Repository.Commits==0&&f.Repository.FailureCalls==1,"DOC132 receipt lost original cause or retried");
                    if(loggerFails)Check(log.ToString().Contains("punto=REGISTRO_FALLO_RECEPCION")&&!log.ToString().Contains("PRIVATE_"),"DOC132 failed receipt log has no independent safe trace");
                }finally{System.Diagnostics.Trace.Listeners.Remove(listener);listener.Dispose();}
            }
        });
        run("doc132_partial_original_cause_is_bound_to_the_authorized_file",()=>{
            using(var f=new CreationStagingFixture()){
                f.Partial();f.AddFile();File.Delete(f.PathFor("31"));var before=f.View.Archivos.Count;
                var row=CapturarDiagnostico(f.View.Lote.Contexto,()=>{using(var held=f.Keep()){Check(held.Resultado.ArchivosInciertos.Contains("31"),"DOC132 partial missing original changed eligibility");}return new RespuestaPerfilImportacion{ok=true,codigo="OK"};});
                Check(TieneMotivo(row,"ORIGINAL_COMPROBACION_FALLIDA")&&row.incidencias.Any(i=>i.Campo=="ARCHIVO:31")&&f.View.Archivos.Count==before,"DOC132 original diagnosis lost file or shrank inventory");
            }
        });
        run("doc132_cleanup_failure_identifies_journal_or_ack_without_repeating_removal",()=>{
            foreach(var final in new[]{false,true})using(var f=new CleanupFixture()){
                f.FailPrepare=!final;f.FailFinal=final;LimpiezaOriginalImportacionResultado result=null;
                var row=CapturarDiagnostico(f.Source.Phase.Source.Lot.Contexto,()=>{result=f.Run();return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(result.codigo=="LIMPIEZA_NO_CONFIRMADA"&&TieneMotivo(row,final?"LIMPIEZA_ACUSE_FALLIDO":"LIMPIEZA_DIARIO_FALLIDO")&&f.Removed==(final?1:0),"DOC132 cleanup lost stage or repeated removal");
            }
        });
        run("doc132_physical_verification_field_causes_and_exact_name_conflict",()=>{DocumentVerificationCases();RunNombreListadoAsignacion();});
        run("doc132_creation_false_return_and_missing_or_incompatible_ack_have_safe_causes",()=>{
            foreach(var mode in new[]{"no","partial","verify","missing","different"}){
                var f=new CreationAdapterFixture();if(mode=="no")f.Reply="NO";if(mode=="partial")f.Relation=0;if(mode=="verify")f.CanVerify=false;
                if(mode=="missing"||mode=="different")typeof(AdaptadorExpedienteImportacion).GetField("_registrar",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(f.Adapter,new Func<ComandoCreacionExpedienteImportacion,ResultadoEfectoImportacion,ResultadoEfectoImportacion>((c,r)=>{f.Saves++;if(mode=="missing")return null;var changed=ReceiptClone(r);changed.Codigo="PRIVATE_DIFFERENT_ACK";return changed;}));
                ResultadoEfectoImportacion result=null;var row=CapturarDiagnostico(f.Catalog.Source.Context,()=>{result=f.Create();return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                var cause=mode=="no"?"RETORNO_CREACION_NO_CONFIRMADO":mode=="partial"?"RETORNO_CREACION_INCOMPLETO":mode=="verify"?"COMPROBACION_CREACION_NO_COINCIDE":mode=="missing"?"ACUSE_CREACION_AUSENTE":"ACUSE_CREACION_INCOMPATIBLE";
                Check(TieneMotivo(row,cause)&&result.Estado=="INCIERTO"&&f.Calls==1&&f.Saves==1,"DOC132 creation missing cause or repeated writer");
            }
        });
        run("doc132_v1_v2_document_checkpoint_ack_failures_have_safe_causes",()=>{
            foreach(var missing in new[]{false,true})using(var f=new DocumentAdapterFixture()){
                typeof(AdaptadorDocumentoImportacion).GetField("_registrar",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(f.Adapter,new Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,ResultadoEfectoImportacion>((c,r)=>{f.Checkpoints++;if(missing)return null;var changed=ReceiptClone(r);changed.Codigo="PRIVATE_DIFFERENT_ACK";return changed;}));
                ResultadoEfectoImportacion result=null;var row=CapturarDiagnostico(f.Lot.Contexto,()=>{result=f.Run();return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(TieneMotivo(row,missing?"ACUSE_DOCUMENTO_AUSENTE":"ACUSE_DOCUMENTO_INCOMPATIBLE")&&result.Estado=="INCIERTO"&&f.Writers==1&&f.Checkpoints==1,"DOC132 V1 checkpoint cause/replay");
            }
            using(var f=new AdapterV2Fixture()){
                f.Mode="save_bad";ResultadoEfectoImportacion result=null;var row=CapturarDiagnostico(f.Disk.Source.Lot.Contexto,()=>{result=f.Run();return new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"};});
                Check(TieneMotivo(row,"ACUSE_DOCUMENTO_INCOMPATIBLE")&&result.Estado=="INCIERTO"&&f.Writers==1&&f.Saves==1&&f.Observations==1,"DOC132 V2 checkpoint cause/replay");
            }
        });
        run("doc132_reconciliation_keeps_false_reason_exception_and_lost_ack_without_new_writer",()=>{
            foreach(var mode in new[]{"false","exception","save","lost"})using(var f=new ReconciliationFixture()){
                f.Verify=mode!="false";f.ThrowVerify=mode=="exception";f.ThrowSave=mode=="save";f.LoseResponse=mode=="lost";var s=f.Source.Phase.Source;int writers=s.Writers;ResultadoReconciliacionImportacion result=null;
                var row=CapturarDiagnostico(s.Lot.Contexto,()=>{result=f.Run();return new RespuestaPerfilImportacion{ok=result.Resuelta,codigo=result.Resuelta?"OK":"RESULTADO_INCIERTO"};});
                var cause=mode=="false"?"RECONCILIACION_SIN_CONFIRMACION":mode=="exception"?"RECONCILIACION_COMPROBACION_FALLIDA":"CHECKPOINT_RECONCILIACION_NO_CONFIRMADO";
                Check(TieneMotivo(row,cause)&&s.Writers==writers&&result.Resuelta==(mode=="lost"),"DOC132 reconciliation lost diagnostic or replayed effect");
                if(mode=="false")Check(TieneMotivo(row,"COMPROBACION_DOCUMENTO_NO_COINCIDE"),"DOC132 verifier lost its false reason");
                Check(row.certezaObservada==(mode=="lost"?"CONFIRMADO":"INCIERTO"),"DOC132 reconciliation changed certainty");
            }
        });
        run("doc132_v2_recovery_rejection_retains_absence_or_positive_proof_reason",()=>{
            foreach(var positive in new[]{false,true})using(var f=new RecoveryV2Fixture(positive)){
                f.Physical=false;var snapshot=f.Sql.State.Snapshot();
                var row=CapturarDiagnostico(f.Sql.State.Lot.Contexto,()=>{Rejected("CONFLICTO_REVISION",()=>f.Run());return new RespuestaPerfilImportacion{codigo="CONFLICTO_REVISION"};});
                Check(TieneMotivo(row,positive?"RECUPERACION_COMPROBACION_FALLIDA":"AUSENCIA_DOCUMENTAL_NO_ACREDITADA")&&f.Saves==0&&f.Sql.State.Snapshot()==snapshot,"DOC132 V2 recovery lost reason or changed evidence");
            }
        });
        run("doc132_known_technical_categories_preserve_certainty_and_exclude_private_messages",()=>{
            var driver=(Exception)System.Runtime.Serialization.FormatterServices.GetUninitializedObject(typeof(MySql.Data.MySqlClient.MySqlException));
            var errors=new Exception[]{new TimeoutException("PRIVATE_SQL_PASSWORD"),new UnauthorizedAccessException("PRIVATE_PATH"),new IOException("PRIVATE_PATH"),driver,new Exception("PRIVATE_UNKNOWN")};
            var codes=new[]{"FALLO_TIEMPO_ESPERA","FALLO_PERMISO_ARCHIVO","FALLO_ENTRADA_SALIDA","FALLO_BASE_DATOS",null};
            for(int i=0;i<errors.Length;i++){
                var r=new QueryRepository();var capture=DiagnosticCapture(r);capture.Observar(errors[i],"ALMACENAMIENTO","VERIFICACION_DOCUMENTO");capture.Finalizar(new RespuestaPerfilImportacion{codigo="ERROR_INTERNO"});var row=r.Diagnostics.Single();
                Check(row.codigo=="ERROR_INTERNO"&&row.certezaObservada=="INCIERTO"&&row.clasificacion==(codes[i]==null?"ERROR_NO_CLASIFICADO":"FALLO_TECNICO"),"DOC132 technical category changed code/certainty or remained unclassified");
                Check(codes[i]==null?row.incidencias.Count==0:row.incidencias.Any(e=>e.Codigo==codes[i]),"DOC132 missing safe technical cause");
                Check(!PerfilImportacionJson.Escribir(row).Contains("PRIVATE_"),"DOC132 technical cause leaked private message");
            }
        });
        run("doc132_failed_diagnostic_persistence_has_independent_trace_without_retry",()=>{
            var log=new StringWriter();var listener=new System.Diagnostics.TextWriterTraceListener(log);int writes=0;
            try{System.Diagnostics.Trace.Listeners.Add(listener);var r=new QueryRepository();var capture=DiagnosticCapture(r,store:record=>{writes++;throw new IOException("PRIVATE_SQL_PASSWORD");});
                var response=new RespuestaPerfilImportacion{ok=true,codigo="OK"};var before=PerfilImportacionJson.Escribir(response);var meta=capture.Finalizar(response);listener.Flush();
                Check(meta.estadoPersistencia=="NO_CONFIRMADO"&&writes==1&&before==PerfilImportacionJson.Escribir(response),"DOC132 failed diagnostics changed business/retried");
                Check(log.ToString().Contains("punto=PERSISTENCIA_DIAGNOSTICO")&&log.ToString().Contains("operacion="+meta.operacionId)&&!log.ToString().Contains("PRIVATE_"),"DOC132 no independent safe persistence trace");
            }finally{System.Diagnostics.Trace.Listeners.Remove(listener);listener.Dispose();}
        });
        run("egresos_preparation_stale_revision_records_error_then_explicit_correction_without_writer",()=>{
            var previous=HttpContext.Current;
            try{using(var f=new DocumentPhaseFixture()){
                f.Source.Lot.Estado="EN_CURSO";var repository=new NombreMemoryRepository{View=NombreView(f)};
                var coordinator=new CoordinadorImportacionCarpetas(()=>f.Source.Lot.Contexto,f,n=>f.Source.Lot.Contexto,(c,s)=>{},repository,(c,s,n)=>new List<string>(),(c,s,a)=>{},(l,a)=>new AlmacenStagingImportacion(f.Source.Stage.Receipt.Root,f.Source.Stage.Receipt.Limits,l,a,10,200));
                HttpContext.Current=new HttpContext(new HttpRequest("","http://localhost/synthetic",""),new HttpResponse(new StringWriter()));
                var observations=new List<DiagnosticoPublicoImportacion>();Func<RegistroDiagnosticoImportacion,string> store=record=>{RepositoryHelper("ParametrosDiagnostico",record.Contexto);observations.Add(DiagnosticoOperacionImportacion.ProyectarDiagnostico(record.Observacion));return "REGISTRADO";};
                var before=PerfilImportacionJson.Escribir(repository.View);var original=File.ReadAllBytes(f.Source.Stage.PathFor("30"));var originalName=f.Source.FileRecord.NombreOriginal;
                var rejected=NombreRequest(repository.View);rejected.nombrePropuesto="1846-DOC131.pdf";rejected.revisionArchivoEsperada++;
                var capture=new DiagnosticoOperacionImportacion.Captura(new string('a',32),"CORREGIR_NOMBRE",store);DiagnosticoOperacionImportacion.InstalarCaptura(HttpContext.Current,capture);
                try{coordinator.CorregirNombreArchivo(rejected);throw new Exception("DOC131 planned stale revision was accepted");}catch(PerfilImportacionException ex){Check(ex.Codigo=="CONFLICTO_REVISION","DOC131 planned failure changed");DiagnosticoOperacionImportacion.Registrar(ex,"OPERATIVA",new string('a',32));}
                Check(capture.Finalizar(new RespuestaPerfilImportacion{codigo="CONFLICTO_REVISION"}).estadoPersistencia=="REGISTRADO"&&repository.Writes==0&&before==PerfilImportacionJson.Escribir(repository.View),"DOC131 planned rejection changed business or lost diagnostic");
                var saved=observations.Single();Check(saved.archivoId==f.Source.FileRecord.ArchivoId&&saved.loteId==f.Source.Lot.LoteId&&saved.codigo=="CONFLICTO_REVISION"&&saved.clasificacion=="RECHAZO_CONOCIDO"&&saved.certezaObservada=="INCIERTO","DOC131 planned failure lost file or inferred no start");
                var accepted=NombreRequest(repository.View);accepted.claveOperacion="correction-after-planned-rejection";accepted.nombrePropuesto="1846-DOC131.pdf";
                var second=new DiagnosticoOperacionImportacion.Captura(new string('b',32),"CORREGIR_NOMBRE",store);DiagnosticoOperacionImportacion.InstalarCaptura(HttpContext.Current,second);var corrected=coordinator.CorregirNombreArchivo(accepted);
                Check(second.Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK",datos=corrected}).estadoPersistencia=="REGISTRADO"&&repository.Writes==1&&corrected.versionCorreccion==1&&f.Source.Writers==0&&f.Reservations==0&&f.Stops==0,"DOC131 corrected revision repeats or starts documentary effect");
                Check(observations.Count==2&&observations[0].codigo=="CONFLICTO_REVISION"&&observations[1].certezaObservada=="CONFIRMADO","DOC131 successful correction overwrote previous failure");
                Check(original.SequenceEqual(File.ReadAllBytes(f.Source.Stage.PathFor("30")))&&f.Source.FileRecord.NombreOriginal==originalName,"DOC131 planned rejection/correction altered original PDF");
            }}finally{DiagnosticoOperacionImportacion.InstalarCaptura(HttpContext.Current,null);HttpContext.Current=previous;}
        });
        run("membership_columns_match_mysql51_fixture_for_file_and_all_other_scopes",()=>{
            var schema=Newtonsoft.Json.JsonConvert.DeserializeObject<DataSet>(File.ReadAllText("doc111-esquema-instalado-mysql51.json"));
            var columns=schema.Tables["Columnas"].Rows.Cast<DataRow>().GroupBy(r=>Convert.ToString(r["TABLE_NAME"])).ToDictionary(g=>g.Key,g=>new HashSet<string>(g.Select(r=>Convert.ToString(r["COLUMN_NAME"]))));
            Check(!columns["ra_integracion_archivo"].Contains("lote_id")&&columns["ra_integracion_raiz"].Contains("lote_id"),"DOC131 schema fixture lost indirect file ownership");
            foreach(var row in new[]{new DiagnosticoPublicoImportacion{loteId="20",archivoId="30"},new DiagnosticoPublicoImportacion{loteId="20"},new DiagnosticoPublicoImportacion{loteId="20",raizId="40"},new DiagnosticoPublicoImportacion{planId="10"},new DiagnosticoPublicoImportacion{loteId="20",raizId="40",archivoId="30",intentoId="50"},new DiagnosticoPublicoImportacion{loteId="20",raizId="40",intentoId="50"},new DiagnosticoPublicoImportacion{loteId="20",archivoId="30",intentoId="50"}}){
                var parameters=new List<object>();var sql=(string)RepositoryHelper("SqlVinculosDiagnostico",row,parameters);
                foreach(Match select in Regex.Matches(sql,@"EXISTS\(SELECT 1 (FROM [^()]*)\)")){
                    var body=select.Groups[1].Value;var aliases=new Dictionary<string,string>();
                    foreach(Match table in Regex.Matches(body,@"\b(?:FROM|JOIN) (ra_integracion_\w+)(?: (?!WHERE\b|INNER\b|JOIN\b)([a-z]\w*))?")){var name=table.Groups[1].Value;Check(columns.ContainsKey(name),"DOC131 unknown membership table "+name);aliases[table.Groups[2].Success?table.Groups[2].Value:name]=name;}
                    foreach(Match reference in Regex.Matches(body,@"\b([a-z]\w*)\.(\w+)\b")){var alias=reference.Groups[1].Value;var column=reference.Groups[2].Value;Check(aliases.ContainsKey(alias)&&columns[aliases[alias]].Contains(column),"DOC131 unknown qualified membership column "+alias+"."+column);}
                    foreach(Match reference in Regex.Matches(body,@"(?<![@.\w])(\w+)\s*=")){var column=reference.Groups[1].Value;Check(aliases.Count==1&&columns[aliases.Values.Single()].Contains(column),"DOC131 membership column absent in schema: "+aliases.Values.First()+"."+column);}
                }
            }
        });
        run("capture_preserves_destination_required_by_real_repository_authority",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r,store:record=>{
                var parameters=(List<object>)RepositoryHelper("ParametrosDiagnostico",record.Contexto);
                Check(record.Contexto.RutaCanonica==r.Lot.Contexto.RutaCanonica&&parameters.Contains(r.Lot.Contexto.UsuarioRef),"DOC131 capture lost authorized logical destination");
                return r.GuardarDiagnostico(record);
            });
            Check(capture.Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK"}).estadoPersistencia=="REGISTRADO"&&r.Diagnostics.Count==1,"DOC131 production authority rejects captured context");
            Check(!PerfilImportacionJson.Escribir(r.Diagnostics.Single()).Contains("RutaCanonica"),"DOC131 logical path leaked into public observation");
        });
        run("membership_select_uses_mysql51_dual_and_keeps_every_parent_binding",()=>{
            var r=new QueryRepository();var parameters=(List<object>)RepositoryHelper("ParametrosDiagnostico",r.Lot.Contexto);
            var row=new DiagnosticoPublicoImportacion{planId="10",loteId="20",raizId="40",archivoId="30",intentoId="50"};
            var sql=(string)RepositoryHelper("SqlVinculosDiagnostico",row,parameters);
            Check(sql.StartsWith("SELECT 1 AS autorizado FROM DUAL WHERE 1=1 AND EXISTS(",StringComparison.Ordinal)&&sql.Contains("l.solicitante_ref=@usuario")&&sql.Contains("l.ambito_ref=@empresa")&&sql.Contains("l.nivel_ref=@nivel"),"DOC131 membership query is invalid for MySQL5.1 or lacks ownership");
            foreach(var key in new[]{"@plan","@lote","@raiz","@archivo","@intento"})Check(parameters.Contains(key),"DOC131 omitted parent parameter");
            Check(sql.Contains("lote_id=@lote AND plan_id=@plan")&&sql.Contains("INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE a.archivo_id=@archivo AND r.lote_id=@lote AND r.raiz_id=@raiz")&&sql.Contains("i.intento_id=@intento AND i.lote_id=@lote AND i.archivo_id=@archivo AND i.raiz_id=@raiz"),"DOC131 parent coherence lost");
            Check(RepositoryHelper("SqlVinculosDiagnostico",new DiagnosticoPublicoImportacion{archivoId="30"},new List<object>())==null,"DOC131 orphan resource accepted");
            Check(!Regex.IsMatch(sql,@"\b(INSERT|UPDATE|DELETE|FOR UPDATE)\b"),"DOC131 membership mutates business");
        });
        run("completed_lot_without_historical_diagnostics_remains_completed",()=>{
            var r=new QueryRepository();r.Lot.Estado="COMPLETADO";var before=PerfilImportacionJson.Escribir(r.Lot);
            var result=DiagnosticReader(r).ConsultarDiagnosticos(new ConsultarDiagnosticosImportacionSolicitud{nivelRef=r.Lot.Contexto.NivelRef,loteId=r.Lot.LoteId});
            Check(result.disponible&&result.elementos.Count==0&&result.hastaId==null&&result.siguienteCursor==null&&r.DiagnosticWrites==0&&before==PerfilImportacionJson.Escribir(r.Lot),"DOC131 empty history changed completed lot or became unavailable");
        });
        run("confirmed_business_survives_logger_failure",()=>{
            var r=new QueryRepository();int writes=0;var capture=DiagnosticCapture(r,store:record=>{writes++;throw new IOException("PRIVATE_SQL_PASSWORD_PATH");});
            capture.Observar(new Exception("PRIVATE_SQL_PASSWORD_PATH"),"ALMACENAMIENTO","CHECKPOINT_DOCUMENTO");
            var response=new RespuestaPerfilImportacion{ok=true,codigo="OK",datos=new AvanceLoteImportacionResultado{loteId="20",archivoId="30",raizId="40",intentoId="50",estado="CONFIRMADO"}};var before=PerfilImportacionJson.Escribir(response);
            var meta=capture.Finalizar(response);Check(meta.estadoPersistencia=="NO_CONFIRMADO"&&writes==1&&PerfilImportacionJson.Escribir(response)==before,"DOC131 logger changed business");
            Check(capture.Finalizar(response).estadoPersistencia==meta.estadoPersistencia&&writes==1,"DOC131 logger retried");
        });
        run("rejection_retained_after_new_reader",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);capture.ObservarEstado("NO_INICIADO");capture.Observar(DiagnosticFailure(),"ALMACENAMIENTO","ENTRADA");
            Check(capture.Finalizar(new RespuestaPerfilImportacion{codigo="CAPACIDAD_NO_DISPONIBLE"}).estadoPersistencia=="REGISTRADO","DOC131 capture not persisted");
            var before=PerfilImportacionJson.Escribir(r.Lot);var reader=DiagnosticReader(r);var request=new ConsultarDiagnosticosImportacionSolicitud{nivelRef=r.Lot.Contexto.NivelRef,loteId="20"};
            var first=reader.ConsultarDiagnosticos(request);var second=DiagnosticReader(r).ConsultarDiagnosticos(request);
            Check(first.elementos.Single().operacionId==second.elementos.Single().operacionId&&first.elementos.Single().certezaObservada=="NO_INICIADO"&&r.DiagnosticWrites==1&&before==PerfilImportacionJson.Escribir(r.Lot),"DOC131 reread changed history/business");
        });
        run("unknown_exception_does_not_invent_cause_or_attempt",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);capture.Observar(new Exception("PRIVATE_SQL_PASSWORD_PATH"),"ALMACENAMIENTO","COORDINACION_DOCUMENTO");capture.Finalizar(new RespuestaPerfilImportacion{codigo="ERROR_INTERNO"});
            var row=r.Diagnostics.Single();Check(row.intentoId==null&&row.certezaObservada=="INCIERTO"&&row.clasificacion=="ERROR_NO_CLASIFICADO"&&!PerfilImportacionJson.Escribir(row).Contains("PRIVATE_"),"DOC131 fabricated cause or leaked details");
        });
        run("pending_reservation_is_not_a_proven_failure",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);capture.ObservarEstado("RESERVADO");capture.Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK",datos=new AvanceLoteImportacionResultado{loteId="20",estado="RESERVADO"}});
            Check(r.Diagnostics.Single().certezaObservada=="PENDIENTE"&&r.Diagnostics.Single().clasificacion=="RESULTADO_OBSERVADO","DOC131 pending became failure/confirmed");
        });
        run("generic_entry_keeps_specific_correction_phase",()=>{
            var r=new QueryRepository();var capture=new DiagnosticoOperacionImportacion.Captura(new string('a',32),"CORREGIR_NOMBRE",r.GuardarDiagnostico);capture.Vincular(r.Lot.Contexto,"20","40","30");
            capture.Observar(DiagnosticFailure(),"OPERATIVA","ENTRADA");capture.Finalizar(new RespuestaPerfilImportacion{codigo="CAPACIDAD_NO_DISPONIBLE"});Check(r.Diagnostics.Single().fase=="CORREGIR_NOMBRE","DOC131 lost specific phase at entry");
        });
        run("recovery_closure_and_unresolved_verification_are_not_document_confirmation",()=>{
            var r=new QueryRepository();DiagnosticCapture(r).Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK",datos=new RecuperacionDocumentoImportacionResultado{loteId="20",cierreSinInvocacion=true}});
            Check(r.Diagnostics.Last().certezaObservada=="NO_INICIADO","DOC131 closure became document confirmation");
            DiagnosticCapture(r).Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK",datos=new ReconciliacionRecursoImportacionResultado{loteId="20",resuelta=false}});
            Check(r.Diagnostics.Last().certezaObservada=="INCIERTO","DOC131 unresolved verification became confirmation");
        });
        run("captured_failure_and_confirmed_effect_coexist",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);capture.Observar(DiagnosticFailure(),"ALMACENAMIENTO","CHECKPOINT_DOCUMENTO");capture.Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK"});var row=r.Diagnostics.Single();
            Check(row.codigo=="CAPACIDAD_NO_DISPONIBLE"&&row.incidencias.Single().Codigo=="NOMBRE_ARCHIVO_INVALIDO"&&row.certezaObservada=="CONFIRMADO","DOC131 lost initial error or final certainty");
        });
        run("detail_is_bounded_and_sanitized",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);for(int i=0;i<30;i++)capture.Observar(new ConfiguracionPerfilImportacionException(new List<IncidenciaPerfilImportacion>{new IncidenciaPerfilImportacion("PRIVATE_FIELD","PRIVATE_CODE",new string('x',20000)+"PRIVATE_SQL_PASSWORD")}),"ALMACENAMIENTO","ESCRITOR_DOCUMENTO");
            capture.Finalizar(new RespuestaPerfilImportacion{codigo="ERROR_INTERNO"});var row=r.Diagnostics.Single();var json=PerfilImportacionJson.Escribir(row);
            Check(row.incidencias.Count<=16&&row.detalleLimitado&&json.Length<=16384&&!json.Contains("PRIVATE_")&&row.puntos.Count<=4,"DOC131 unbounded/private details");
        });
        run("denied_request_has_no_diagnostic_details",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);Check(capture.Finalizar(new RespuestaPerfilImportacion{codigo="ACCESO_DENEGADO"}).estadoPersistencia=="NO_VINCULABLE"&&r.DiagnosticWrites==0,"DOC131 denied writes");
        });
        run("no_context_does_not_fabricate_a_lot",()=>{
            int writes=0;var capture=new DiagnosticoOperacionImportacion.Captura(new string('a',32),"RECEPCION",row=>{writes++;return "REGISTRADO";});
            Check(capture.Finalizar(new RespuestaPerfilImportacion{codigo="ERROR_INTERNO"}).estadoPersistencia=="NO_VINCULABLE"&&writes==0,"DOC131 invented context");
        });
        run("context_change_invalidates_capture_without_business_exception",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);var changed=ReceiptClone(r.Lot.Contexto);changed.UsuarioRef="999";
            capture.Vincular(changed);capture.Vincular(r.Lot.Contexto);
            Check(capture.Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK"}).estadoPersistencia=="NO_VINCULABLE"&&r.DiagnosticWrites==0,"DOC131 mixed authorized contexts");
        });
        run("read_composition_does_not_resolve_connections",()=>{
            var http=new HttpContext(new HttpRequest("","http://localhost/synthetic",""),new HttpResponse(new StringWriter()));
            Check(ComposicionDiagnosticoImportacion.CrearCaptura(http,new string('a',32),new ConsultarDiagnosticosImportacionSolicitud{nivelRef="7"})==null,"DOC131 read enables persistence");
        });
        run("started_effect_cannot_be_reset_by_no_start_observation",()=>{
            var r=new QueryRepository();var capture=DiagnosticCapture(r);capture.ObservarEstado("EN_CURSO");capture.ObservarEstado("NO_INICIADO");capture.Observar(new TimeoutException("PRIVATE_SQL_PASSWORD"),"ALMACENAMIENTO","CHECKPOINT_DOCUMENTO");
            capture.Finalizar(new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"});Check(r.Diagnostics.Single().certezaObservada=="INCIERTO","DOC131 timeout became no start");
        });
        run("business_rollback_completes_before_independent_diagnostic_flush",()=>{
            var r=new QueryRepository();bool rolledBack=false;int businessRows=0;
            var capture=DiagnosticCapture(r,store:row=>{Check(rolledBack&&businessRows==0,"DOC131 flush preceded rollback");return r.GuardarDiagnostico(row);});
            try{businessRows++;throw new IOException("PRIVATE_SQL_PASSWORD");}catch(Exception e){capture.Observar(e,"ALMACENAMIENTO","ESCRITOR_DOCUMENTO");}finally{businessRows=0;rolledBack=true;}
            Check(capture.Finalizar(new RespuestaPerfilImportacion{codigo="RESULTADO_INCIERTO"}).estadoPersistencia=="REGISTRADO"&&r.Diagnostics.Count==1&&businessRows==0,"DOC131 failed to keep diagnostic independent of business rollback");
        });
        run("asmx_finalizes_once_after_business_delegate_and_clears_request",()=>{
            var previous=HttpContext.Current;
            try{
                var resources=new ResourceFixture();var repository=new QueryRepository();bool completed=false;int writes=0;
                Func<HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> factory=(http,op,input)=>{
                    var c=DiagnosticCapture(repository,op,record=>{Check(completed,"DOC131 finalized inside operation");writes++;return "REGISTRADO";});return c;
                };
                var constructor=typeof(WebServiceImportacionCarpetas).GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single(c=>c.GetParameters().Length==7);
                var endpoint=(WebServiceImportacionCarpetas)constructor.Invoke(new object[]{resources.Adapter,(Func<LimitesImportacionCarpetas>)(()=>RequestLimits()),null,null,null,null,factory});
                var worker=new ImportRequest{Body=System.Text.Encoding.UTF8.GetBytes("{\"solicitud\":{\"nivelRef\":\"7\"}}")};var http=SessionFixture(worker:worker);worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());HttpContext.Current=http;
                Func<HttpContext,LimitesImportacionCarpetas,AbrirImportacionSolicitud,object> operation=(h,l,r)=>{completed=true;return new AvanceLoteImportacionResultado{loteId="20",archivoId="30",estado="CONFIRMADO"};};
                var method=typeof(WebServiceImportacionCarpetas).GetMethod("EjecutarEntradaOperativa",BindingFlags.Instance|BindingFlags.NonPublic).MakeGenericMethod(typeof(AbrirImportacionSolicitud));
                var output=(RespuestaPerfilImportacion)method.Invoke(endpoint,new object[]{new AbrirImportacionSolicitud{nivelRef="7"},operation});
                Check(output.ok&&output.codigo=="OK"&&output.diagnostico.estadoPersistencia=="REGISTRADO"&&writes==1&&DiagnosticoOperacionImportacion.CapturaActual()==null,"DOC131 ASMX lifecycle changed response or leaked capture");
            }finally{HttpContext.Current=previous;}
        });
        run("upload_finalizes_after_receipt_commit_without_document_confirmation",()=>{
            var previous=HttpContext.Current;
            try{using(var f=new ReceiptFixture()){
                int writes=0;DiagnosticoPublicoImportacion saved=null;
                Func<HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> factory=(http,op,input)=>new DiagnosticoOperacionImportacion.Captura(op,"RECEPCION",record=>{Check(f.Repository.Commits==1,"DOC131 receipt finalized before commit");writes++;saved=record.Observacion;return "REGISTRADO";});
                var constructor=typeof(ImportacionCarpetasUpload).GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single(c=>c.GetParameters().Length==4);
                Func<HttpContext,ImportacionCarpetasContextAdapter,LimitesImportacionCarpetas,ServicioRecepcionImportacion> service=(h,a,l)=>f.Service;
                var handler=(ImportacionCarpetasUpload)constructor.Invoke(new object[]{f.Resources.Adapter,(Func<LimitesImportacionCarpetas>)(()=>f.Limits),service,factory});
                var worker=new ImportRequest{Body=ReceiptMultipart(f.Pdf),Mime="multipart/form-data; boundary=doc111-receipt"};var http=SessionFixture(worker:worker);worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());HttpContext.Current=http;
                handler.ProcessRequest(http);http.Response.Flush();
                Check(writes==1&&saved.fase=="RECEPCION"&&saved.certezaObservada=="CONFIRMADO"&&worker.ResponseText.Contains("\"estadoEfecto\":\"NO_INICIADO\"")&&DiagnosticoOperacionImportacion.CapturaActual()==null,"DOC131 receipt became documentary confirmation");
            }}finally{HttpContext.Current=previous;}
        });
        run("new_endpoint_rechecks_owner_and_revocation",()=>{
            var r=new QueryRepository();DiagnosticCapture(r).Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK"});var request=new ConsultarDiagnosticosImportacionSolicitud{nivelRef=r.Lot.Contexto.NivelRef,loteId="20"};
            var before=r.DiagnosticReads;var other=ReceiptClone(r.Lot.Contexto);other.UsuarioRef="999";
            Action<Action> denied=action=>{try{action();throw new Exception("DOC131 expected denied");}catch(PerfilImportacionException error){Check(error.Codigo=="ACCESO_DENEGADO","DOC131 wrong denial");}};
            denied(()=>DiagnosticReader(r,()=>other).ConsultarDiagnosticos(request));denied(()=>DiagnosticReader(r,authorize:(c,p)=>{throw new PerfilImportacionException("ACCESO_DENEGADO","private");}).ConsultarDiagnosticos(request));Check(r.DiagnosticReads==before,"DOC131 read before authority");
        });
        run("cursor_does_not_repeat_rows_when_append_occurs",()=>{
            var r=new QueryRepository();for(int i=0;i<3;i++)DiagnosticCapture(r).Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK"});
            var reader=DiagnosticReader(r);var f=new ConsultarDiagnosticosImportacionSolicitud{nivelRef=r.Lot.Contexto.NivelRef,loteId="20",tamanoPagina=2};var page=reader.ConsultarDiagnosticos(f);
            DiagnosticCapture(r).Finalizar(new RespuestaPerfilImportacion{ok=true,codigo="OK"});f.antesDeId=page.siguienteCursor;f.hastaId=page.hastaId;var next=reader.ConsultarDiagnosticos(f);
            Check(page.elementos.Select(d=>d.diagnosticoId).SequenceEqual(new[]{"3","2"})&&next.elementos.Single().diagnosticoId=="1","DOC131 unstable cursor");
        });
        run("query_shape_is_scoped_select_only",()=>{
            var r=new QueryRepository();var parameters=new List<object>();var f=new ConsultarDiagnosticosImportacionSolicitud{nivelRef=r.Lot.Contexto.NivelRef,loteId="20",tipoRecurso="ARCHIVO",recursoId="30"};
            var sql=(string)RepositoryHelper("PredicadoConsultaDiagnostico",r.Lot.Contexto,f,parameters);
            Check(sql.Contains("d.usuario_ref=@usuario")&&sql.Contains("d.ambito_ref=@empresa")&&sql.Contains("d.nivel_ref=@nivel")&&sql.Contains("d.archivo_id=@recurso")&&!sql.Contains("FOR UPDATE")&&!sql.Contains("UPDATE ")&&!sql.Contains("DELETE "),"DOC131 unscoped/mutating query");
            Check(parameters.Contains("@recurso")&&parameters.Contains((uint)30),"DOC131 resource not parameterized");
        });
        run("closed_dto_and_page_limits",()=>{
            foreach(var size in new[]{0,101}){bool rejected=false;try{ServicioConsultaImportacion.ValidarConsultaDiagnostico(new ConsultarDiagnosticosImportacionSolicitud{nivelRef="3",tamanoPagina=size});}catch(PerfilImportacionException){rejected=true;}Check(rejected,"DOC131 invalid page accepted");}
            bool bad=false;try{PerfilImportacionJson.Leer<ConsultarDiagnosticosImportacionSolicitud>("{\"nivelRef\":\"3\",\"usuarioRef\":\"9\"}");}catch{bad=true;}Check(bad,"DOC131 actor field accepted");
            var envelope=Newtonsoft.Json.JsonConvert.DeserializeObject<RespuestaPerfilImportacion>("{\"ok\":true,\"codigo\":\"OK\",\"incidencias\":[],\"datos\":{\"loteId\":\"20\"}}");Check(envelope.ok&&envelope.diagnostico==null,"DOC131 old envelope rejected");
        });
        run("schema_contract_rejects_incompatible_metadata",()=>{
            var tables=DiagnosticSchema();Check((bool)RepositoryHelper("ValidarEsquemaDiagnostico",tables.Item1,tables.Item2),"DOC131 manual schema rejected");
            foreach(var variant in new[]{"engine","charset","signed","nullable","auto","fk","index","prefix"}){
                var columns=tables.Item1.Copy();var indexes=tables.Item2.Copy();
                if(variant=="engine")columns.Rows[0]["ENGINE"]="MyISAM";if(variant=="charset")columns.Rows[1]["COLLATION_NAME"]="utf8_general_ci";if(variant=="signed")columns.Rows[0]["COLUMN_TYPE"]="int(10)";if(variant=="nullable")columns.Rows[0]["IS_NULLABLE"]="YES";if(variant=="auto")columns.Rows[0]["EXTRA"]="";if(variant=="fk")columns.Rows[0]["FK_COUNT"]="1";if(variant=="index")indexes.Rows.RemoveAt(0);if(variant=="prefix")indexes.Rows[0]["SUB_PART"]="4";
                Check(!(bool)RepositoryHelper("ValidarEsquemaDiagnostico",columns,indexes),"DOC131 incompatible schema accepted "+variant);
            }
        });
        run("existing_trace_points_feed_request_buffer",()=>{
            var previous=HttpContext.Current;try{HttpContext.Current=new HttpContext(new HttpRequest("","http://localhost/synthetic",""),new HttpResponse(new StringWriter()));var r=new QueryRepository();var capture=DiagnosticCapture(r);DiagnosticoOperacionImportacion.InstalarCaptura(HttpContext.Current,capture);DiagnosticoOperacionImportacion.Registrar(DiagnosticFailure(),"ALMACENAMIENTO",new string('a',32),"ESCRITOR_DOCUMENTO");capture.Finalizar(new RespuestaPerfilImportacion{codigo="CAPACIDAD_NO_DISPONIBLE"});Check(r.Diagnostics.Single().puntos.Contains("ESCRITOR_DOCUMENTO"),"DOC131 absorbed failure missing");}finally{HttpContext.Current=previous;}
        });
        Console.WriteLine("DOC131 diagnostics: "+cases+" passed; memory ports, no SQL/HTTP execution");
    }
    static Tuple<DataTable,DataTable> DiagnosticSchema(){
        var columns=new DataTable();foreach(var name in new[]{"COLUMN_NAME","COLUMN_TYPE","IS_NULLABLE","COLLATION_NAME","EXTRA","ENGINE","TABLE_COLLATION","FK_COUNT"})columns.Columns.Add(name,typeof(object));
        var indexes=new DataTable();foreach(var name in new[]{"INDEX_NAME","NON_UNIQUE","SEQ_IN_INDEX","COLUMN_NAME","SUB_PART"})indexes.Columns.Add(name,typeof(object));
        foreach(var line in File.ReadAllLines("doc131-schema.sql")){
            var col=Regex.Match(line,@"^  (\w+) (INT UNSIGNED|CHAR\(32\)|VARCHAR\(\d+\)|BINARY\(32\)|DATETIME|TEXT)",RegexOptions.IgnoreCase);
            if(col.Success){var type=col.Groups[2].Value.ToLowerInvariant();columns.Rows.Add(col.Groups[1].Value,type,line.Contains("NOT NULL")?"NO":"YES",type.StartsWith("varchar")||type.StartsWith("char(")||type=="text"?"ascii_bin":(object)DBNull.Value,line.Contains("AUTO_INCREMENT")?"auto_increment":"","InnoDB","ascii_bin","0");}
            var index=Regex.Match(line,@"^  (PRIMARY KEY|UNIQUE KEY (\w+)|KEY (\w+)) \(([^)]+)\)");
            if(index.Success){var n=index.Groups[1].Value=="PRIMARY KEY"?"PRIMARY":index.Groups[2].Success?index.Groups[2].Value:index.Groups[3].Value;var fields=index.Groups[4].Value.Split(',');for(var i=0;i<fields.Length;i++)indexes.Rows.Add(n,index.Groups[3].Success?"1":"0",i+1,fields[i],DBNull.Value);}
        }
        return Tuple.Create(columns,indexes);
    }
}
