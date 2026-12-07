using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Diagnostics;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    public static int RunPreparadoChild(string[] args){
        try{
            if(args.Length!=2)return 2;var root=Path.GetFullPath(args[1]);
            if(Path.GetDirectoryName(root)!=Path.GetFullPath(Path.GetTempPath()).TrimEnd(Path.DirectorySeparatorChar)||!Path.GetFileName(root).StartsWith("doc111-reception-",StringComparison.Ordinal))return 2;
            var metadata=Path.Combine(root,"doc133-cold.json");if(new FileInfo(metadata).Length>65536)return 2;
            var json=JObject.Parse(File.ReadAllText(metadata));var lot=json["lot"].ToObject<LoteImportacionCarpetas>();var file=json["file"].ToObject<ArchivoImportacionCarpetas>();var limits=json["limits"].ToObject<LimitesImportacionCarpetas>();
            var document=V2("Leer",(string)json["document"]);var store=new AlmacenStagingImportacion(root,limits,lot,file,10,200);
            Rejected("CAPACIDAD_NO_DISPONIBLE",()=>StagingV2(store,"AbrirGuardiaV2",lot.Contexto,document));
            using(var guard=(IDisposable)StagingV2(store,"AbrirGuardiaPreparado",lot.Contexto,document)){
                var historical=JObject.Parse(PerfilImportacionJson.Escribir(OriginalV2(guard)));
                var actual=JObject.Parse(PerfilImportacionJson.Escribir(guard.GetType().GetProperty("ObservacionActual").GetValue(guard,null)));
                Check((string)historical["NodoRef"]!=(string)actual["NodoRef"],"Child epoch is not different");
                Check((string)historical["IdentidadFisicaHash"]==(string)actual["IdentidadFisicaHash"],"Child accepted different physical file");
                StagingV2(guard,"ConservarDurante",new Action(()=>{}));
            }
            Console.WriteLine("DOC133 cold guard PASS");return 0;
        }catch(Exception e){Console.Error.WriteLine("DOC133_CHILD_"+e.GetType().Name);return 1;}
    }
    public static void RunRecuperacionPreparado(){
        int count=0;Action<string,Action> run=(name,action)=>{action();count++;Console.WriteLine("DOC133 prepared: "+name+": passed");};
        run("paused nonempty expedition closes without absence queries or writer",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();f.Physical=false;f.Sql.State.Lot.DetencionSolicitada=true;f.Sql.State.Root.Estado="INCIERTO";
            var bytes=File.ReadAllBytes(f.Sql.Flow.Disk.Path);var begin=f.Sql.State.Evidence;
            var r=f.Run();Check(r.Resuelta&&!r.Repeticion&&r.Resultado.Codigo=="EJECUCION_CERRADA_SIN_INVOCACION","Prepared closure missing");
            Check(f.Sql.State.Lot.DetencionSolicitada&&f.Sql.State.File.EstadoEfecto=="NO_INICIADO"&&f.Sql.State.File.IntentoActivoId==null&&f.Sql.State.File.Resultado==null,"Prepared changed stop/claim/result");
            Check(f.AbsenceReads==0&&f.Checks==0&&f.Sql.Flow.Writers==0&&File.ReadAllBytes(f.Sql.Flow.Disk.Path).SequenceEqual(bytes),"Prepared searched absence/wrote/removed original");
            Check((string)f.Sql.State.Journal.Rows[1]["detalle_doc"]==begin,"Prepared rewrote beginning");
            var before=f.Sql.State.Snapshot();var writes=f.Writes;var replay=f.Run(1,1);Check(replay.Repeticion&&f.Writes==writes&&f.Sql.State.Snapshot()==before,"Prepared replay writes");
        }});
        run("each write and consolidation failure rolls back",()=>{foreach(var failure in new[]{1,2,3,4,5})using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();f.Sql.State.Lot.DetencionSolicitada=true;var before=f.Sql.State.Snapshot();if(failure==5)f.FailConsolidation=true;else f.FailAt=failure;
            bool failed=false;try{f.Run();}catch(InvalidOperationException){failed=true;}
            Check(failed&&f.Writes==0&&f.Sql.State.Snapshot()==before,"Prepared partial commit at "+failure);
        }});
        run("authorized without return remains blocked",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();f.Sql.Gate();var before=f.Sql.State.Snapshot();Rejected("CONFLICTO_REVISION",()=>f.Run());Check(f.Writes==0&&f.Guards==0&&f.Sql.State.Snapshot()==before,"Gate-only prepared bypass");
        }});
        run("unknown journal action refuses closure",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();f.Sql.State.Journal.Rows.Add("UNKNOWN_ACTION","UNKNOWN",f.Sql.State.Lot.Contexto.UsuarioRef,"ARCHIVO",f.Sql.State.File.ArchivoId,f.Sql.State.Lot.LoteId,f.Sql.State.Attempt.IntentoId,"{}");
            Rejected("CONFLICTO_REVISION",()=>f.Run());Check(f.Writes==0&&f.Guards==0,"Unknown journal reached guard");
        }});
        run("lost response reads durable history",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();f.LostResponse=true;bool lost=false;try{f.Run();}catch(IOException){lost=true;}Check(lost&&f.Writes==4,"Lost response did not commit exactly once");
            var before=f.Sql.State.Snapshot();f.LostResponse=false;var r=f.Run(1,1);Check(r.Repeticion&&f.Writes==4&&f.Sql.State.Snapshot()==before,"Lost response caused a retry write");
        }});
        run("replay cannot clear a later claim",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();f.Run();f.Sql.State.File.IntentoActivoId="999";f.Sql.State.File.EstadoEfecto="EN_CURSO";f.Sql.State.File.Revision++;
            var before=f.Sql.State.Snapshot();var guards=f.Guards;var r=f.Run(1,1);Check(r.Repeticion&&f.Sql.State.Snapshot()==before&&f.Guards==guards,"History touched a new claim");
        }});
        run("revoked permission and stale revision refuse before guard",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();Rejected("CONFLICTO_REVISION",()=>f.Run(f.Sql.State.Lot.Revision+1));Check(f.Guards==0&&f.Writes==0,"Stale revision reached effect");
            f.Allowed=false;Rejected("ACCESO_DENEGADO",()=>f.Run());Check(f.Guards==0&&f.Writes==0,"Revoked authority reached effect");
        }});
        run("live original retention blocks closure",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();using(var keep=(IDisposable)StagingV2(f.Sql.Flow.Disk.Store,"ConservarOriginalV2",f.Sql.State.Lot.Contexto))Rejected("OPERACION_EN_CURSO",()=>f.Run());
            Check(f.Writes==0,"Live original retained but recovery committed");
        }});
        run("new process revalidates same original without rewriting checkpoint",()=>{using(var f=new RecoveryV2Fixture()){
            var root=f.Sql.Flow.Disk.Source.Stage.Receipt.Root;var metadata=JObject.FromObject(new {lot=f.Sql.State.Lot,file=f.Sql.State.File,limits=f.Sql.Flow.Disk.Source.Stage.Receipt.Limits,document=f.Sql.State.Evidence});
            File.WriteAllText(Path.Combine(root,"doc133-cold.json"),metadata.ToString(Newtonsoft.Json.Formatting.None));
            var info=new ProcessStartInfo(Assembly.GetExecutingAssembly().Location){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,WorkingDirectory=root,RedirectStandardOutput=true,RedirectStandardError=true};
            info.Arguments="--doc133-prepared-child \""+root+"\"";info.EnvironmentVariables.Clear();foreach(var key in new[]{"PATH","PATHEXT","SystemRoot","WINDIR","TEMP","TMP"}){var value=Environment.GetEnvironmentVariable(key);if(value!=null)info.EnvironmentVariables[key]=value;}
            using(var child=Process.Start(info)){Check(child.WaitForExit(10000),"Cold process did not finish");Check(child.ExitCode==0&&child.StandardOutput.ReadToEnd().Contains("DOC133 cold guard PASS"),"Cold guard failed: "+child.StandardError.ReadToEnd());}
            Check(f.Sql.State.Evidence==(string)metadata["document"]&&File.Exists(f.Sql.Flow.Disk.Path),"Cold guard rewrote checkpoint/original");
        }});
        run("invented historical epoch does not pass by content",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();var d=JObject.Parse(f.Sql.State.Evidence);d["Inicio"]["Original"]["NodoRef"]=new string('a',32);f.Sql.State.Evidence=d.ToString(Newtonsoft.Json.Formatting.None);f.Sql.State.Journal.Rows[1]["detalle_doc"]=f.Sql.State.Evidence;
            Rejected("RESULTADO_INCIERTO",()=>f.Run());Check(f.Writes==0,"Fake epoch certified by content");
        }});
        run("original held by an independent process blocks prepared recovery",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();var root=f.Sql.Flow.Disk.Source.Stage.Receipt.Root;
            using(var child=StartStagingV2Child(f.Sql.Flow.Disk,"hold")){
                try{var timer=Stopwatch.StartNew();while(!File.Exists(Path.Combine(root,"v2-reader.ready"))&&timer.ElapsedMilliseconds<3000)System.Threading.Thread.Sleep(10);
                    Check(File.Exists(Path.Combine(root,"v2-reader.ready")),"Independent reader not ready");Rejected("OPERACION_EN_CURSO",()=>f.Run());Check(f.Writes==0,"Independent reader allowed commit");
                }finally{File.WriteAllText(Path.Combine(root,"v2-reader.release"),"RELEASE");Check(child.WaitForExit(3000)&&child.ExitCode==0,"Independent reader not released");}
            }
        }});
        run("another physical staging root cannot certify the historical original",()=>{using(var a=new RecoveryV2Fixture())using(var b=new RecoveryV2Fixture()){
            a.EnablePrepared();b.EnablePrepared();Check(Path.GetDirectoryName(a.Sql.Flow.Disk.Path)!=Path.GetDirectoryName(b.Sql.Flow.Disk.Path),"Root fixture is not independent");
            var document=V2("Leer",a.Sql.State.Evidence);Rejected("RESULTADO_INCIERTO",()=>StagingV2(b.Sql.Flow.Disk.Store,"AbrirGuardiaPreparado",a.Sql.State.Lot.Contexto,document));Check(a.Writes==0&&b.Writes==0,"Another root produced effects");
        }});
        run("closed audit rejects unknown fields",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();f.Run();var row=f.Sql.State.Journal.Rows[f.Sql.State.Journal.Rows.Count-1];var a=JObject.Parse((string)row["detalle_doc"]);a["forged"]="value";row["detalle_doc"]=a.ToString(Newtonsoft.Json.Formatting.None);
            var writes=f.Writes;bool rejected=false;try{f.Run(1,1);}catch(PerfilImportacionException){rejected=true;}Check(rejected&&f.Writes==writes,"Closed audit accepts extra fields");
        }});
        run("same bytes replacement cannot recover",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();var original=f.Sql.Flow.Disk.Path;var bytes=File.ReadAllBytes(original);File.Move(original,original+".old");File.WriteAllBytes(original,bytes);
            Rejected("RESULTADO_INCIERTO",()=>f.Run());Check(f.Writes==0&&f.Sql.Flow.Writers==0,"Replacement certified by content");
        }});
        run("closed claim prevents delayed authorization",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();var stale=V2("Leer",f.Sql.State.Evidence);f.Run();var before=f.Sql.State.Snapshot();var writes=f.Sql.Writes;
            Rejected("CONFLICTO_REVISION",()=>f.Sql.Step("AUTORIZAR",stale));Check(f.Sql.State.Snapshot()==before&&f.Sql.Writes==writes&&f.Sql.Flow.Writers==0,"Delayed executor crossed closed gate");
        }});
        run("eligibility query has no guard or mutation and rechecks revisions",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();var request=new RecuperarDocumentoV2ImportacionSolicitud{loteId=f.Sql.State.Lot.LoteId,intentoId=f.Sql.State.Attempt.IntentoId,revisionLoteEsperada=f.Sql.State.Lot.Revision,revisionArchivoEsperada=f.Sql.State.File.Revision};
            var before=f.Sql.State.Snapshot();var r=f.Service.ConsultarRecuperacionDocumentoV2(request);
            Check(r.cierreDisponible&&r.creacionConfirmada&&r.motivo=="PREPARADO_CANDIDATO"&&f.Guards==0&&f.Writes==0&&f.Sql.State.Snapshot()==before,"Eligibility grants claim or mutates");
            request.revisionLoteEsperada++;Rejected("CONFLICTO_REVISION",()=>f.Service.ConsultarRecuperacionDocumentoV2(request));Check(f.Guards==0&&f.Writes==0,"Stale query reaches guard");
            request.revisionLoteEsperada=f.Sql.State.Lot.Revision;f.Allowed=false;Rejected("ACCESO_DENEGADO",()=>f.Service.ConsultarRecuperacionDocumentoV2(request));
        }});
        run("unproven creation never qualifies for prepared closure",()=>{using(var f=new RecoveryV2Fixture()){
            f.EnablePrepared();var view=f.View();view.GetType().GetProperty("CreacionVerificada",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(view,false,null);
            Rejected("CONFLICTO_REVISION",()=>RecoveryRepo("ClasificarPreparado",view));Check(f.Writes==0,"Creation by identifier only");
        }});
        run("ASMX eligibility is guarded and has a closed projection",()=>{using(var f=new RecoveryHttpFixture()){
            f.Recovery.EnablePrepared();var before=f.Recovery.Sql.State.Snapshot();var r=f.Send(query:true);var d=r.datos as ConsultaRecuperacionDocumentoImportacionResultado;
            Check(f.Status==200&&r.ok&&r.codigo=="OK"&&d!=null&&d.cierreDisponible&&d.creacionConfirmada&&f.Recovery.Guards==0&&f.Recovery.Writes==0&&f.Recovery.Sql.State.Snapshot()==before,"HTTP eligibility mutated or projection invalid");
            var json=PerfilImportacionJson.Escribir(r);foreach(var word in new[]{"TokenReclamacion","IdentidadFisicaHash","NodoRef","StagingRef","SolicitudHash"})Check(!json.Contains(word),"Eligibility exposes proof");
        }});
        run("ASMX eligibility rejects invalid CSRF before reader",()=>{using(var f=new RecoveryHttpFixture()){
            f.Recovery.EnablePrepared();var r=f.Send(change:(w,h)=>w.Token="invalid",query:true);Check(f.Status==403&&!r.ok&&f.Recovery.Reads==0&&f.Recovery.Writes==0,"Eligibility bypasses CSRF");
        }});
        Check(count==19,"Prepared case count");Console.WriteLine("DOC133 prepared recovery cases: 19 passed; local NTFS, independent epoch and transaction doubles; zero real SQL/HTTP/writer");
    }
}
