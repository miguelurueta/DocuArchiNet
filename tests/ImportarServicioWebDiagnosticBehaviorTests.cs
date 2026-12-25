using System;
using System.Collections.Generic;
using System.Data;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using Newtonsoft.Json.Linq;
using P = GestionDocumental_Docuarchi.net;

internal static partial class ImportarServicioWebConfiguredFieldsBehaviorTests {
    sealed class DiagnosticSink:P.IImportDiagnosticSink {
        public readonly List<string> Lines=new List<string>();public bool Fail;
        public bool TryWrite(string json){if(Fail)throw new IOException("password=NEVER_PERSIST");lock(Lines)Lines.Add(json);return true;}
    }
    static Exception DiagnosticError(){try{throw new TimeoutException("SQL SELECT password='NEVER_PERSIST' provider body customer");}catch(Exception inner){return new InvalidOperationException("DOCUARCHI_RECONCILIATION_UNAVAILABLE",inner);}}
    static JObject Event(DiagnosticSink sink){return JObject.Parse(sink.Lines.Last());}
    static void DiagnosticPrivacy(){
        var sink=new DiagnosticSink();var scope=new P.ImportDiagnosticScope("GetImportIntent",new string('a',32),220611,"ui-diagnostic",sink){CurrentStage="SNAPSHOT"};
        var cause=DiagnosticError();P.ImportExecutionDiagnostics.Mark(cause,"DOCUARCHI_NAME");
        var returned=scope.Run<Exception>(()=>{throw cause;},ex=>ex);
        Check(object.ReferenceEquals(returned,cause),"diagnostic preserves original exception");
        var record=Event(sink);Check((string)record["Stage"]=="DOCUARCHI_NAME"&&(string)record["Reference"]=="ui-diagnostic","diagnostic uses same trace and precise stage");
        Check(record["Exceptions"].Count()==2&&(string)record["Exceptions"][1]["Message"]=="TIMEOUT","inner exception category retained");
        Check(!sink.Lines[0].Contains("NEVER_PERSIST")&&!sink.Lines[0].Contains("customer")&&!sink.Lines[0].Contains("SELECT"),"no raw message SQL provider data");
        Check((string)record["Exceptions"][0]["Message"]=="DOCUARCHI_RECONCILIATION_UNAVAILABLE","safe known code retained");
        sink.Fail=true;Check(object.ReferenceEquals(scope.Run<Exception>(()=>{throw cause;},ex=>ex),cause),"throwing logger cannot mask original");
        Check(scope.Run(()=>"Completado",ex=>"wrong")=="Completado","successful operation unaffected by unavailable logger");
        var safe=new P.ImportDiagnosticScope("GetImportIntent","bad/name",-1,"bad\nNEVER_PERSIST",sink);Check(safe.Reference.Length==32,"invalid reference replaced once");
        string json=P.ImportExecutionDiagnostics.Serialize("unknown","bad\nNEVER_PERSIST","bad/name",-1,"bad-stage",-1,new Exception("NEVER_PERSIST"));
        var clean=JObject.Parse(json);Check((string)clean["Operation"]=="UNKNOWN"&&(string)clean["Stage"]=="UNKNOWN"&&clean["IntentId"].Type==JTokenType.Null,"untrusted context constrained");
        Check(!json.Contains("NEVER_PERSIST"),"invalid context does not leak");
        Exception chain=new Exception("NEVER_PERSIST");for(int i=0;i<20;i++)chain=new Exception("NEVER_PERSIST",chain);
        json=P.ImportExecutionDiagnostics.Serialize("GetImportIntent","ui-bound",new string('b',32),1,"SNAPSHOT",1,chain);clean=JObject.Parse(json);
        Check(clean["Exceptions"].Count()==8&&(bool)clean["Truncated"],"exception depth bounded");
        Check(System.Text.Encoding.UTF8.GetByteCount(json)<=P.ImportExecutionDiagnostics.MaximumEventBytes,"event byte limit");
        foreach(string code in new[]{"WORKFLOW_RECONCILIATION_UNAVAILABLE","DOCUARCHI_RECONCILIATION_UNAVAILABLE"}){
            var e=P.ImportExecutionErrorCatalog.Crear(P.ImportExecutionErrorCatalog.CodigoExcepcion(code),null,"ui-diagnostic");
            Check(e.Codigo==code&&!string.IsNullOrWhiteSpace(e.Significado)&&!e.EsReintentable,"safe reconciliation code and meaning "+code);
        }
        Check(P.ImportExecutionErrorCatalog.CodigoExcepcion("SELECT password='NEVER_PERSIST'")=="IMPORT_UNAVAILABLE","unknown exception remains generic");
    }
    static string OwnName(int process,string id){return "sii-errors-"+DateTime.UtcNow.ToString("yyyyMMdd")+"-p"+process+"-"+id+".jsonl";}
    static string LogPath(string root){return Path.Combine(root,"App_Data","SiiImportDiagnostics");}
    static string[] Logs(string root){return Directory.GetFiles(LogPath(root),"sii-errors-*.jsonl");}
    static bool WriteWarm(P.ImportDiagnosticFileSink sink,string json){for(int i=0;i<3;i++)if(sink.TryWrite(json))return true;return false;}
    static void DiagnosticFiles(){
        string temp=Path.GetFullPath(Path.GetTempPath()),root=Path.Combine(temp,"doc135-diag-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(root);
        try{
            string concurrent=Path.Combine(root,"concurrent");Directory.CreateDirectory(concurrent);var sink=new P.ImportDiagnosticFileSink(concurrent);
            Check(WriteWarm(sink,"{\"kind\":\"warm\"}"),"private log created");
            int accepted=0;Parallel.For(0,80,i=>{if(new P.ImportDiagnosticFileSink(concurrent).TryWrite("{\"ordinal\":"+i+"}"))System.Threading.Interlocked.Increment(ref accepted);});
            var lines=Logs(concurrent).SelectMany(File.ReadAllLines).ToList();foreach(string line in lines)JObject.Parse(line);
            Check(lines.Count==accepted+1&&accepted>0,"concurrent writes remain complete JSON lines");
            var children=new List<Process>();for(int i=0;i<2;i++)children.Add(Process.Start(new ProcessStartInfo{FileName=Assembly.GetExecutingAssembly().Location,Arguments="diagnostic-child \""+concurrent+"\"",UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden}));
            foreach(var child in children){Check(child.WaitForExit(20000)&&child.ExitCode==0,"second worker uses production sink");child.Dispose();}
            lines=Logs(concurrent).SelectMany(File.ReadAllLines).ToList();foreach(string line in lines)JObject.Parse(line);Check(lines.Count>accepted+1,"multiple processes preserve readable events");
            Check(!sink.TryWrite("{}\n{}")&&!sink.TryWrite(new string('x',17000)),"multiline oversized events rejected");
            var own=new FileInfo(Logs(concurrent)[0]);own.LastWriteTimeUtc=DateTime.UtcNow.AddDays(-15);string old=own.FullName;
            string unrelated=Path.Combine(LogPath(concurrent),"operator-notes.txt");File.WriteAllText(unrelated,"KEEP");
            Check(WriteWarm(sink,"{}")&&!File.Exists(old)&&File.ReadAllText(unrelated)=="KEEP","retention only removes own expired files");
            string rotate=Path.Combine(root,"rotate");Directory.CreateDirectory(LogPath(rotate));
            string full=Path.Combine(LogPath(rotate),OwnName(Process.GetCurrentProcess().Id,Guid.NewGuid().ToString("N")));
            File.WriteAllText(full,"{\"padding\":\""+new string('x',(int)P.ImportDiagnosticFileSink.MaximumFileBytes-20)+"\"}\n");
            long length=new FileInfo(full).Length;Check(WriteWarm(new P.ImportDiagnosticFileSink(rotate),"{\"padding\":\""+new string('y',100)+"\"}"),"size rotation succeeds");
            Check(Logs(rotate).Length==2&&new FileInfo(full).Length==length&&Logs(rotate).All(f=>new FileInfo(f).Length<=P.ImportDiagnosticFileSink.MaximumFileBytes),"segment bound preserved");
            string quota=Path.Combine(root,"quota");Directory.CreateDirectory(LogPath(quota));
            for(int i=0;i<32;i++){var f=Path.Combine(LogPath(quota),OwnName(99999,Guid.NewGuid().ToString("N")));using(var stream=File.Create(f))stream.SetLength(524288);}
            Check(WriteWarm(new P.ImportDiagnosticFileSink(quota),"{}"),"quota makes room for event");Check(Logs(quota).Length<=32&&Logs(quota).Sum(f=>new FileInfo(f).Length)<=P.ImportDiagnosticFileSink.MaximumTotalBytes,"aggregate count and bytes bounded");
            string partial=Path.Combine(root,"partial");Directory.CreateDirectory(LogPath(partial));
            string unfinished=Path.Combine(LogPath(partial),OwnName(Process.GetCurrentProcess().Id,Guid.NewGuid().ToString("N")));
            File.WriteAllText(unfinished,"{\"partial\":");
            var privateSink=new P.ImportDiagnosticFileSink(partial);
            string privateEvent=P.ImportExecutionDiagnostics.Serialize("GetImportIntent","ui-disk",new string('a',32),220611,"SNAPSHOT",1,DiagnosticError());
            Check(WriteWarm(privateSink,privateEvent),"incomplete previous line rotates to a new segment");
            Check(Logs(partial).Length==2&&File.ReadAllText(unfinished)=="{\"partial\":","incomplete line never receives another JSON event");
            string written=Logs(partial).Single(f=>f!=unfinished);JObject.Parse(File.ReadAllText(written));
            Check(!File.ReadAllText(written).Contains("NEVER_PERSIST"),"private disk event does not contain exception secrets");
            File.SetLastWriteTimeUtc(written,DateTime.UtcNow.AddDays(-15));File.SetAttributes(written,FileAttributes.ReadOnly);
            try{Check(!privateSink.TryWrite("{}")&&File.Exists(written),"failed retention is contained and leaves protected segment");}
            finally{File.SetAttributes(written,FileAttributes.Normal);}
            string denied=Path.Combine(root,"denied");Directory.CreateDirectory(LogPath(denied));
            var originalAcl=Directory.GetAccessControl(LogPath(denied));
            var deniedAcl=Directory.GetAccessControl(LogPath(denied));
            deniedAcl.AddAccessRule(new System.Security.AccessControl.FileSystemAccessRule(System.Security.Principal.WindowsIdentity.GetCurrent().User,System.Security.AccessControl.FileSystemRights.Write,System.Security.AccessControl.InheritanceFlags.ContainerInherit|System.Security.AccessControl.InheritanceFlags.ObjectInherit,System.Security.AccessControl.PropagationFlags.None,System.Security.AccessControl.AccessControlType.Deny));
            Directory.SetAccessControl(LogPath(denied),deniedAcl);
            try{Check(!new P.ImportDiagnosticFileSink(denied).TryWrite("{}")&&Logs(denied).Length==0,"private directory access denied does not escape sink");}
            finally{Directory.SetAccessControl(LogPath(denied),originalAcl);}
            string linkHost=Path.Combine(root,"link-host"),linkTarget=Path.Combine(root,"link-target");Directory.CreateDirectory(linkHost);Directory.CreateDirectory(linkTarget);
            string junction=Path.Combine(linkHost,"App_Data");
            using(var link=Process.Start(new ProcessStartInfo{FileName=Environment.GetEnvironmentVariable("ComSpec"),Arguments="/c mklink /J \""+junction+"\" \""+linkTarget+"\"",UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,RedirectStandardOutput=true,RedirectStandardError=true})){
                link.StandardOutput.ReadToEnd();link.StandardError.ReadToEnd();Check(link.WaitForExit(10000)&&link.ExitCode==0,"private reparse fixture created");
            }
            try{Check(!new P.ImportDiagnosticFileSink(linkHost).TryWrite("{}")&&Directory.GetFileSystemEntries(linkTarget).Length==0,"junction rejected before traversing private destination");}
            finally{Directory.Delete(junction);}
            string blocked=Path.Combine(root,"blocked");Directory.CreateDirectory(blocked);File.WriteAllText(Path.Combine(blocked,"App_Data"),"KEEP");
            Check(!new P.ImportDiagnosticFileSink(blocked).TryWrite("{}")&&File.ReadAllText(Path.Combine(blocked,"App_Data"))=="KEEP","unwritable destination returns failure without changing unrelated file");
            try{new P.ImportDiagnosticFileSink(@"C:relative");throw new Exception("relative root accepted");}catch(ArgumentException){Check(true,"drive relative root rejected");}

            try{new P.ImportDiagnosticFileSink(@"\\server\share");throw new Exception("UNC accepted");}catch(ArgumentException){Check(true,"network destination rejected");}
        }finally{var resolved=Path.GetFullPath(root);if(!resolved.StartsWith(temp,StringComparison.OrdinalIgnoreCase)||!Path.GetFileName(resolved).StartsWith("doc135-diag-"))throw new Exception("unsafe cleanup");Directory.Delete(resolved,true);}
    }
    sealed class DiagnosticLockExecutor : P.IDataExecutor {
        public object ExecuteScalar(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps){
            if(sql.StartsWith("SELECT GET_LOCK"))return 1;
            if(sql.StartsWith("SELECT RELEASE_LOCK"))throw new TimeoutException("NEVER_PERSIST");
            throw new Exception("UNEXPECTED_LOCK_QUERY");
        }
        public int ExecuteNonQuery(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps){throw new Exception("NO_WRITES_EXPECTED");}
        public T ExecuteReader<T>(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps,Func<IDataReader,T> projector){throw new Exception("UNEXPECTED_LOCK_READ");}
    }
    static void DiagnosticCompletedBoundary(){
        var runtime=new Runtime{Intent=new P.IntencionImportacionServicio{Id=new string('a',32),VersionToken="version",Fase=P.FaseImportacionServicio.Completada,ContextoOriginal=new P.ContextoIntencionImportacion{IdUsuario=1,IdGrupo=1,LoginUsuario="fixture",IdTarea=220611,IdRuta=1,IdTramite=82,ProviderId="INTEGRACIONSII",Capability=""}}};
        runtime.Intent.Resultados.Add(new P.ResultadoElementoImportacion{ClientItemId="one",Fase=P.FaseImportacionServicio.Completada,IdDocumento=101,IdTareaDestino=220611});
        var orchestrator=new P.ImportServiceOrchestrator(new P.ValidadorContextoImportacion(runtime),runtime,new P.ImportIntentStateMachine(runtime,runtime),new List<P.IImportExecutionStep>(),null,null,new P.MySqlImportIntentConcurrencyGuard(new Connections(),new DiagnosticLockExecutor()));
        var sink=new DiagnosticSink();var scope=new P.ImportDiagnosticScope("ExecuteImportIntent",runtime.Intent.Id,220611,"ui-dispose",sink){CurrentStage="EXECUTE"};
        var failure=scope.Run<Exception>(()=>{orchestrator.Execute(Context(),new P.ExecuteImportIntentRequestDto{IntentId=runtime.Intent.Id,VersionToken="version",Capability=""});return null;},ex=>ex);
        Check(failure is TimeoutException,"actual completed orchestrator exposes production RELEASE_LOCK failure");Check(runtime.Intent.Fase==P.FaseImportacionServicio.Completada&&runtime.Intent.Resultados[0].IdDocumento==101,"diagnostic never rewinds completed checkpoint");
        Check(Event(sink)["Exceptions"].ToString().Contains("ImportIntentLease.Dispose"),"cleanup site retained without source paths");
        var original=new InvalidOperationException("DOCUARCHI_RECONCILIATION_UNAVAILABLE",new TimeoutException("NEVER_PERSIST"));
        scope.CurrentStage="PROJECT_RESULT";var dto=scope.Run<P.ExecuteImportIntentResponseDto>(()=>{throw original;},ex=>new P.ExecuteImportIntentResponseDto{IntentId=runtime.Intent.Id,Error=P.ImportExecutionErrorCatalog.Crear(P.ImportExecutionErrorCatalog.CodigoExcepcion(ex.Message),null,scope.Reference)});
        Check(dto.Error.Codigo=="DOCUARCHI_RECONCILIATION_UNAVAILABLE"&&dto.Error.ReferenciaTrazabilidad==(string)Event(sink)["Reference"],"boundary keeps specific code and trace");
        sink.Fail=true;var second=scope.Run<Exception>(()=>{throw original;},ex=>ex);Check(object.ReferenceEquals(second,original)&&runtime.Intent.Fase==P.FaseImportacionServicio.Completada,"failed sink preserves error and durable state");
    }
    sealed class DiagnosticExecutor : P.IDataExecutor {
        public string FailStage;
        public Exception Cause;
        public int Reads;
        public object ExecuteScalar(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps){throw new Exception("UNEXPECTED_SCALAR");}
        public int ExecuteNonQuery(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps){throw new Exception("READ_ONLY_BOUNDARY_WROTE");}
        public T ExecuteReader<T>(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps,Func<IDataReader,T> projector){
            Reads++;
            string stage=sql.Contains("FROM workflow_import_intent intent")?"WORKFLOW_SNAPSHOT":
                sql.Contains("FROM workflow_import_related_document")?"RELATED_EFFECTS":
                sql.Contains("FROM logdocuarchi WHERE")?"DOCUARCHI_RELATION":
                sql.Contains("FROM `MERCANTIL`")?"DOCUARCHI_DOCUMENT":"DOCUARCHI_NAME";
            if(stage==FailStage)throw Cause;
            var table=new DataTable();
            if(stage=="WORKFLOW_SNAPSHOT"){
                var values=new Dictionary<string,object>{
                    {"intent_id",new string('a',32)},{"version_token","version"},{"intent_status","Completada"},
                    {"user_id",1},{"group_id",1},{"user_login","fixture"},{"task_id",220611L},{"route_id",1},{"procedure_id",82},
                    {"intent_provider","INTEGRACIONSII"},{"capability",""},{"radicado","fixture"},{"provider_reference","fixture"},
                    {"client_item_id","one"},{"provider_id","INTEGRACIONSII"},{"external_key","one"},{"target_task_id",220611L},
                    {"document_id",101L},{"file_name","fixture"},{"content_type","application/pdf"},{"item_status","Completada"},
                    {"persistence_known",true},{"retryable",false},{"error_code",""},{"visible_message",""},{"correlation_id","ui-fixture"},
                    {"document_count",0},{"relation_count",1},{"other_task_count",0}};
                foreach(var entry in values)table.Columns.Add(entry.Key,entry.Value.GetType());
                table.Rows.Add(values.Values.ToArray());
                Check(sql.Contains("intent.user_id=@userId")&&sql.Contains("intent.task_id=@taskId")&&sql.Contains("intent.provider_id=@contextProvider")&&sql.Contains("intent.capability=@capability"),"read retains all scope filters");
            }else if(stage=="DOCUARCHI_RELATION"){
                table.Columns.Add("ID_TAREA_WF",typeof(long));table.Columns.Add("GABINETE");table.Rows.Add(220611L,"MERCANTIL");
            }else if(stage=="DOCUARCHI_DOCUMENT"){
                table.Columns.Add("ID",typeof(long));table.Rows.Add(101L);
            }else if(stage=="DOCUARCHI_NAME"){
                table.Columns.Add("SEGUNDO_NOMBRE_DOCUMENTO");table.Rows.Add("fixture");
            }
            using(var reader=table.CreateDataReader())return projector(reader);
        }
    }
    sealed class DiagnosticSnapshotRepository : P.IImportReconciliationRepository {
        public P.SnapshotReconciliacionImportacion Snapshot;
        public P.SnapshotReconciliacionImportacion Obtener(P.ContextoImportacionServicio context,string id){return Snapshot;}
        public P.SnapshotReconciliacionImportacion ObtenerItem(P.ContextoImportacionServicio context,string id,string provider,string key){throw new Exception("UNEXPECTED_ITEM_LOOKUP");}
    }
    static void DiagnosticReadBoundaries(){
        var constructor=typeof(MySql.Data.MySqlClient.MySqlException).GetConstructor(BindingFlags.Instance|BindingFlags.NonPublic|BindingFlags.Public,null,new[]{typeof(string),typeof(int)},null);
        foreach(var stage in new[]{"WORKFLOW_SNAPSHOT","DOCUARCHI_RELATION","DOCUARCHI_DOCUMENT","DOCUARCHI_NAME","RELATED_EFFECTS"}){
            var sqlError=(Exception)constructor.Invoke(new object[]{"password=NEVER_PERSIST SELECT customer",1054});
            var executor=new DiagnosticExecutor{FailStage=stage,Cause=sqlError};
            var repository=new P.MySqlImportReconciliationRepository(new Connections(),executor);
            var service=new P.ServicioReconciliacionImportacion(new P.ValidadorContextoImportacion(new Runtime()),repository,new P.ImportItemResultMapper());
            var sink=new DiagnosticSink();var scope=new P.ImportDiagnosticScope("GetImportIntent",new string('a',32),220611,"ui-read-"+stage,sink){CurrentStage="SNAPSHOT"};
            var error=scope.Run<Exception>(()=>{service.GetImportIntent(Context(),new P.GetImportIntentRequestDto{IntentId=new string('a',32)});return null;},ex=>ex);
            Check(error!=null,"real service/repository exposes read failure "+stage);
            var record=Event(sink);Check((string)record["Stage"]==stage,"precise repository stage "+stage);
            Check(record["Exceptions"].Any(x=>(int?)x["MySqlNumber"]==1054),"MySQL error number retained "+stage);
            Check(!sink.Lines.Last().Contains("NEVER_PERSIST")&&!sink.Lines.Last().Contains("SELECT customer"),"read failure sanitized "+stage);
            Check(P.ImportExecutionErrorCatalog.CodigoExcepcion(error.Message)==(stage=="WORKFLOW_SNAPSHOT"?"WORKFLOW_RECONCILIATION_UNAVAILABLE":stage=="RELATED_EFFECTS"?"IMPORT_UNAVAILABLE":"DOCUARCHI_RECONCILIATION_UNAVAILABLE"),"read code whitelist "+stage);
        }
        var readOnlyRepository=new P.MySqlImportReconciliationRepository(new Connections(),new DiagnosticExecutor());
        var completed=readOnlyRepository.Obtener(Context(),new string('a',32));
        var snapshotRepository=new DiagnosticSnapshotRepository{Snapshot=completed};
        var projection=new P.ServicioReconciliacionImportacion(new P.ValidadorContextoImportacion(new Runtime()),snapshotRepository,new P.ImportItemResultMapper());
        var projectionSink=new DiagnosticSink();var projectionScope=new P.ImportDiagnosticScope("ExecuteImportIntent",completed.IntentId,220611,"ui-project",projectionSink){CurrentStage="PROJECT_RESULT"};
        completed.Items.Add(null);
        var projectedError=projectionScope.Run<Exception>(()=>{projection.ProjectExecutionResult(Context(),new P.ExecuteImportIntentResponseDto{IntentId=completed.IntentId,Accepted=true});return null;},ex=>ex);
        Check(projectedError is ArgumentNullException&&(string)Event(projectionSink)["Stage"]=="PROJECT_ITEMS","real service captures item projection failure");
        Check(completed.Fase==P.FaseImportacionServicio.Completada&&completed.Items[0].IdDocumento==101,"failed projection preserves completed snapshot");
        completed.Items.RemoveAt(1);completed.DocumentosRelacionados.Add(null);
        projectedError=projectionScope.Run<Exception>(()=>{projection.GetImportIntent(Context(),new P.GetImportIntentRequestDto{IntentId=completed.IntentId});return null;},ex=>ex);
        Check(projectedError!=null&&(string)Event(projectionSink)["Stage"]=="PROJECT_ITEMS","item evidence projection also guarded");
        completed.Items.Clear();
        projectedError=projectionScope.Run<Exception>(()=>{projection.GetImportIntent(Context(),new P.GetImportIntentRequestDto{IntentId=completed.IntentId});return null;},ex=>ex);
        Check(projectedError!=null&&(string)Event(projectionSink)["Stage"]=="PROJECT_EFFECTS","real effects projection failure captured");
        var composeScope=new P.ImportDiagnosticScope("ExecuteImportIntent",completed.IntentId,220611,"ui-compose",projectionSink){CurrentStage="COMPOSE"};
        var composeError=composeScope.Run<Exception>(()=>{new P.MySqlImportReconciliationRepository(null,null);return null;},ex=>ex);
        Check(composeError is ArgumentNullException&&(string)Event(projectionSink)["Stage"]=="COMPOSE","dependency composition failure captured before execution");
        Check(typeof(P.MySqlImportReconciliationRepository).GetMethod("Doc135ReadFault",BindingFlags.NonPublic|BindingFlags.Instance)==null,"normal product build excludes private IIS fault overlay");
        var asmx=new P.WebServiceImportarServicioWebModern();
        Check(asmx.GetImportIntent(null).Error.Codigo=="INVALID_REQUEST","actual ASMX retains validation gate");
        var denied=asmx.GetImportIntent(new P.GetImportIntentRequestDto{SchemaVersion="1.0",TaskId=220611,ProviderId="INTEGRACIONSII",IntentId=new string('a',32),OperationId="diag-read",CorrelationId="ui-session"});
        Check(denied.Error.Codigo==P.SessionContinuityService.AuthenticationRequired,"actual ASMX retains a specific authentication gate");
        Check(denied.IntentId==new string('a',32)&&denied.CorrelationId=="ui-session"&&denied.Error.ReferenciaTrazabilidad=="ui-session","authentication rejection preserves the pending reference");
        Check(!String.IsNullOrWhiteSpace(denied.Error.Significado),"authentication rejection explains how to continue safely");
    }

    static void Diagnostics(){DiagnosticPrivacy();DiagnosticFiles();DiagnosticCompletedBoundary();DiagnosticReadBoundaries();}
    static int DiagnosticChild(string root){var sink=new P.ImportDiagnosticFileSink(root);int count=0;for(int i=0;i<20;i++)if(sink.TryWrite("{\"worker\":"+Process.GetCurrentProcess().Id+"}"))count++;return count>0?0:2;}
}
