using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Web;
using System.Web.SessionState;
using MySql.Data.MySqlClient;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using P=GestionDocumental_Docuarchi.net;

// LOCAL SELECT-only fixture. All fault plans are fixed here, never taken from a request.
class DiagnosticProviderTests {
    const string MissingTable="doc135_gab_missing_fixture";
    static int assertions;
    static void Check(bool condition,string name){assertions++;if(!condition)throw new InvalidOperationException(name);}
    sealed class Capture:P.IGabineteQueryDiagnosticSink {
        public readonly List<string> Lines=new List<string>();public bool Fail;
        public bool TryWrite(string json){if(Fail)throw new IOException("PRIVATE_SENTINEL");Lines.Add(json);return true;}
    }
    sealed class Connections {
        readonly string configuration;
        public bool Closed;public int Opened,Disposed;
        public Connections(string configuration){this.configuration=configuration;}
        public MySqlConnection Open(){
            var c=Closed?new MySqlConnection(new MySqlConnectionStringBuilder{Server="127.0.0.1",Port=1,UserID="doc135_closed_fixture",Pooling=false,ConnectionTimeout=1}.ConnectionString):new MySqlConnection(configuration);
            try{c.Open();Opened++;c.Disposed+=(s,e)=>Disposed++;return c;}catch{c.Dispose();throw;}
        }
    }
    sealed class Cleanup:IDisposable {
        readonly MySqlConnection connection;
        public Cleanup(MySqlConnection connection){this.connection=connection;}
        public void Dispose(){connection.Dispose();throw new IOException("PRIVATE_SENTINEL");}
    }
    sealed class Repository:P.GabineteQueryRepository {
        readonly Connections connections;public string Mode;public string Operation;public int Plans,Calls;
        public Repository(Connections connections):base(connections.Open){this.connections=connections;}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maximum){
            Calls++;
            connections.Closed=Mode=="connection";
            switch(Mode){
                case "timeout":plan.CommandText=Operation=="Suggestions"?"SELECT SLEEP(2) AS sugerencia":"SELECT SLEEP(2) AS ID";plan.TimeoutSeconds=1;break;
                case "unknown":plan.CommandText="SELECT ID FROM "+MissingTable;break;
                case "read":plan.CommandText="SELECT 1 AS ID UNION ALL SELECT 2 AS ID";maximum=1;break;
                case "success":case "dispose":case "connection":plan.CommandText=Operation=="Suggestions"?"SELECT 'FIXTURE_VALUE' AS sugerencia":"SELECT 1 AS ID, 0 AS DBT, 'FIXTURE_VALUE' AS NOMBRE";break;
                default:throw new InvalidOperationException("FIXTURE_MODE");
            }
            plan.Parameters.Clear();
            if(Mode!="connection")Plans++;
            if(Mode=="dispose")return P.GabineteQueryDiagnostics.WithResource<Cleanup,List<Dictionary<string,object>>>(()=>new Cleanup(connections.Open()),c=>base.Read(plan,maximum));
            return base.Read(plan,maximum);
        }
    }
    sealed class Allowed:P.GabineteQueryAuthorizationAdapter {
        public override P.GabineteQueryContext Resolve(int id,string action){
            var columns=new[]{new P.GabineteQueryColumn("ID","int",false,false,true,true),new P.GabineteQueryColumn("DBT","int",false,false,false,true),new P.GabineteQueryColumn("NOMBRE","varchar",true,true,true,true)};
            return new P.GabineteQueryContext(7,1,"fixture_gabinete",columns,columns.Select(c=>new P.class_campos_table_bostra_table{field=c.Name,title=c.Name,visible=true,viisble_sql=1}).ToList());
        }
    }
    sealed class Authorization:P.GabineteQueryAuthorizationAdapter {
        readonly bool denied;
        public Authorization(P.GabineteQueryRepository repository,bool denied):base(repository){this.denied=denied;}
        protected override List<P.CDGabinetesPermitidos> ReadAllowedCabinets(int user,int group){return denied?new List<P.CDGabinetesPermitidos>():new List<P.CDGabinetesPermitidos>{new P.CDGabinetesPermitidos{IdGabinete=1,NombreGabinete=MissingTable}};}
        protected override string ReadCabinetName(int id){return MissingTable;}
        protected override P.stru_permiso_gabinete ReadPermissions(string table,int user,int group){return new P.stru_permiso_gabinete{CONSULTA_IMAGEN=1};}
        protected override void ReadMetadata(int id,ref P.estructura_gabinete[] fields,ref List<P.class_campos_table_bostra_table> columns){fields=new[]{new P.estructura_gabinete{CAMPO="NOMBRE",VISIBLE=1}};columns=new List<P.class_campos_table_bostra_table>{new P.class_campos_table_bostra_table{field="NOMBRE",visible=true,viisble_sql=1}};}
    }
    static P.GabineteQueryRequestDto Request(){return new P.GabineteQueryRequestDto{IdGabinete=1,Termino="PRIVATE_SENTINEL",CampoTexto="NOMBRE"};}
    static P.GabineteQueryService Service(P.GabineteQueryAuthorizationAdapter auth,P.GabineteQueryRepository repo,Capture sink){return new P.GabineteQueryService(auth,repo,()=>Stopwatch.GetTimestamp()*1000.0/Stopwatch.Frequency,sink);}
    sealed class Result {public string Code,Message,Reference,State;public bool Retryable;}
    static Result Invoke(P.GabineteQueryService service,string operation){
        if(operation=="Query"){var r=service.Query(Request());return new Result{Code=r.Error==null?null:r.Error.Codigo,Message=r.Error==null?null:r.Error.MensajeVisible,Reference=r.Correlacion,State=r.Estado,Retryable=r.Error!=null&&r.Error.EsReintentable};}
        var s=service.Suggestions(Request());return new Result{Code=s.Error==null?null:s.Error.Codigo,Message=s.Error==null?null:s.Error.MensajeVisible,Reference=s.Correlacion,State=s.Estado,Retryable=s.Error!=null&&s.Error.EsReintentable};
    }
    static object Event(Capture sink,Result response,string operation,string stage,string code){
        Check(response.State=="Error"&&response.Code==code,"PUBLIC_CODE_"+stage);Check(sink.Lines.Count==1,"ONE_EVENT_"+stage);
        var record=JObject.Parse(sink.Lines[0]);Check((string)record["Reference"]==response.Reference,"REFERENCE_"+stage);
        Check((string)record["Operation"]==operation&&(string)record["Stage"]==stage,"STAGE_"+stage);
        Check((long)record["ElapsedMs"]>=0,"CLOCK_"+stage);Check(!sink.Lines[0].Contains("PRIVATE_SENTINEL")&&!sink.Lines[0].Contains(MissingTable),"PRIVACY_"+stage);
        var catalog=P.GabineteQueryService.PublicError(new P.GabineteQueryException(code));Check(response.Message==catalog.MensajeVisible&&response.Retryable==catalog.EsReintentable,"FULL_PUBLIC_ERROR_"+stage);
        return new {operation,stage,code,referenceMatches=true,messageComplete=true,retryable=response.Retryable,exceptions=record["Exceptions"]};
    }
    static int Main(string[] args){
        if(args.Length!=2)return 2;var previous=HttpContext.Current;var cases=new List<object>();int plans=0,opened=0,disposed=0;
        try {
            var cfg=JObject.Parse(File.ReadAllText(args[0]));Check((string)cfg["host"]=="127.0.0.1"&&(int)cfg["port"]==33135&&(string)cfg["database"]=="doc135_lab","LAB_SCOPE");
            var settings=new MySqlConnectionStringBuilder{Server="127.0.0.1",Port=33135,Database="doc135_lab",UserID=(string)cfg["user"],Password=(string)cfg["password"],Pooling=false,ConnectionTimeout=3};
            // Fail rather than alter an unexpected table bearing the fixture name.
            using(var c=new MySqlConnection(settings.ConnectionString)){c.Open();using(var cmd=new MySqlCommand("SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=@name",c)){cmd.Parameters.AddWithValue("@name",MissingTable);Check(Convert.ToInt32(cmd.ExecuteScalar(),CultureInfo.InvariantCulture)==0,"MISSING_TABLE_FIXTURE");}}
            foreach(string operation in new[]{"Query","Suggestions"}) {
                foreach(string mode in new[]{"timeout","unknown","connection","read","dispose"}) {
                    var connections=new Connections(settings.ConnectionString);var repo=new Repository(connections){Mode=mode,Operation=operation};var sink=new Capture();var service=Service(new Allowed(),repo,sink);var watch=Stopwatch.StartNew();var response=Invoke(service,operation);
                    string stage=mode=="read"?"READ":mode=="dispose"?"DISPOSE":mode=="connection"?"CONNECTION":"EXECUTE",code=mode=="timeout"?"GAB_QUERY_TIMEOUT":mode=="read"?"GAB_QUERY_INVALID_RESPONSE":"GAB_QUERY_UNAVAILABLE";
                    var proof=Event(sink,response,operation,stage,code);
                    if(mode=="timeout"){var e=JObject.Parse(sink.Lines[0]);Check(e["Exceptions"].Any(x=>(string)x["Type"]==typeof(TimeoutException).FullName),"REAL_TIMEOUT_INNER");Check(watch.ElapsedMilliseconds>=500&&watch.ElapsedMilliseconds<20000,"REAL_TIMEOUT_OBSERVED");}
                    if(mode=="unknown"){var e=JObject.Parse(sink.Lines[0]);Check(e["Exceptions"].Any(x=>(int?)x["MySqlNumber"]==1146),"REAL_UNKNOWN_MYSQL_NUMBER");}
                    Check(connections.Opened==connections.Disposed,"ERROR_CONNECTIONS_DISPOSED");Check(repo.Calls==1,"NO_AUTOMATIC_RETRY");int errors=sink.Lines.Count;repo.Mode="success";
                    var recovered=Invoke(service,operation);Check(recovered.State=="Ready"&&recovered.Code==null&&sink.Lines.Count==errors&&repo.Calls==2,"RECOVERY_NO_ERROR_EVENT");Check(connections.Opened==connections.Disposed,"RECOVERY_CONNECTIONS_DISPOSED");
                    cases.Add(new{mode,proof,durationMs=watch.ElapsedMilliseconds,connections=connections.Opened,disposed=connections.Disposed,recovery=true});plans+=repo.Plans;opened+=connections.Opened;disposed+=connections.Disposed;
                }
                foreach(bool denied in new[]{true,false}) {
                    var output=new StringWriter();var http=new HttpContext(new HttpRequest("","http://localhost/",""),new HttpResponse(output));HttpContext.Current=http;
                    SessionStateUtility.AddHttpSessionStateToContext(http,new HttpSessionStateContainer("gab-provider",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false));http.Session["ID_USUARIO_DOCUARCHI"]=7;
                    var connections=new Connections(settings.ConnectionString);var repo=new P.GabineteQueryRepository(connections.Open);var sink=new Capture();var response=Invoke(Service(new Authorization(repo,denied),repo,sink),operation);
                    cases.Add(Event(sink,response,operation,denied?"AUTHORIZE":"METADATA",denied?"GAB_QUERY_FORBIDDEN":"GAB_QUERY_UNAVAILABLE"));Check(connections.Opened==connections.Disposed,"METADATA_CONNECTION_DISPOSED");plans+=denied?0:2;opened+=connections.Opened;disposed+=connections.Disposed;
                }
                var unavailableConnections=new Connections(settings.ConnectionString);var unavailableRepo=new Repository(unavailableConnections){Mode="timeout",Operation=operation};var throwing=new Capture{Fail=true};var unavailable=Invoke(Service(new Allowed(),unavailableRepo,throwing),operation);Check(unavailable.Code=="GAB_QUERY_TIMEOUT"&&unavailable.State=="Error","SINK_FAILURE_KEEP_REAL_TIMEOUT");Check(unavailableConnections.Opened==unavailableConnections.Disposed,"SINK_FAILURE_CONNECTION_DISPOSED");plans+=unavailableRepo.Plans;opened+=unavailableConnections.Opened;disposed+=unavailableConnections.Disposed;
            }
            var result=new{version=1,status="PASS",assertions,cases,sinkFailures=2,fixturePlans=plans,preflightSelects=1,connections=opened,disposed,mutations=0,scope="127.0.0.1:33135/doc135_lab; closed loopback without credentials",limits="authorization uses synthetic identity/permissions; Dispose failure is a controlled wrapper after actual connection disposal; no IIS/browser or performance acceptance"};
            File.WriteAllText(args[1],JsonConvert.SerializeObject(result,Formatting.Indented));Console.WriteLine(JsonConvert.SerializeObject(new{status="PASS",assertions,cases=cases.Count,fixturePlans=plans,connections=opened,disposed}));return 0;
        }catch(Exception ex){File.WriteAllText(args[1],JsonConvert.SerializeObject(new{status="FAIL",assertions,errorType=ex.GetType().Name,completedCases=cases.Count}));Console.Error.WriteLine("GAB_PROVIDER_FAILED "+ex.GetType().Name);return 1;}
        finally {HttpContext.Current=previous;}
    }
}
