using System;
using System.Collections;
using System.Collections.Generic;
using System.Data;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    static void ContinuitySet(object target,string name,object value){target.GetType().GetProperty(name,BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance).SetValue(target,value,null);}
    sealed class ContinuityControlFixture:IDisposable {
        public readonly RecoveryV2Fixture Source=new RecoveryV2Fixture(true);
        public readonly ServicioContinuidadSeguraImportacion Service;
        readonly object gate=new object();readonly Dictionary<string,string> tokens=new Dictionary<string,string>();readonly Dictionary<string,string> histories=new Dictionary<string,string>();
        public bool Allowed=true,LostResponse,NoEligible;public int Reads,Guards,Writes,Events,FailAt;public Action BeforeSave;public DateTime Now=new DateTime(2026,12,9,21,0,0,DateTimeKind.Utc);
        public string Audit;
        public LoteImportacionCarpetas Lot {get{return Source.Sql.State.Lot;}}
        public ContinuityControlFixture(){
            var result=Source.Sql.Result();result.Estado="INCIERTO";Source.Sql.Step("RESULTADO",Source.Sql.Current(),result);
            Lot.DetencionSolicitada=true;Source.Sql.State.Root.Estado="INCIERTO";Source.Sql.State.Root.Revision++;
            var ctor=typeof(PerfilImportacionJson).Assembly.GetType("ServicioContinuidadSeguraImportacion").GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single();
            var parameters=ctor.GetParameters();
            Service=(ServicioContinuidadSeguraImportacion)ctor.Invoke(new object[]{
                (Func<ContextoImportacionCarpetas>)(()=>ReceiptClone(Lot.Contexto)),
                (Func<ContextoImportacionCarpetas,string,ContextoImportacionCarpetas>)((c,id)=>ReceiptClone(Lot.Contexto)),
                (Func<string,ContextoImportacionCarpetas>)(level=>ReceiptClone(Lot.Contexto)),
                (Action<ContextoImportacionCarpetas,ConfiguracionPerfilImportacion>)((c,cfg)=>Authorize()),
                V2Callback(parameters[4].ParameterType,a=>{Reads++;return View();}),
                (Func<ContextoImportacionCarpetas,string,string,string,ContinuidadSeguraOperacionResultado>)((c,id,key,hash)=>History(key,hash)),
                V2Callback(parameters[6].ParameterType,a=>{Guards++;var op=Get(a[0],"Operacion");return StagingV2(new AlmacenStagingImportacion(Source.Sql.Flow.Disk.Source.Stage.Receipt.Root,Source.Sql.Flow.Disk.Source.Stage.Receipt.Limits,(LoteImportacionCarpetas)Get(op,"Lote"),(ArchivoImportacionCarpetas)Get(op,"Archivo"),10,200),"AbrirExclusionRetorno",Lot.Contexto,a[1]);}),
                V2Callback(parameters[7].ParameterType,a=>Save(a)),
                (Func<string,string>)(text=>{var key=Guid.NewGuid().ToString("N");tokens.Add(key,text);return key;}),
                (Func<string,string>)(key=>tokens[key]),
                (Func<DateTime>)(()=>Now)
            });
        }
        void Authorize(){if(!Allowed)throw new PerfilImportacionException("ACCESO_DENEGADO","fixture");}
        public object View(){
            var view=Activator.CreateInstance(typeof(PerfilImportacionJson).Assembly.GetType("VistaContinuidadSeguraImportacion"),true);
            var exclusion=ContinuityView(Source);var lot=(LoteImportacionCarpetas)Get(Get(exclusion,"Operacion"),"Lote");ContinuitySet(view,"Lote",lot);ContinuitySet(view,"Pagina",1);ContinuitySet(view,"TamanoPagina",25);
            ((IList)Get(view,"Exclusiones")).Add(exclusion);
            ((List<RecursoContinuidadSeguraResultado>)Get(view,"Recursos")).Add(new RecursoContinuidadSeguraResultado{archivoId="31",raizId=Source.Sql.State.Root.RaizId,revisionArchivo=7,revisionRaiz=Source.Sql.State.Root.Revision,elegible=!NoEligible,motivo=NoEligible?"RECURSO_NO_ELEGIBLE":null});
            return view;
        }
        public ConsultarContinuidadSeguraSolicitud Query(){return new ConsultarContinuidadSeguraSolicitud{loteId=Lot.LoteId,revisionEsperada=Lot.Revision,pagina=1,tamanoPagina=25};}
        public ContinuarPendientesSegurosSolicitud Request(){var q=Query();var r=Service.Consultar(q);Check(r.puedeContinuar,"DOC133 fixture has no continuation capability");return new ContinuarPendientesSegurosSolicitud{loteId=q.loteId,revisionEsperada=q.revisionEsperada,pagina=1,tamanoPagina=25,observacion=r.observacion,claveOperacion=Guid.NewGuid().ToString("N")};}
        ContinuidadSeguraOperacionResultado History(string key,string hash){lock(gate){Authorize();string text;if(!histories.TryGetValue(key,out text))return null;var a=JObject.Parse(text);if(hash!=null&&(string)a["SolicitudHash"]!=hash)throw new PerfilImportacionException("OPERACION_REUTILIZADA","fixture");return new ContinuidadSeguraOperacionResultado{loteId=(string)a["LoteId"],claveOperacion=key,revisionLote=(uint)a["RevisionNueva"],estado=(string)a["Estado"],detencionSolicitada=false,repeticion=true};}}
        object Save(object[] args){lock(gate){
            if(BeforeSave!=null)BeforeSave();((Action)args[5])();var request=(ContinuarPendientesSegurosSolicitud)args[2];var replay=History(request.claveOperacion,(string)args[3]);if(replay!=null)return replay;
            var current=View();int updates=0;string audit=null;uint revision=Lot.Revision;
            var output=(ContinuidadSeguraOperacionResultado)RecoveryRepo("PersistirContinuidadSegura",args[1],current,request,args[3],args[4],Now,new Func<string,object[],int>((sql,pairs)=>{
                SharingV2(()=>{using(var other=new FileStream(Source.Sql.Flow.Disk.Path,FileMode.Open,FileAccess.Read,FileShare.Read)){};});
                updates++;var p=new Dictionary<string,object>();for(int n=0;n<pairs.Length;n+=2)p.Add((string)pairs[n],pairs[n+1]);
                if(sql.StartsWith("UPDATE ra_integracion_lote")){Check(!sql.Contains("SET estado")&&Convert.ToUInt32(p["@revision"])==revision&&Lot.DetencionSolicitada,"DOC133 continuation changes state or loses pause CAS");}
                else{Check(sql.StartsWith("INSERT INTO ra_integracion_evento"),"DOC133 continuation touched another table");audit=Convert.ToString(p["@detalle"]);}
                if(updates==FailAt)throw new InvalidOperationException("SYNTHETIC_CONTINUITY_ROLLBACK");return 1;
            }));
            Check(updates==2&&audit!=null,"DOC133 continuation persistence shape changed");Lot.DetencionSolicitada=false;Lot.Revision++;Writes+=updates;Events++;Audit=audit;histories.Add(request.claveOperacion,audit);
            if(LostResponse)throw new InvalidOperationException("SYNTHETIC_CONTINUITY_LOST_ACK");return output;
        }}
        public void Dispose(){Source.Dispose();}
    }
    public static void RunContinuidadControl(){
        int count=0;Action<string,Action> run=(name,act)=>{act();count++;Console.WriteLine("DOC133 continuity control: "+name+": passed");};
        run("read_only_capability_then_pause_only_commit_preserves_uncertain_claim_and_root",()=>{using(var f=new ContinuityControlFixture()){
            var root=PerfilImportacionJson.Escribir(f.Source.Sql.State.Root);var file=PerfilImportacionJson.Escribir(f.Source.Sql.State.File);var attempt=PerfilImportacionJson.Escribir(f.Source.Sql.State.Attempt);
            var request=f.Request();Check(f.Guards==0&&f.Writes==0&&f.Lot.DetencionSolicitada,"DOC133 query acquires lease or mutates");var revision=f.Lot.Revision;
            var r=f.Service.Continuar(request);Check(!r.detencionSolicitada&&!r.repeticion&&r.revisionLote==revision+1&&f.Lot.Estado=="PENDIENTE_VERIFICACION"&&f.Events==1&&f.Guards==1,"DOC133 pause-only result inconsistent");
            Check(root==PerfilImportacionJson.Escribir(f.Source.Sql.State.Root)&&file==PerfilImportacionJson.Escribir(f.Source.Sql.State.File)&&attempt==PerfilImportacionJson.Escribir(f.Source.Sql.State.Attempt)&&f.Source.Sql.Flow.Writers==0,"DOC133 continuation rewrites uncertainty, claim or document");
            Check(!f.Audit.Contains("PRIVATE_")&&!f.Audit.Contains("NombreOriginal"),"DOC133 audit contains private filename");
        }});
        run("same_key_replays_after_new_pause_without_releasing_it",()=>{using(var f=new ContinuityControlFixture()){
            var request=f.Request();f.Service.Continuar(request);f.Lot.DetencionSolicitada=true;f.Lot.Revision++;var before=f.Lot.Revision;
            var replay=f.Service.Continuar(request);Check(replay.repeticion&&f.Events==1&&f.Guards==1&&f.Lot.DetencionSolicitada&&f.Lot.Revision==before,"DOC133 replay clears later pause");
            request.observacion="changed";Rejected("OPERACION_REUTILIZADA",()=>f.Service.Continuar(request));
        }});
        run("lost_ack_is_read_durably_without_new_guard_or_control",()=>{using(var f=new ContinuityControlFixture()){
            var request=f.Request();f.LostResponse=true;bool lost=false;try{f.Service.Continuar(request);}catch(InvalidOperationException){lost=true;}
            var r=f.Service.ConsultarResultado(new ConsultarResultadoContinuidadSolicitud{loteId=request.loteId,claveOperacion=request.claveOperacion});Check(lost&&r.repeticion&&f.Events==1&&f.Guards==1,"DOC133 lost reply resubmitted control");
        }});
        run("every_write_failure_rolls_back_control_and_releases_original",()=>{foreach(var failure in new[]{1,2})using(var f=new ContinuityControlFixture()){
            var request=f.Request();var before=f.Source.Sql.State.Snapshot();f.FailAt=failure;bool failed=false;try{f.Service.Continuar(request);}catch(InvalidOperationException){failed=true;}
            Check(failed&&f.Events==0&&f.Writes==0&&f.Source.Sql.State.Snapshot()==before,"DOC133 partial continuation commit");using(var released=new FileStream(f.Source.Sql.Flow.Disk.Path,FileMode.Open,FileAccess.ReadWrite,FileShare.None)){}
        }});
        run("permission_revocation_or_changed_revision_never_commits",()=>{foreach(var revoke in new[]{true,false})using(var f=new ContinuityControlFixture()){
            var request=f.Request();f.BeforeSave=()=>{if(revoke)f.Allowed=false;else f.Lot.Revision++;};ContinuityRefused(()=>f.Service.Continuar(request));Check(f.Events==0&&f.Writes==0,"DOC133 stale or revoked control persisted");
        }});
        run("expired_cross_page_or_modified_observation_never_opens_original",()=>{foreach(var mutate in new Action<ContinuityControlFixture,ContinuarPendientesSegurosSolicitud>[] {(f,r)=>f.Now=f.Now.AddMinutes(6),(f,r)=>r.pagina=2,(f,r)=>r.observacion="forged"})using(var f=new ContinuityControlFixture()){
            var request=f.Request();mutate(f,request);ContinuityRefused(()=>f.Service.Continuar(request));Check(f.Guards==0&&f.Events==0,"DOC133 forged observation reached original");
        }});
        run("live_writer_handle_blocks_without_touching_pause",()=>{using(var f=new ContinuityControlFixture()){
            var request=f.Request();using(var held=new FileStream(f.Source.Sql.Flow.Disk.Path,FileMode.Open,FileAccess.Read,FileShare.Read)){ContinuityRefused(()=>f.Service.Continuar(request));}
            Check(f.Lot.DetencionSolicitada&&f.Events==0,"DOC133 live original allows continuation");
        }});
        run("two_tabs_have_one_cas_winner",()=>{using(var f=new ContinuityControlFixture()){
            var first=f.Request();var second=f.Request();var tasks=new[]{first,second}.Select(r=>Task.Run(()=>{try{f.Service.Continuar(r);return true;}catch(PerfilImportacionException){return false;}})).ToArray();Task.WaitAll(tasks);
            Check(tasks.Count(t=>t.Result)==1&&f.Events==1,"DOC133 two tabs committed more than once");
        }});
        run("no_eligible_file_and_legacy_stop_do_not_offer_new_resume",()=>{using(var f=new ContinuityControlFixture()){
            f.NoEligible=true;Check(!f.Service.Consultar(f.Query()).puedeContinuar,"DOC133 empty capability offers continuation");f.NoEligible=false;f.Lot.Estado="DETENIDO";Check(!f.Service.Consultar(f.Query()).puedeContinuar,"DOC133 changes legacy stopped semantics");
        }});
        run("v2_steps_preserve_independent_uncertainty_until_common_consolidation",()=>{
            foreach(var original in new[]{"PENDIENTE_VERIFICACION","PARCIAL"})using(var f=new SqlV2Fixture(source=>{source.Lot.Estado=original;source.Lot.ControlArchivos=new CabeceraControlArchivosImportacion();})){
                f.State.Lot.ControlArchivos=new CabeceraControlArchivosImportacion();
                f.Begin();Check(f.State.Lot.Estado==original,"DOC133 start clears uncertainty");f.Gate();Check(f.State.Lot.Estado==original,"DOC133 gate clears uncertainty");var observed=f.Observe();Check(f.State.Lot.Estado==original,"DOC133 return clears uncertainty");
                f.Step("RESULTADO",observed,f.Result());Check(f.State.Lot.Estado==original&&f.State.File.EstadoEfecto=="COMPLETADO"&&f.Consolidations==1,"DOC133 confirmed sibling erases aggregate before consolidation");
            }
            using(var f=new SqlV2Fixture()){f.State.Lot.Estado="PENDIENTE_VERIFICACION";ContinuityRefused(()=>f.Begin());}
        });
        run("new_control_suffix_is_canonical_and_unknown_or_modified_version_stays_blocked",()=>{using(var f=new ContinuityControlFixture()){
            f.Service.Continuar(f.Request());var suffix=CausalSuffix(f.Lot,"CONTINUAR_SEGURO_V1","PAUSA_LEVANTADA_SEGURA",f.Audit);
            Check((bool)RepositoryHelper("SufijoCausalAdmitido",suffix,f.Lot,"2"),"DOC133 causal reader rejects legitimate control");
            suffix.Rows[0]["detalle_doc"]=f.Audit.Replace("\"Version\":1","\"Version\":2");Check(!(bool)RepositoryHelper("SufijoCausalAdmitido",suffix,f.Lot,"2"),"DOC133 causal reader accepts unknown control codec");
        }});
        run("asmx_reads_skip_diagnostic_writes_and_reject_csrf_or_client_evidence",()=>{using(var f=new ContinuityControlFixture()){
            var resource=new ResourceFixture();var prior=System.Web.HttpContext.Current;int captures=0;
            var ctor=typeof(WebServiceImportacionCarpetas).GetConstructors(BindingFlags.NonPublic|BindingFlags.Instance).Single(c=>c.GetParameters().Length==7);
            Func<System.Web.HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> capture=(h,o,s)=>{captures++;throw new Exception("Read must not persist diagnostics");};
            var endpoint=(WebServiceImportacionCarpetas)ctor.Invoke(new object[]{resource.Adapter,(Func<LimitesImportacionCarpetas>)(()=>RequestLimits()),null,null,null,null,capture});
            typeof(WebServiceImportacionCarpetas).GetProperty("ContinuidadSeguraOperativa",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(endpoint,new Func<System.Web.HttpContext,string,ServicioContinuidadSeguraImportacion>((h,a)=>f.Service),null);
            string operation="QUERY";
            Func<string,bool,RespuestaPerfilImportacion> call=(body,csrf)=>{var worker=new ImportRequest{Body=System.Text.Encoding.UTF8.GetBytes(body)};var http=SessionFixture(worker:worker);worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());if(!csrf)worker.Token=null;System.Web.HttpContext.Current=http;return operation=="CONTROL"?endpoint.ContinuarPendientesSeguros(new ContinuarPendientesSegurosSolicitud()):operation=="HISTORY"?endpoint.ConsultarResultadoContinuidad(new ConsultarResultadoContinuidadSolicitud()):endpoint.ConsultarContinuidadSegura(new ConsultarContinuidadSeguraSolicitud());};
            try{
                var body="{\"solicitud\":"+PerfilImportacionJson.Escribir(f.Query())+"}";Check(call(body,true).ok&&captures==0&&f.Writes==0&&f.Guards==0,"DOC133 continuity read captured diagnostics or mutated");var reads=f.Reads;
                Check(!call(body,false).ok&&f.Reads==reads,"DOC133 continuity invalid CSRF reached data");Check(!call(body.Replace("\"loteId\":","\"evidencia\":{},\"loteId\":"),true).ok&&f.Reads==reads,"DOC133 continuity accepts client proof");
                f.Allowed=false;Check(!call(body,true).ok&&captures==0&&f.Writes==0,"DOC133 continuity revoked read succeeded");
                f.Allowed=true;var command=f.Request();operation="CONTROL";Check(call("{\"solicitud\":"+PerfilImportacionJson.Escribir(command)+"}",true).ok&&captures==0&&f.Events==1,"DOC133 ASMX control altered diagnostics or rejected closed inherited DTO");
                operation="HISTORY";Check(call("{\"solicitud\":"+PerfilImportacionJson.Escribir(new ConsultarResultadoContinuidadSolicitud{loteId=command.loteId,claveOperacion=command.claveOperacion})+"}",true).ok&&captures==0&&f.Events==1,"DOC133 ASMX durable lookup repeats effect or captures diagnostics");
            }finally{System.Web.HttpContext.Current=prior;}
        }});
        run("independent_editor_preserves_original_and_only_projects_eligible_pending_resource",()=>{using(var f=new DocumentPhaseFixture()){
            var v=NombreView(f);v.Lote.Estado="PENDIENTE_VERIFICACION";v.Lote.ControlArchivos=new CabeceraControlArchivosImportacion();v.Raiz.Estado="INCIERTO";v.HayEscritoresOIncertidumbre=true;v.Archivo.ProcedenciaVerificada=true;v.CapacidadIndependiente=true;v.SeguridadIndependienteHash=new string('a',64);
            var original=PerfilImportacionJson.Escribir(v.Archivo);var request=NombreRequest(v);var result=NombreDecision(v,v,request);
            Check(result.Nombre.Nombre==request.nombrePropuesto&&PerfilImportacionJson.Escribir(v.Archivo)==original&&v.Lote.Estado=="PENDIENTE_VERIFICACION"&&v.Raiz.Estado=="INCIERTO"&&f.Source.Writers==0,"DOC133 editor rewrites original or uncertainty");
            foreach(var mutate in new Action[]{()=>v.CapacidadIndependiente=false,()=>v.Archivo.ProcedenciaVerificada=false,()=>v.SeguridadIndependienteHash="forged",()=>v.Archivo.EstadoEfecto="INCIERTO",()=>v.Archivo.IntentoActivoId="999",()=>v.HistorialSinInicio=false}){
                mutate();Check(CorreccionNombreImportacion.MotivoBloqueo(v)!=null,"DOC133 editor grants uncertain or unproven resource");v.CapacidadIndependiente=true;v.Archivo.ProcedenciaVerificada=true;v.SeguridadIndependienteHash=new string('a',64);v.Archivo.EstadoEfecto="NO_INICIADO";v.Archivo.IntentoActivoId=null;v.HistorialSinInicio=true;
            }
        }});
        run("prepared_sibling_can_close_without_clearing_independent_unknown_state",()=>{
            foreach(var state in new[]{"PARCIAL","PENDIENTE_VERIFICACION"})using(var f=new RecoveryV2Fixture()){
                f.EnablePrepared();f.Sql.State.Lot.ControlArchivos=new CabeceraControlArchivosImportacion();f.Sql.State.Lot.Estado=state;f.Sql.State.Lot.DetencionSolicitada=true;f.Sql.State.Root.Estado="INCIERTO";f.Sql.State.File.ProcedenciaVerificada=true;
                var result=f.Run();Check(result.Resuelta&&result.Resultado.Codigo=="EJECUCION_CERRADA_SIN_INVOCACION"&&f.Sql.State.Lot.Estado==state&&f.Sql.State.Lot.DetencionSolicitada&&f.Sql.State.Root.Estado=="INCIERTO"&&f.Sql.Flow.Writers==0,"DOC133 prepared closure loses independent unknown state");
                Check((bool)RecoveryRepo("ClasificarCierreSinInvocacion",f.View()),"DOC133 newly closed independent sibling is not recognized by editor");
            }
        });
        run("resource_capability_never_grants_siblings_with_effect_claim_or_unproven_origin",()=>{using(var f=new DocumentPhaseFixture()){
            var v=NombreView(f);v.Lote.Estado="PENDIENTE_VERIFICACION";v.Lote.ControlArchivos=new CabeceraControlArchivosImportacion();v.Raiz.Estado="INCIERTO";v.Archivo.EstadoEfecto="NO_INICIADO";v.Archivo.IntentoActivoId=null;v.Archivo.Resultado=null;v.Archivo.ProcedenciaVerificada=true;
            Func<object> reason=()=>RecoveryRepo("MotivoRecursoContinuidad",v.Lote,v.Raiz,v.Archivo);Check(reason()==null,"DOC133 eligible resource rejected");
            foreach(var change in new Action[]{()=>v.Archivo.EstadoEfecto="COMPLETADO",()=>v.Archivo.EstadoEfecto="INCIERTO",()=>v.Archivo.IntentoActivoId="999",()=>v.Archivo.ProcedenciaVerificada=false,()=>v.Raiz.IntentoActivoId="999",()=>v.Archivo.EstadoRecepcion="PENDIENTE"}){
                change();Check(reason()!=null,"DOC133 sibling inherits another file's capability");v.Archivo.EstadoEfecto="NO_INICIADO";v.Archivo.IntentoActivoId=null;v.Archivo.ProcedenciaVerificada=true;v.Raiz.IntentoActivoId=null;v.Archivo.EstadoRecepcion="RECIBIDO";
            }
        }});
        run("reserved_sibling_closes_before_start_and_preserves_unknown_state_and_pause",()=>{using(var f=new DocumentPhaseFixture()){
            f.AfterReserve=()=>f.Allowed=false;f.Run();f.Allowed=true;
            f.Plan.Resultado.Elementos.Clear();f.Plan.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="RAIZ",RaizIdCliente=f.Source.Root.ClienteRaizId,Valores=ReceiptClone(f.Source.Root.ValoresPlan)});f.Plan.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="ARCHIVO",RaizIdCliente=f.Source.Root.ClienteRaizId,ArchivoIdCliente=f.Source.FileRecord.ClienteArchivoId,Valores=ReceiptClone(f.Source.FileRecord.ValoresPlan)});
            var v=new VistaReconciliacionImportacion{Lote=f.Source.Lot,Plan=f.Plan,Raiz=f.Source.Root,Archivo=f.Source.FileRecord,Intento=f.Source.Attempt};v.Lote.ControlArchivos=new CabeceraControlArchivosImportacion();v.Lote.Estado="PENDIENTE_VERIFICACION";v.Lote.DetencionSolicitada=true;v.Raiz.Estado="INCIERTO";v.Archivo.ProcedenciaVerificada=true;int writes=0;
            var result=(ResultadoEfectoImportacion)RepositoryHelper("PersistirCierreReservaSinInicio",PlanSegmentadoImportacionJson.ClonarReconciliacion(v),v,1,0,0,DateTime.UtcNow,new Func<string,object[],int>((sql,p)=>{writes++;Check(!sql.Contains("SET estado=@estado")&&!sql.Contains("SET detencion_solicitada"),"DOC133 reserved closure clears aggregate or pause");return 1;}),new Action<ResultadoEfectoImportacion>(r=>writes++));
            Check(writes==4&&result.Codigo=="RESERVA_CERRADA_SIN_INICIO"&&v.Lote.Estado=="PENDIENTE_VERIFICACION"&&v.Lote.DetencionSolicitada&&f.Source.Writers==0,"DOC133 reserved closure loses uncertainty or invokes writer");
        }});
        Console.WriteLine("DOC-133 continuity control cases: "+count+" passed; native service/core, real NTFS guards, transaction/loader doubles; no real SQL or writer");
    }
}
