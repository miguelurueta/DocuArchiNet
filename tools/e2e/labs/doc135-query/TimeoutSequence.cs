using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using MySql.Data.MySqlClient;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using P=GestionDocumental_Docuarchi.net;

class TimeoutSequence {
 sealed class Auth:P.GabineteQueryAuthorizationAdapter {
  public P.GabineteQueryContext Context;
  public override P.GabineteQueryContext Resolve(int id,string action){if(id!=1)throw new P.GabineteQueryException("GAB_QUERY_FORBIDDEN");return Context;}
 }
 static readonly object gate=new object();
 static readonly List<int> owned=new List<int>();
 static readonly List<object> samples=new List<object>();
 static readonly List<object> outcomes=new List<object>();
 static readonly List<object> plans=new List<object>();
 static readonly Stopwatch watch=Stopwatch.StartNew();
 static string phase="start";
 static int stopped;
 static Func<MySqlConnection> statusFactory;
 static Dictionary<string,long> Status(){
  var values=new Dictionary<string,long>();
  using(var c=statusFactory())using(var cmd=new MySqlCommand("SHOW GLOBAL STATUS WHERE Variable_name IN ('Key_reads','Key_read_requests','Created_tmp_disk_tables','Created_tmp_tables','Sort_merge_passes')",c))using(var r=cmd.ExecuteReader())while(r.Read())values[r.GetString(0)]=Convert.ToInt64(r.GetString(1));
  return values;
 }
 sealed class Repo:P.GabineteQueryRepository {
  readonly Func<MySqlConnection> factory;
  public Repo(Func<MySqlConnection> factory):base(factory){this.factory=factory;}
  public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maxRows){
   var rows=new List<Dictionary<string,object>>();
   using(var c=factory())using(var cmd=P.GabineteQueryRepository.CreateCommand(plan,c)){
    cmd.CommandText="EXPLAIN "+cmd.CommandText;
    using(var reader=cmd.ExecuteReader())while(reader.Read()){var row=new Dictionary<string,object>();foreach(var key in new[]{"select_type","table","type","key","rows","Extra"})row[key]=reader[key]==DBNull.Value?null:reader[key];rows.Add(row);}
   }
   plans.Add(new{phase,rows});
   return base.Read(plan,maxRows);
  }
 }
 static P.GabineteQueryContext Context(P.GabineteQueryRepository repo){
  var physical=repo.ReadPhysicalColumns("mercantil");var list=new List<P.GabineteQueryColumn>();
  foreach(var field in new[]{"ID","DBT","MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA","DATE1"}){
   var c=physical[field];bool searchable=new[]{"MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA"}.Contains(field);
   list.Add(new P.GabineteQueryColumn(field,c.DataType,searchable,c.Nullable,true,true,c.MaximumLength,false,c.PhysicalColumnType,c.HasFullLeadingIndex,c.TextOrderMatchesConnection));
  }
  return new P.GabineteQueryContext(7,1,"mercantil",list,new List<P.class_campos_table_bostra_table>());
 }
 static void Poll(string connectionString){
  using(var c=new MySqlConnection(connectionString)){c.Open();
   while(Volatile.Read(ref stopped)==0){
    try{
     using(var cmd=new MySqlCommand("SHOW PROCESSLIST",c)){cmd.CommandTimeout=2;
      using(var reader=cmd.ExecuteReader())while(reader.Read()){
       int id=Convert.ToInt32(reader["Id"]);bool mine;lock(gate)mine=owned.Contains(id);
       if(mine){var sql=reader["Info"]==DBNull.Value?"":Convert.ToString(reader["Info"]);var tag=sql.Contains("CAST(c.candidate_value AS CHAR)")?"numeric":sql.Contains("AS hits")?"all":sql.Contains("8191")?"window":sql.Length==0?"idle":"other";lock(gate)samples.Add(new{atMs=watch.Elapsed.TotalMilliseconds,phase,thread=id,tag,command=Convert.ToString(reader["Command"]),seconds=Convert.ToInt32(reader["Time"]),state=reader["State"]==DBNull.Value?null:Convert.ToString(reader["State"])});}
      }
     }
    }catch(Exception ex){lock(gate)samples.Add(new{atMs=watch.Elapsed.TotalMilliseconds,phase,monitorError=ex.GetType().Name});}
    Thread.Sleep(200);
   }
  }
 }
 static void Run(P.GabineteQueryService service,bool pool,string name,bool all){
  phase=(pool?"pooled":"unpooled")+"-"+name;var before=Status();var elapsed=Stopwatch.StartNew();
  string state,error;int count;
  if(all){var r=service.Query(new P.GabineteQueryRequestDto{IdGabinete=1,Termino="9913"});state=r.Estado;error=r.Error==null?null:r.Error.Codigo;count=r.Filas.Count;}
  else{var r=service.Suggestions(new P.GabineteQueryRequestDto{IdGabinete=1,Termino="9913",CampoTexto="MATRICULA"});state=r.Estado;error=r.Error==null?null:r.Error.Codigo;count=r.Sugerencias.Count;}
  var ms=elapsed.Elapsed.TotalMilliseconds;var after=Status();var delta=after.ToDictionary(x=>x.Key,x=>x.Value-before[x.Key]);
  var result=new{phase,atMs=watch.Elapsed.TotalMilliseconds,elapsedMs=ms,state,error,count,globalStatusDelta=delta};outcomes.Add(result);Console.WriteLine(JsonConvert.SerializeObject(result));
 }
 public static int Main(string[] args){try{
  var cfg=JObject.Parse(File.ReadAllText(args[0]));if((string)cfg["host"]!="127.0.0.1"||(int)cfg["port"]!=33135||(string)cfg["database"]!="doc135_lab")throw new Exception("Local lab required");
  var b=new MySqlConnectionStringBuilder{Server="127.0.0.1",Port=33135,Database="doc135_lab",UserID=(string)cfg["user"],Password=(string)cfg["password"],SslMode=MySqlSslMode.None,CharacterSet="utf8",ConnectionTimeout=5,Pooling=false};
  string statusConnection=b.ConnectionString;statusFactory=()=>{var c=new MySqlConnection(statusConnection);c.Open();return c;};
  var poll=Task.Run(()=>Poll(b.ConnectionString));
  try{
   foreach(bool pooling in args.Length>2?new[]{true}:new[]{true,false}){
    b.Pooling=pooling;string connectionString=b.ConnectionString;
    var repo=new Repo(()=>{var c=new MySqlConnection(connectionString);c.Open();lock(gate)owned.Add(c.ServerThread);return c;});
    var context=Context(repo);var service=new P.GabineteQueryService(new Auth{Context=context},repo);
    Run(service,pooling,"numeric-before",false);
    Run(service,pooling,"all",true);
    Run(service,pooling,"numeric-after-1",false);
    Run(service,pooling,"numeric-after-2",false);
    phase=(pooling?"pooled":"unpooled")+"-observe-after";Thread.Sleep(2000);
   }
  }finally{Volatile.Write(ref stopped,1);poll.Wait(5000);}
  File.WriteAllText(args[1],JsonConvert.SerializeObject(new{scope="Synthetic loopback Docker, pre-resolved authorization; monitor records only owned process IDs and fixed SQL tags, never SQL text; timings include EXPLAIN overhead, global counters require an otherwise idle lab",outcomes,plans,samples},Formatting.Indented));return 0;
 }catch(Exception ex){Console.Error.WriteLine("TIMEOUT_SEQUENCE_FAILED "+ex.GetType().Name);return 1;}}
}
