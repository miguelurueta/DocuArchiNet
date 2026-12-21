using System;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using System.Web;
using System.Web.SessionState;
using Newtonsoft.Json.Linq;
using MySql.Data.MySqlClient;
using P=GestionDocumental_Docuarchi.net;

internal static class GabineteQueryDiagnosticPipelineTests {
    static int checks;
    static void Check(bool ok,string code){checks++;if(!ok)throw new Exception("GAB_PIPELINE_"+code);}
    sealed class Sink:P.IGabineteQueryDiagnosticSink {
        public readonly ConcurrentBag<string> Lines=new ConcurrentBag<string>();public bool Fail;
        public bool TryWrite(string json){if(Fail)throw new IOException("SECRET_SENTINEL");Lines.Add(json);return true;}
        public JObject Last(){return JObject.Parse(Lines.First());}
    }
    static P.GabineteQueryContext Context(){
        var columns=new[]{new P.GabineteQueryColumn("ID","int",false,false,true,true),new P.GabineteQueryColumn("DBT","int",false,false,false,true),new P.GabineteQueryColumn("NOMBRE","varchar",true,true,true,true),new P.GabineteQueryColumn("DIA","date",false,true,true,true)};
        return new P.GabineteQueryContext(7,1,"fixture_gabinete",columns,columns.Select(c=>new P.class_campos_table_bostra_table{field=c.Name,title=c.Name,visible=true,viisble_sql=1}).ToList());
    }
    sealed class Auth:P.GabineteQueryAuthorizationAdapter {
        public bool Deny;
        public override P.GabineteQueryContext Resolve(int id,string action){if(Deny)throw new P.GabineteQueryException("GAB_QUERY_FORBIDDEN");return Context();}
    }
    sealed class MetadataAuth:P.GabineteQueryAuthorizationAdapter {
        protected override List<P.CDGabinetesPermitidos> ReadAllowedCabinets(int user,int group){return new List<P.CDGabinetesPermitidos>{new P.CDGabinetesPermitidos{IdGabinete=1,NombreGabinete="fixture_gabinete"}};}
        protected override string ReadCabinetName(int id){return "fixture_gabinete";}
        protected override P.stru_permiso_gabinete ReadPermissions(string table,int user,int group){return new P.stru_permiso_gabinete{CONSULTA_IMAGEN=1};}
        protected override void ReadMetadata(int id,ref P.estructura_gabinete[] fields,ref List<P.class_campos_table_bostra_table> columns){throw new InvalidOperationException("SECRET_SENTINEL");}
    }
    sealed class BudgetAuth:P.GabineteQueryAuthorizationAdapter {
        public override P.GabineteQueryContext Resolve(int id,string action){
            var columns=new[]{new P.GabineteQueryColumn("ID","int",false,false,true,true,0,false,"int",true,true),new P.GabineteQueryColumn("DBT","int",false,false,false,true),new P.GabineteQueryColumn("NOMBRE","varchar",true,true,true,true,240,false,"varchar(240)",true,true)};
            return new P.GabineteQueryContext(7,1,"fixture_gabinete",columns,columns.Select(c=>new P.class_campos_table_bostra_table{field=c.Name,title=c.Name,visible=true,viisble_sql=1}).ToList());
        }
    }
    sealed class BadId {public override string ToString(){throw new InvalidOperationException("SECRET_SENTINEL");}}
    sealed class Resource:IDisposable {public Action Release;public void Dispose(){Release();}}
    sealed class Repo:P.GabineteQueryRepository {
        public string Mode;public Exception Failure;public int Calls;
        public Repo():base(()=>{throw new Exception("No SQL expected");}){}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int max){
            System.Threading.Interlocked.Increment(ref Calls);
            if(Failure!=null)throw Failure;
            if(Mode=="dispose")return P.GabineteQueryDiagnostics.WithResource<Resource,List<Dictionary<string,object>>>(()=>new Resource{Release=()=>{throw new IOException("SECRET_SENTINEL");}},r=>new List<Dictionary<string,object>>());
            if(Mode=="read")return P.GabineteQueryDiagnostics.AtStage<List<Dictionary<string,object>>>("READ",()=>{throw new IOException("SECRET_SENTINEL");});
            bool suggestions=plan.CommandText.Contains("sugerencia");
            if(suggestions)return new List<Dictionary<string,object>>{Mode=="suggestion-project"?new Dictionary<string,object>():new Dictionary<string,object>{{"sugerencia","FIXTURE"}}};
            var row=new Dictionary<string,object>{{"ID",Mode=="project"?(object)new BadId():1},{"DBT",0},{"NOMBRE","FIXTURE"},{"DIA",new DateTime(2026,12,18)}};
            if(Mode=="serialize"){var cyclic=new Dictionary<string,object>();cyclic["self"]=cyclic;row["NOMBRE"]=cyclic;}
            return new List<Dictionary<string,object>>{row};
        }
    }
    sealed class BadCommandRepo:P.GabineteQueryRepository {
        public BadCommandRepo():base(()=>new MySqlConnection()){}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maximum){plan.Parameters.Add(null);return base.Read(plan,maximum);}
    }
    static P.GabineteQueryRequestDto Request(){return new P.GabineteQueryRequestDto{IdGabinete=1,Termino="FIXTURE",CampoTexto="NOMBRE"};}
    static P.GabineteQueryService Service(P.GabineteQueryAuthorizationAdapter auth,P.GabineteQueryRepository repo,Sink sink){return new P.GabineteQueryService(auth,repo,()=>Stopwatch.GetTimestamp()*1000.0/Stopwatch.Frequency,sink);}
    static void Event(Sink sink,string reference,string operation,string stage,string code){
        Check(sink.Lines.Count==1,"ONE_EVENT");var record=sink.Last();
        Check((string)record["Reference"]==reference&&(string)record["Operation"]==operation&&(string)record["Stage"]==stage,"MATCH_REFERENCE_OPERATION_STAGE_"+stage);
        Check((long)record["ElapsedMs"]>=0,"MONOTONIC_ELAPSED");Check(!sink.Lines.First().Contains("SECRET_SENTINEL")&&!sink.Lines.First().Contains("FIXTURE"),"NO_MESSAGES_OR_CRITERIA");
        Check(P.GabineteQueryService.PublicError(new P.GabineteQueryException(code)).Codigo==code,"PUBLIC_CODE_STABLE");
    }
    static void Services(){
        Check(typeof(P.GabineteQueryService).GetConstructors().Select(c=>c.GetParameters().Length).Intersect(new[]{0,2,3}).Count()==3,"CONSTRUCTORS_PRESERVED");
        var sink=new Sink();var auth=new Auth();var repo=new Repo();var service=Service(auth,repo,sink);
        Check(service.Query(Request()).Estado=="Ready"&&service.Suggestions(Request()).Estado=="Ready"&&sink.Lines.Count==0,"SUCCESS_NOT_LOGGED");
        foreach(var scenario in new[]{"request","authorize","build","cursor","read","project","dispose"}){
            sink=new Sink();auth=new Auth{Deny=scenario=="authorize"};repo=new Repo{Mode=scenario};var request=scenario=="request"?null:Request();
            if(scenario=="build")request.CampoTexto="SECRET_SENTINEL";if(scenario=="cursor")request.Cursor="invalid-cursor";
            var response=Service(auth,repo,sink).Query(request);string code=scenario=="request"||scenario=="build"?"GAB_QUERY_INVALID":scenario=="authorize"?"GAB_QUERY_FORBIDDEN":scenario=="cursor"?"GAB_QUERY_CURSOR_EXPIRED":"GAB_QUERY_UNAVAILABLE";
            string stage=scenario=="authorize"?"AUTHORIZE":scenario=="project"?"PROJECT":scenario.ToUpperInvariant();
            Check(response.Estado=="Error"&&response.Error.Codigo==code&&response.Filas.Count==0&&response.Fechas.Count==0,"PUBLIC_QUERY_ERROR_"+scenario);Event(sink,response.Correlacion,"Query",stage,code);
        }
        foreach(var scenario in new[]{"request","authorize","build","read","suggestion-project"}){
            sink=new Sink();auth=new Auth{Deny=scenario=="authorize"};repo=new Repo{Mode=scenario};var request=scenario=="request"?null:Request();if(scenario=="build")request.CampoTexto="SECRET_SENTINEL";
            var response=Service(auth,repo,sink).Suggestions(request);string code=scenario=="request"||scenario=="build"?"GAB_QUERY_INVALID":scenario=="authorize"?"GAB_QUERY_FORBIDDEN":"GAB_QUERY_UNAVAILABLE";string stage=scenario=="authorize"?"AUTHORIZE":scenario=="suggestion-project"?"PROJECT":scenario.ToUpperInvariant();
            Check(response.Estado=="Error"&&response.Error.Codigo==code,"PUBLIC_SUGGESTION_ERROR_"+scenario);Event(sink,response.Correlacion,"Suggestions",stage,code);
        }
        foreach(string scenario in new[]{"connection","execute","command"}){
            sink=new Sink();P.GabineteQueryRepository source=scenario=="connection"?new P.GabineteQueryRepository(()=>{throw new IOException("SECRET_SENTINEL");}):scenario=="command"?(P.GabineteQueryRepository)new BadCommandRepo():new P.GabineteQueryRepository(()=>new MySqlConnection());
            var response=Service(new Auth(),source,sink).Query(Request());Check(response.Error.Codigo=="GAB_QUERY_UNAVAILABLE","ACTUAL_PROVIDER_BOUNDARY_"+scenario);Event(sink,response.Correlacion,"Query",scenario.ToUpperInvariant(),response.Error.Codigo);
        }
        var ctor=typeof(MySqlException).GetConstructor(BindingFlags.NonPublic|BindingFlags.Public|BindingFlags.Instance,null,new[]{typeof(string),typeof(int)},null);
        foreach(int number in new[]{-2,3024,9999}){sink=new Sink();repo=new Repo{Failure=(Exception)ctor.Invoke(new object[]{"SECRET_SENTINEL",number})};var response=Service(new Auth(),repo,sink).Query(Request());Check(response.Error.Codigo==(number==9999?"GAB_QUERY_UNAVAILABLE":"GAB_QUERY_TIMEOUT"),"MYSQL_CLASSIFICATION_"+number);Event(sink,response.Correlacion,"Query","EXECUTE",response.Error.Codigo);Check((int)sink.Last()["Exceptions"][0]["MySqlNumber"]==number,"MYSQL_NUMBER_PRESERVED");}
        sink=new Sink{Fail=true};repo=new Repo{Failure=new TimeoutException("SECRET_SENTINEL")};var failed=Service(new Auth(),repo,sink).Query(Request());Check(failed.Error.Codigo=="GAB_QUERY_TIMEOUT"&&failed.Correlacion.Length==32,"LOGGER_FAILURE_DOES_NOT_CHANGE_RESPONSE");
        foreach(string operation in new[]{"Query","Suggestions"}){
            sink=new Sink();repo=new Repo();int clockCalls=0;var limited=new P.GabineteQueryService(new BudgetAuth(),repo,()=>++clockCalls==1?0:10001,sink);
            string reference;if(operation=="Query"){var r=limited.Query(Request());Check(r.Error.Codigo=="GAB_QUERY_TIMEOUT","QUERY_BUDGET_CODE");reference=r.Correlacion;}else{var r=limited.Suggestions(Request());Check(r.Error.Codigo=="GAB_QUERY_TIMEOUT","SUGGESTIONS_BUDGET_CODE");reference=r.Correlacion;}
            Check(repo.Calls==0,"BUDGET_NOT_SQL_EXECUTION");Event(sink,reference,operation,"BUDGET","GAB_QUERY_TIMEOUT");
        }
    }
    static void Resources(){
        var released=new List<string>();var primary=new TimeoutException("SECRET_SENTINEL");
        Func<string,Resource> resource=name=>new Resource{Release=()=>{released.Add(name);throw new IOException("SECRET_SENTINEL");}};
        try{P.GabineteQueryDiagnostics.WithResource<Resource,int>(()=>resource("connection"),c=>P.GabineteQueryDiagnostics.WithResource<Resource,int>(()=>resource("command"),m=>P.GabineteQueryDiagnostics.WithResource<Resource,int>(()=>resource("reader"),r=>P.GabineteQueryDiagnostics.AtStage<int>("READ",()=>{throw primary;}))));throw new Exception("Missing failure");}
        catch(TimeoutException ex){Check(Object.ReferenceEquals(primary,ex),"PRIMARY_NOT_MASKED");Check((string)JObject.Parse(P.GabineteQueryDiagnostics.Serialize("Query","safe","EXECUTE",0,ex))["Stage"]=="READ","PRIMARY_STAGE_NOT_MASKED");}
        Check(released.SequenceEqual(new[]{"reader","command","connection"}),"ALL_RESOURCES_RELEASED_IN_ORDER");
        released.Clear();try{P.GabineteQueryDiagnostics.WithResource<Resource,int>(()=>resource("outer"),r=>P.GabineteQueryDiagnostics.WithResource<Resource,int>(()=>{throw primary;},x=>1));throw new Exception("Missing failure");}catch(TimeoutException ex){Check(Object.ReferenceEquals(primary,ex)&&released.SequenceEqual(new[]{"outer"}),"FAILED_FACTORY_RELEASES_PARENT");}
    }
    sealed class Worker:System.Web.Hosting.SimpleWorkerRequest {
        readonly byte[] body;readonly string verb;
        public Worker(string json,TextWriter output,string verb="POST"):base("/",Path.GetTempPath(),"GabineteQueryRead.ashx","operation=query",output){this.body=System.Text.Encoding.UTF8.GetBytes(json);this.verb=verb;}
        public override string GetHttpVerbName(){return verb;}
        public override string GetKnownRequestHeader(int i){return i==HttpWorkerRequest.HeaderContentType?"application/json":i==HttpWorkerRequest.HeaderContentLength?body.Length.ToString():base.GetKnownRequestHeader(i);}
        public override byte[] GetPreloadedEntityBody(){return body;}
        public override int GetTotalEntityBodyLength(){return body.Length;}
        public override bool IsEntireEntityBodyIsPreloaded(){return true;}
    }
    static void HandlerAndMetadata(){
        var previous=HttpContext.Current;
        try {
            var http=new HttpContext(new HttpRequest("","http://localhost/",""),new HttpResponse(new StringWriter()));HttpContext.Current=http;
            SessionStateUtility.AddHttpSessionStateToContext(http,new HttpSessionStateContainer("gab-diag",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false));http.Session["ID_USUARIO_DOCUARCHI"]=7;
            var sink=new Sink();var response=Service(new MetadataAuth(),new Repo(),sink).Query(Request());Check(response.Error.Codigo=="GAB_QUERY_UNAVAILABLE","REAL_METADATA_ADAPTER");Event(sink,response.Correlacion,"Query","METADATA",response.Error.Codigo);
            foreach(string scenario in new[]{"invalid-json","wrong-method","build","serialize"}){
                sink=new Sink();var output=new StringWriter();var request=Request();if(scenario=="build")request.CampoTexto="SECRET_SENTINEL";
                string body=scenario=="invalid-json"?"{SECRET_SENTINEL":"{\"request\":"+Newtonsoft.Json.JsonConvert.SerializeObject(request)+"}";
                http=new HttpContext(new Worker(body,output,scenario=="wrong-method"?"GET":"POST"));HttpContext.Current=http;
                var handler=new P.GabineteQueryReadHandler(Service(new Auth(),new Repo{Mode=scenario},sink),sink);
                if(scenario=="serialize"){
                    try{handler.ProcessRequest(http);throw new Exception("Missing serialization error");}catch(Exception ex)when(ex is InvalidOperationException||ex is ArgumentException){Check(sink.Lines.Count==1&&(string)sink.Last()["Stage"]=="SERIALIZE","SERIALIZATION_RETHROWS_AND_LOGS");}
                }else{
                    handler.ProcessRequest(http);http.Response.Flush();var d=JObject.Parse(output.ToString())["d"];
                    Check(http.Response.StatusCode==(scenario=="wrong-method"?405:200),"HTTP_PRESERVED");Event(sink,(string)d["Correlacion"],scenario=="build"?"Query":"ReadRequest",scenario=="build"?"BUILD":"REQUEST","GAB_QUERY_INVALID");
                }
            }
        }finally{HttpContext.Current=previous;}
    }
    static void Concurrent(){
        var sink=new Sink();var service=Service(new Auth(),new Repo(),sink);var references=new ConcurrentBag<Tuple<string,string,string>>();
        Parallel.For(0,24,i=>{var request=i%2==0?null:Request();if(request!=null)request.CampoTexto="SECRET_SENTINEL";string operation=i%3==0?"Suggestions":"Query";string reference=operation=="Query"?service.Query(request).Correlacion:service.Suggestions(request).Correlacion;references.Add(Tuple.Create(reference,operation,request==null?"REQUEST":"BUILD"));});
        Check(sink.Lines.Count==24&&references.Select(x=>x.Item1).Distinct().Count()==24,"CONCURRENT_UNIQUE_REFERENCES");
        Check(references.All(r=>sink.Lines.Select(JObject.Parse).Count(e=>(string)e["Reference"]==r.Item1&&(string)e["Operation"]==r.Item2&&(string)e["Stage"]==r.Item3)==1),"NO_SHARED_STAGE_OR_REFERENCE");
    }
    public static int Run(){Services();Resources();HandlerAndMetadata();Concurrent();return checks;}
}
