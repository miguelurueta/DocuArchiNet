using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using MySql.Data.MySqlClient;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using P=GestionDocumental_Docuarchi.net;

internal static class SuggestionPrefixMeasurement {
 sealed class Auth:P.GabineteQueryAuthorizationAdapter {public P.GabineteQueryContext Context;public override P.GabineteQueryContext Resolve(int id,string action){if(id!=1)throw new P.GabineteQueryException("GAB_QUERY_FORBIDDEN");return Context;}}
 sealed class Repo:P.GabineteQueryRepository {public List<P.GabineteQueryPlan> Plans=new List<P.GabineteQueryPlan>();public Repo(Func<MySqlConnection> f):base(f){}public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan p,int max){Plans.Add(p);return base.Read(p,max);}}
 static void Require(bool value,string code){if(!value)throw new Exception(code);}
 static string HashBytes(byte[] bytes){using(var h=SHA256.Create())return BitConverter.ToString(h.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();}
 static string Hash(string s){return HashBytes(System.Text.Encoding.UTF8.GetBytes(s));}
 static P.GabineteQueryContext Context(Repo r,string table){var physical=r.ReadPhysicalColumns(table);return new P.GabineteQueryContext(7,1,table,new[]{"ID","DBT","MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA"}.Select(name=>{var c=physical[name];return new P.GabineteQueryColumn(name,c.DataType,name!="ID"&&name!="DBT",c.Nullable,true,true,c.MaximumLength,false,c.PhysicalColumnType,c.HasFullLeadingIndex,c.TextOrderMatchesConnection);}),new List<P.class_campos_table_bostra_table>());}
 static string[] Reference(Func<MySqlConnection> f,string table,string field,string term,string mode){
  var text=field!="MATRICULA";var formatted="CAST(`"+field+"` AS CHAR)";var target=text&&mode!="Contiene"?"`"+field+"`":formatted;var projection=text&&mode!="Contiene"?target:formatted;
  var escaped=term.Replace("!","!!").Replace("%","!%").Replace("_","!_");var value=mode=="Exacto"?term:mode=="Prefijo"?escaped+"%":"%"+escaped+"%";
  using(var c=f())using(var cmd=c.CreateCommand()){
   cmd.CommandTimeout=10;cmd.CommandText="SELECT DISTINCT "+projection+" AS sugerencia FROM `"+table+"` WHERE DBT<=1 AND "+target+(mode=="Exacto"?" = @term":" LIKE @term ESCAPE '!'")+" ORDER BY sugerencia LIMIT 15";cmd.Parameters.Add("@term",MySqlDbType.VarChar).Value=value;
   var rows=new List<string>();using(var reader=cmd.ExecuteReader())while(reader.Read())rows.Add(reader.GetString(0));return rows.ToArray();
  }
 }
 public static int Main(string[] args){try{
  Require(args.Length==2,"ARGS");var cfg=JObject.Parse(File.ReadAllText(args[0]));Require((string)cfg["host"]=="127.0.0.1"&&(int)cfg["port"]==33135&&(string)cfg["database"]=="doc135_lab"&&(string)cfg["user"]=="doc135_reader","LAB_SCOPE");
  var settings=new MySqlConnectionStringBuilder{Server="127.0.0.1",Port=33135,Database="doc135_lab",UserID=(string)cfg["user"],Password=(string)cfg["password"],CharacterSet="utf8",SslMode=MySqlSslMode.None,ConnectionTimeout=5};Func<MySqlConnection> factory=()=>{var c=new MySqlConnection(settings.ConnectionString);c.Open();return c;};
  using(var c=factory())using(var cmd=c.CreateCommand()){cmd.CommandText="SELECT VERSION(),COUNT(*) FROM mercantil";cmd.CommandTimeout=10;using(var r=cmd.ExecuteReader()){Require(r.Read()&&r.GetString(0)=="5.7.44"&&r.GetInt64(1)==7100000,"DATASET");}}
  int oracles=0;var samples=new List<object>();var auth=new Auth();var repo=new Repo(factory);var service=new P.GabineteQueryService(auth,repo);
  foreach(var table in new[]{"doc135_contains_ci","doc135_contains_bin"}){
   auth.Context=Context(repo,table);
   foreach(var field in new[]{"RAZONSOCIAL","MATRICULA","NITCEDULA"})foreach(var term in new[]{"needle","NËED","NEEDLE","1000","0000","-123","2147","O'HARA","%_!!","NONE_DOC135","１２３４","100%_!"})foreach(var mode in new[]{"Contiene","Prefijo","Exacto"}){
    var expected=Reference(factory,table,field,term,mode);var r=service.Suggestions(new P.GabineteQueryRequestDto{IdGabinete=1,CampoTexto=field,Termino=term,ModoTexto=mode});Require(r.Error==null&&expected.SequenceEqual(r.Sugerencias),"ORACLE_"+table+"_"+field+"_"+mode+"_"+oracles);oracles++;
   }
  }
  auth.Context=Context(repo,"mercantil");
  foreach(var item in new[]{new[]{"text_common","RAZONSOCIAL","COMPAÑÍA"},new[]{"text_none","RAZONSOCIAL","contaso"},new[]{"text_middle","RAZONSOCIAL","1699993"},new[]{"nit_common","NITCEDULA","0000"},new[]{"nit_none","NITCEDULA","900499171"},new[]{"number_rare","MATRICULA","9913"},new[]{"number_common","MATRICULA","5103"},new[]{"number_noncanonical","MATRICULA","0000"}}){
   string digest=null;for(int round=0;round<3;round++){
    repo.Plans.Clear();var watch=Stopwatch.StartNew();var r=service.Suggestions(new P.GabineteQueryRequestDto{IdGabinete=1,CampoTexto=item[1],Termino=item[2],ModoTexto="Prefijo"});watch.Stop();var current=Hash(JsonConvert.SerializeObject(r.Sugerencias));
    var plans=new List<object>();if(round==0)using(var c=factory())using(var cmd=P.GabineteQueryRepository.CreateCommand(repo.Plans[0],c)){cmd.CommandText="EXPLAIN "+cmd.CommandText;using(var rd=cmd.ExecuteReader())while(rd.Read())plans.Add(new{table=rd["table"],type=rd["type"],key=rd["key"],rows=rd["rows"],extra=rd["Extra"]});}
    samples.Add(new{label=item[0],round,elapsedMs=watch.Elapsed.TotalMilliseconds,state=r.Estado,error=r.Error==null?null:r.Error.Codigo,count=r.Sugerencias.Count,digest=current,plans});File.WriteAllText(args[1],JsonConvert.SerializeObject(new{status=r.Error==null?"RUNNING":"FAIL",oracles,samples,assemblySha256=HashBytes(File.ReadAllBytes(typeof(P.GabineteQueryService).Assembly.Location))},Formatting.Indented));Require(r.Error==null&&repo.Plans.Count==1,"PREFIX_CASE_"+item[0]);Require(digest==null||digest==current,"UNSTABLE_"+item[0]);digest=current;Console.WriteLine(JsonConvert.SerializeObject(new{label=item[0],round,elapsedMs=watch.Elapsed.TotalMilliseconds,state=r.Estado,count=r.Sugerencias.Count}));
   }
  }
  File.WriteAllText(args[1],JsonConvert.SerializeObject(new{status="PASS",oracles,samples,assemblySha256=HashBytes(File.ReadAllBytes(typeof(P.GabineteQueryService).Assembly.Location)),scope="Compiled product Service/Builder/Repository; fixed authorization, pre-resolved physical metadata, existing synthetic Docker; no IIS/login/concurrency/production SLA"},Formatting.Indented));Console.WriteLine("PREFIX_MEASUREMENT_PASS oracles="+oracles+" samples="+samples.Count);return 0;
 }catch(Exception e){Console.Error.WriteLine("PREFIX_MEASUREMENT_FAILED "+e.Message);return 1;}}
}
