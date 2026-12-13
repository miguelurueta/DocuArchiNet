using System;
using System.Collections;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Reflection;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    static object CausalCall(string method,params object[] args){try{return typeof(CoordinadorImportacionCarpetas).GetMethod(method,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,args);}catch(TargetInvocationException e){throw e.InnerException;}}
    static PropertyInfo CausalProperty(string name){return typeof(VistaConsolidacionImportacion).GetProperty(name,BindingFlags.Instance|BindingFlags.NonPublic);}
    static void CausalAttach(VistaConsolidacionImportacion view,params object[] certificates){var map=(IDictionary)CausalProperty("Antecedentes").GetValue(view,null);foreach(var a in certificates){var j=JObject.Parse(PerfilImportacionJson.Escribir(a));map.Add((string)j["RecursoTipo"]+":"+(string)j["RecursoId"],a);}}
    static object CausalDecode(string text){try{return typeof(PerfilImportacionJson).Assembly.GetType("CausasConsolidacionImportacion").GetMethod("Leer",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{text});}catch(TargetInvocationException e){throw e.InnerException;}}
    sealed class CausalFixture:IDisposable {
        public readonly ConsolidationFixture Source=new ConsolidationFixture();public readonly VistaConsolidacionImportacion View;public readonly object RootCertificate,LotCertificate;
        public CausalFixture(bool pendingFile=false,bool pendingRoot=false){
            if(pendingFile)Source.AddFile();if(pendingRoot)Source.AddRoot();Source.Finish();var s=Source.Phase.Source;
            var positive=ReceiptClone(s.Attempt.Resultado);s.Attempt.Estado="INCIERTO";s.Attempt.FinUtc=null;s.Attempt.Resultado.Estado="INCIERTO";s.Attempt.Resultado.Codigo="RESULTADO_INCIERTO";
            s.FileRecord.EstadoEfecto="INCIERTO";s.FileRecord.IntentoActivoId=s.Attempt.IntentoId;s.FileRecord.Resultado=ReceiptClone(s.Attempt.Resultado);s.Lot.Estado="EN_CURSO";
            Source.Phase.Plan.Huella=Hex(PerfilImportacionJson.HuellaPlan(Source.Phase.Plan));View=Source.View();RootCertificate=CausalCall("CrearAntecedenteConsolidacion",View,"RAIZ",s.Root.RaizId,s.Root.Revision+1);LotCertificate=CausalCall("CrearAntecedenteConsolidacion",View,"LOTE",s.Lot.LoteId,s.Lot.Revision+1);
            Check(RootCertificate!=null&&LotCertificate!=null,"Known source was not attributed");
            s.Root.Estado="INCIERTO";s.Root.Revision++;s.Lot.Estado="PENDIENTE_VERIFICACION";s.Lot.Revision++;
            s.Attempt.Estado="CONFIRMADO";s.Attempt.FinUtc="2026-10-30T12:00:00Z";s.Attempt.Resultado=positive;s.FileRecord.EstadoEfecto="COMPLETADO";s.FileRecord.IntentoActivoId=null;s.FileRecord.Resultado=ReceiptClone(positive);
        }
        public ConsolidacionImportacion Evaluate(){return Consolidation(View);}
        public void Attach(){CausalAttach(View,RootCertificate,LotCertificate);}
        public void Dispose(){Source.Dispose();}
    }
    static DataTable CausalEvents(){var t=new DataTable();foreach(var name in new[]{"evento_id","lote_id","intento_id","recurso_tipo","recurso_id","accion","codigo","actor_ref","detalle_doc"})t.Columns.Add(name,typeof(string));return t;}
    static DataTable CausalEvent(VistaConsolidacionImportacion v,object certificate,string eventId){var j=JObject.Parse(PerfilImportacionJson.Escribir(certificate));var t=CausalEvents();t.Rows.Add(eventId,v.Lote.LoteId,DBNull.Value,(string)j["RecursoTipo"],(string)j["RecursoId"],"CONSOLIDAR_CAUSAS_V1",(string)j["RecursoTipo"]=="RAIZ"?"RAIZ_INCIERTO":"LOTE_PENDIENTE_VERIFICACION",v.Lote.Contexto.UsuarioRef,PerfilImportacionJson.Escribir(certificate));return t;}
    static DataTable CausalSuffix(LoteImportacionCarpetas lot,string action="SOLICITAR_DETENCION",string code="DETENCION_SOLICITADA",string detail=null){
        if(detail==null)detail=PerfilImportacionJson.Escribir(new ResultadoEfectoImportacion{Estado="SOLICITADA",Codigo=code,Mensaje="Synthetic pause"});
        var t=CausalEvents();t.Rows.Add("3",lot.LoteId,DBNull.Value,"LOTE",lot.LoteId,action,code,lot.Contexto.UsuarioRef,detail);return t;
    }
    static void CausalHydrate(CausalFixture f,Func<string,object[],DataTable> query){
        var method=typeof(MySqlImportacionCarpetasRepository).GetMethod("CompletarCausasConsolidacion",BindingFlags.Static|BindingFlags.NonPublic);
        var closed=V2Callback(method.GetParameters()[2].ParameterType,args=>{throw new Exception("Unexpected history read");});
        RepositoryHelper("CompletarCausasConsolidacion",f.View,query,closed);
    }
    public static void RunReconciliationBinary(string dll,bool strict){
        var assembly=Assembly.LoadFrom(System.IO.Path.GetFullPath(dll));const string prefix="GestionDocumental_Docuarchi.net.";var repo=assembly.GetType(prefix+"MySqlImportacionCarpetasRepository",true);var viewType=assembly.GetType(prefix+"VistaReconciliacionImportacion",true);var resultType=assembly.GetType(prefix+"ResultadoEfectoImportacion",true);
        using(var f=new ReconciliationFixture(false)){
            var before=ReceiptClone(f.View());var confirmed=f.Verifier().Verificar(before);
            Func<object,Type,object> convert=(value,type)=>Newtonsoft.Json.JsonConvert.DeserializeObject(PerfilImportacionJson.Escribir(value),type);
            var method=repo.GetMethod("PersistirReconciliacion",BindingFlags.NonPublic|BindingFlags.Static);Check(method!=null,"Compiled reconciliation helper missing");var commands=new List<string>();int events=0;
            Action<object> observed=value=>events++;var observer=Delegate.CreateDelegate(method.GetParameters()[5].ParameterType,observed.Target,observed.Method);
            try{method.Invoke(null,new object[]{convert(before,viewType),convert(before,viewType),convert(confirmed,resultType),DateTime.UtcNow,new Func<string,object[],int>((sql,args)=>{commands.Add(sql);return 1;}),observer});}
            catch(TargetInvocationException e){throw e.InnerException;}
            var root=commands.Any(sql=>sql.StartsWith("UPDATE ra_integracion_raiz "));var lot=commands.Single(sql=>sql.StartsWith("UPDATE ra_integracion_lote "));
            Check(events==1&&commands.Count==(strict?3:4)&&root==!strict,"Compiled reconciliation has unexpected writes");
            Check(strict?!lot.Contains("SET estado=")&&lot.Contains("estado=@anterior"):lot.Contains("SET estado="),"Compiled reconciliation changed aggregate marker policy");
            Check(f.Source.Phase.Source.Writers==1,"Compiled probe invoked a writer");
        }
        Console.WriteLine("DOC133 compiled reconciliation "+(strict?"strict":"legacy")+": passed; SQL delegates only; no database or runtime mutation");
    }
    public static void RunCausasConsolidacion(){
        int count=0;Action<string,Action> run=(name,body)=>{body();count++;Console.WriteLine("DOC133 causal: "+name+": passed");};
        run("document reconciliation must not erase aggregate markers before consolidation",()=>{using(var f=new ReconciliationFixture()){
            var expected=ReceiptClone(f.View());var result=f.Verifier().Verificar(expected);var commands=new List<string>();
            RepositoryHelper("PersistirReconciliacion",expected,f.View(),result,DateTime.UtcNow,new Func<string,object[],int>((sql,args)=>{commands.Add(sql);return 1;}),new Action<ResultadoEfectoImportacion>(r=>{}));
            Check(!commands.Any(sql=>sql.StartsWith("UPDATE ra_integracion_raiz ")),"Document reconciliation clears the unknown root before the causal evaluator");
            Check(commands.Count==3&&commands.Count(sql=>sql.StartsWith("UPDATE ra_integracion_lote SET revision=revision+1,")&&sql.Contains("estado=@anterior")&&!sql.Contains("SET estado="))==1,"Document reconciliation clears or fails to fence the lot marker");
        }});
        run("document confirmation preserves unknown root and lot with either pause value",()=>{foreach(var paused in new[]{false,true})using(var f=new ReconciliationFixture(false)){
            var state=f.Source.Phase.Source;state.Lot.DetencionSolicitada=paused;var rootRevision=state.Root.Revision;var writers=state.Writers;var r=f.Run();
            Check(r.Resuelta&&state.FileRecord.EstadoEfecto=="COMPLETADO"&&state.Attempt.Estado=="CONFIRMADO"&&state.FileRecord.IntentoActivoId==null,"Known document did not confirm");
            Check(state.Root.Estado=="INCIERTO"&&state.Root.Revision==rootRevision&&state.Lot.Estado=="PENDIENTE_VERIFICACION"&&state.Lot.DetencionSolicitada==paused&&state.Writers==writers,"Unknown markers cleared or pause/writer changed");
        }});
        run("document confirmation with an explained root cannot certify an unknown lot",()=>{using(var f=new ReconciliationFixture()){
            f.Source.CausalCertificates=new[]{f.RootCertificate};Check(f.Run().Resuelta,"Document confirmation failed");var s=f.Source.Phase.Source;
            Check(s.Root.Estado=="COMPLETADA"&&s.Lot.Estado=="PENDIENTE_VERIFICACION","Unknown lot marker cleared by root confirmation");
        }});
        run("document confirmation with an explained lot cannot certify an unknown root",()=>{using(var f=new ReconciliationFixture()){
            f.Source.CausalCertificates=new[]{f.LotCertificate};Check(f.Run().Resuelta,"Document confirmation failed");var s=f.Source.Phase.Source;
            Check(s.Root.Estado=="INCIERTO"&&s.Lot.Estado=="PENDIENTE_VERIFICACION","Unknown root marker cleared by lot confirmation");
        }});
        run("document confirmation with valid causes keeps a remaining file paused and unprocessed",()=>{using(var f=new ReconciliationFixture()){
            f.Source.AddFile();var s=f.Source.Phase.Source;s.Lot.DetencionSolicitada=true;var writers=s.Writers;
            Check(f.Run().Resuelta&&s.Root.Estado=="EXPEDIENTE_CONFIRMADO"&&s.Lot.Estado=="DETENIDO"&&s.Lot.DetencionSolicitada&&f.Source.Phase.Files["31"].EstadoEfecto=="NO_INICIADO"&&s.Writers==writers,"Explained reconciliation resumed or processed the sibling");
        }});
        run("document reconciliation replay preserves the unknown markers without additional writes",()=>{using(var f=new ReconciliationFixture(false)){
            var revision=f.Source.Phase.Source.Lot.Revision;Check(f.Run().Resuelta,"Initial confirmation failed");var before=PerfilImportacionJson.Escribir(f.Source.View());var writes=f.Writes;var verifies=f.Verifies;
            Check(f.Coordinator.ReconciliarIntento("20","50",revision).Repeticion&&writes==f.Writes&&verifies==f.Verifies&&before==PerfilImportacionJson.Escribir(f.Source.View()),"Replay changed an unresolved aggregate or repeated verification");
        }});
        run("document reconciliation CAS failure cannot publish the target or erase markers",()=>{foreach(var failAt in new[]{1,2,3})using(var f=new ReconciliationFixture(false)){
            f.FailAt=failAt;var before=PerfilImportacionJson.Escribir(f.Source.View());Rejected("CONFLICTO_REVISION",()=>f.Run());Check(f.Events==0&&before==PerfilImportacionJson.Escribir(f.Source.View()),"Failed document CAS published changes");
        }});
        run("attributed positive resolution lifts both markers without executing a writer",()=>{using(var f=new CausalFixture()){
            var writers=f.Source.Phase.Source.Writers;f.Attach();var before=PerfilImportacionJson.Escribir(f.View);var r=f.Evaluate();Check(!r.HayIncertidumbre&&r.Estado=="COMPLETADO"&&r.Raices[0].Estado=="COMPLETADA","Known cause stayed sticky");Check(writers==f.Source.Phase.Source.Writers&&before==PerfilImportacionJson.Escribir(f.View),"Pure cause evaluation mutated state");
        }});
        run("pause stays stopped after known cause resolves with a remaining file",()=>{using(var f=new CausalFixture(true)){
            f.Source.Phase.Source.Lot.DetencionSolicitada=true;f.Attach();var r=f.Evaluate();Check(r.Estado=="DETENIDO"&&!r.HayIncertidumbre&&r.Raices[0].Estado=="EXPEDIENTE_CONFIRMADO"&&f.View.Lote.DetencionSolicitada&&f.Source.Phase.Files["31"].EstadoEfecto=="NO_INICIADO","Cause resolution resumed or processed a sibling");
        }});
        run("unexplained root or lot marker remains blocked",()=>{using(var f=new CausalFixture()){
            Check(f.Evaluate().HayIncertidumbre,"Unknown markers inferred healthy");CausalAttach(f.View,f.RootCertificate);Check(f.Evaluate().Estado=="PENDIENTE_VERIFICACION","Unknown lot was inferred healthy");
        }});
        run("a marker cannot be attributed retroactively from a quiet inventory",()=>{using(var f=new CausalFixture()){
            Check(CausalCall("CrearAntecedenteConsolidacion",f.View,"RAIZ",f.View.Raices[0].RaizId,f.View.Raices[0].Revision+1)==null&&CausalCall("CrearAntecedenteConsolidacion",f.View,"LOTE",f.View.Lote.LoteId,f.View.Lote.Revision+1)==null,"Retroactive causal record minted");
        }});
        run("closed technical attempts alone do not certify any previous marker",()=>{using(var f=new CausalFixture(true)){
            var i=ReceiptClone(f.View.Intentos.Last());i.IntentoId="998";i.Estado="RECHAZADO";i.Resultado=new ResultadoEfectoImportacion{Estado="RECHAZADO",Codigo="EJECUCION_CERRADA_SIN_INVOCACION"};f.View.Intentos.Add(i);Check(f.Evaluate().HayIncertidumbre,"Unrelated rejection certified unknown history");
        }});
        run("another active or orphan claim prevents clearing the affected root",()=>{foreach(var orphan in new[]{false,true})using(var f=new CausalFixture(true)){
            f.Attach();var active=ReceiptClone(f.View.Intentos.Last());active.IntentoId="997";active.Estado="EN_CURSO";active.FinUtc=null;active.ArchivoId="31";f.View.Intentos.Add(active);if(!orphan){f.Source.Phase.Files["31"].EstadoEfecto="EN_CURSO";f.Source.Phase.Files["31"].IntentoActivoId="997";}
            Check(f.Evaluate().HayIncertidumbre&&f.Evaluate().HayIntentosActivos,"Activity/orphan cleared a marker");
        }});
        run("creation must have one concordant positive proof",()=>{using(var f=new CausalFixture()){
            f.Attach();f.View.Intentos.RemoveAll(i=>i.Fase=="CREAR_EXPEDIENTE");Check(f.Evaluate().HayIncertidumbre,"Expedition ID replaced creation proof");
        }});
        run("a distinct root with an unknown cause keeps the lot blocked",()=>{using(var f=new CausalFixture()){
            f.Source.AddRoot();f.Source.Roots[1].Estado="INCIERTO";f.View.Archivos=f.Source.Phase.Files.Values.ToList();f.View.Intentos=f.Source.View().Intentos;f.Attach();var r=f.Evaluate();Check(r.Estado=="PENDIENTE_VERIFICACION"&&r.HayIncertidumbre&&r.Raices.Single(x=>x.RaizId=="41").Estado=="INCIERTO","Closing one cause erased another root's history");
        }});
        run("an active marker on a completed file is a contradiction",()=>{using(var f=new CausalFixture()){
            f.Attach();var extra=ReceiptClone(f.View.Intentos.Last());extra.IntentoId="996";extra.Estado="EN_CURSO";extra.FinUtc=null;f.View.Intentos.Add(extra);f.Source.Phase.Source.FileRecord.IntentoActivoId="996";Check(f.Evaluate().HayIncertidumbre,"Completed file with active marker was treated as healthy");
        }});
        run("identity claim snapshot context and resource revisions stay bound",()=>{
            foreach(var mutation in new Action<CausalFixture>[] {f=>f.View.Raices[0].Revision++,f=>f.View.Intentos.Last().TokenReclamacion=new string('c',32),f=>f.View.Intentos.Last().SolicitudHash=new string('c',64),f=>{f.View.Lote.Snapshot.Huella=new string('c',64);f.View.Plan.Snapshot.Huella=f.View.Lote.Snapshot.Huella;}})using(var f=new CausalFixture()){
                f.Attach();mutation(f);Check(f.Evaluate().HayIncertidumbre,"Altered causal binding accepted");
            }
        });
        run("canonical causal codec rejects extra fields versions duplicate causes and over-budget evidence",()=>{using(var f=new CausalFixture()){
            var j=JObject.Parse(PerfilImportacionJson.Escribir(f.RootCertificate));foreach(var mutate in new Action<JObject>[] {x=>x["Version"]=2,x=>x["forged"]=true,x=>((JArray)x["Causas"]).Add(x["Causas"][0].DeepClone()),x=>x["ContextoHash"]="wrong"}){var bad=(JObject)j.DeepClone();mutate(bad);bool rejected=false;try{CausalDecode(bad.ToString(Newtonsoft.Json.Formatting.None));}catch(PerfilImportacionException){rejected=true;}Check(rejected,"Noncanonical causal record admitted");}
            Rejected("EVIDENCIA_DOCUMENTAL_V2_INVALIDA",()=>CausalDecode(new string('x',131073)));
        }});
        run("known resolution suffix is bounded and a new unknown event invalidates provenance",()=>{using(var f=new CausalFixture()){
            Check((bool)RepositoryHelper("SufijoCausalAdmitido",CausalSuffix(f.View.Lote),f.View.Lote,"2"),"Known pause event rejected");
            foreach(var t in new[]{CausalSuffix(f.View.Lote,"UNKNOWN","UNKNOWN"),CausalSuffix(f.View.Lote,"CONSOLIDAR_ESTADO","LOTE_UNKNOWN"),CausalSuffix(f.View.Lote,"CONSOLIDAR_ESTADO","LOTE_PENDIENTE_VERIFICACION"),CausalSuffix(f.View.Lote,"CONSOLIDAR_CAUSAS_V1","LOTE_PENDIENTE_VERIFICACION")})Check(!(bool)RepositoryHelper("SufijoCausalAdmitido",t,f.View.Lote,"2"),"Unknown suffix admitted");
            var many=CausalEvents();for(int i=0;i<257;i++)many.Rows.Add((i+3).ToString(),f.View.Lote.LoteId,DBNull.Value,"LOTE",f.View.Lote.LoteId,"SOLICITAR_DETENCION","DETENCION_SOLICITADA",f.View.Lote.Contexto.UsuarioRef,"{}");Check(!(bool)RepositoryHelper("SufijoCausalAdmitido",many,f.View.Lote,"2"),"History budget silently enlarged");
        }});
        run("bounded SELECT hydration acknowledges matching positive causes",()=>{using(var f=new CausalFixture()){
            int reads=0;CausalHydrate(f,(sql,args)=>{reads++;Check(sql.StartsWith("SELECT ")&&sql.Contains("LIMIT ")&&!sql.Contains("UPDATE ra_"),"Causal read mutates or is unbounded");if(sql.Contains("evento_id>@evento"))return CausalEvents();var type=(string)args[3];return CausalEvent(f.View,type=="RAIZ"?f.RootCertificate:f.LotCertificate,type=="RAIZ"?"1":"2");});Check(reads==3&&!f.Evaluate().HayIncertidumbre,"Hydrated causes did not match");
        }});
        run("generic and malformed stored markers do not hydrate into authority",()=>{foreach(var malformed in new[]{false,true})using(var f=new CausalFixture()){
            CausalHydrate(f,(sql,args)=>{if(sql.Contains("evento_id>@evento"))return CausalEvents();var t=CausalEvent(f.View,(string)args[3]=="RAIZ"?f.RootCertificate:f.LotCertificate,"1");if(malformed)t.Rows[0]["detalle_doc"]="{}";else t.Rows[0]["accion"]="CONSOLIDAR_ESTADO";return t;});Check(f.Evaluate().HayIncertidumbre,"Stored generic/malformed event became proof");
        }});
        run("an unsupported later event keeps the lot uncertain even after a known root resolves",()=>{using(var f=new CausalFixture()){
            CausalHydrate(f,(sql,args)=>sql.Contains("evento_id>@evento")?CausalSuffix(f.View.Lote,"UNKNOWN","UNKNOWN"):CausalEvent(f.View,(string)args[3]=="RAIZ"?f.RootCertificate:f.LotCertificate,(string)args[3]=="RAIZ"?"1":"2"));Check(f.Evaluate().Estado=="PENDIENTE_VERIFICACION","Unexplained lot suffix lost");
        }});
        run("CAS failure publishes no event and changes no live model",()=>{foreach(var at in new[]{1,2})using(var f=new CausalFixture()){
            f.Attach();int writes=0,events=0;var before=PerfilImportacionJson.Escribir(f.View);Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("PersistirConsolidacion",f.View,DateTime.UtcNow,new Func<string,object[],int>((sql,p)=>++writes==at?0:1),new Action<ConsolidacionImportacion>(r=>events++)));Check(events==0&&before==PerfilImportacionJson.Escribir(f.View),"Failed causal CAS published an event or mutated input");
        }});
        run("causal proof metadata stays out of existing serialized views",()=>{using(var f=new CausalFixture()){
            f.Attach();var text=PerfilImportacionJson.Escribir(f.View);Check(!text.Contains("Antecedentes")&&!text.Contains("ResultadoInicialHash")&&!text.Contains("CierresSinInvocacionVerificados"),"Internal proof added to old contracts");
        }});
        run("the light focal projection and full view preserve the same unknown marker",()=>{using(var f=new CausalFixture()){
            var light=new VistaConsolidacionImportacion{Lote=f.View.Lote,Raices=f.View.Raices.Select(r=>new RaizImportacionCarpetas{RaizId=r.RaizId,Estado=r.Estado,Revision=r.Revision}).ToList()};
            foreach(var activity in new[]{false,true})Check((bool)CausalCall("EvaluarCausasConsolidacion",light,"RAIZ","40",false,false,activity)==(bool)CausalCall("EvaluarCausasConsolidacion",f.View,"RAIZ","40",true,false,activity),"Focal unknown marker differs from full evaluator");
            Check((bool)CausalCall("EvaluarCausasConsolidacion",light,"LOTE","20",false,false,false),"Light view inferred creation/absence");
        }});
        run("other root activity keeps EN_CURSO after the known cause is resolved",()=>{using(var f=new CausalFixture()){
            f.Source.AddRoot();var root=f.Source.Roots[1];root.Estado="CREANDO";root.IntentoActivoId="995";f.View.Archivos=f.Source.Phase.Files.Values.ToList();f.View.Intentos=f.Source.View().Intentos;f.View.Intentos.Add(new IntentoImportacionCarpetas{IntentoId="995",LoteId="20",RaizId="41",Fase="CREAR_EXPEDIENTE",Estado="EN_CURSO"});f.Attach();var r=f.Evaluate();Check(!r.HayIncertidumbre&&r.HayIntentosActivos&&r.Estado=="EN_CURSO","Unrelated active creation was stopped or called uncertain");
            var suffix=CausalSuffix(f.View.Lote,"RESERVAR_INTENTO","INTENTO_RESERVADO",PerfilImportacionJson.Escribir(new ResultadoEfectoImportacion{Estado="RESERVADO",Codigo="INTENTO_RESERVADO"}));suffix.Rows[0]["intento_id"]="995";suffix.Rows[0]["recurso_tipo"]="RAIZ";suffix.Rows[0]["recurso_id"]="41";Check((bool)RepositoryHelper("SufijoCausalAdmitido",suffix,f.View.Lote,"2"),"Known unrelated reservation suffix was rejected");
        }});
        run("an unrelated original root pending creation is not an uncertainty cause",()=>{using(var f=new CausalFixture(false,true)){
            f.Attach();var r=f.Evaluate();Check(!r.HayIncertidumbre&&r.Estado=="EN_CURSO"&&r.Raices.Single(x=>x.RaizId=="41").Estado=="PENDIENTE","Healthy original pending root prevented causal attribution");
        }});
        run("a confirmed root label without identity or creation proof remains a contradiction",()=>{using(var f=new CausalFixture()){
            f.Source.AddRoot();f.Source.Roots[1].Estado="EXPEDIENTE_CONFIRMADO";f.View.Archivos=f.Source.Phase.Files.Values.ToList();f.View.Intentos=f.Source.View().Intentos;f.Attach();Check(f.Evaluate().HayIncertidumbre,"Confirmed label substituted for identity and proof");
        }});
        Check(count==28,"Causal test count");Console.WriteLine("DOC133 causal consolidation cases: 28 passed; pure evaluator and bounded SQL doubles; no real SQL or writer");
    }
}
