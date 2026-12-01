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
    static void DiagnosticCases(){
        int cases=0;Action<string,Action> run=(name,action)=>{action();cases++;Console.WriteLine("DOC131 native PASS "+name);};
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
