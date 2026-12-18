using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Web;
using System.Web.Services;
using System.Web.Script.Services;
using MySql.Data.MySqlClient;
using Newtonsoft.Json.Linq;
using P=GestionDocumental_Docuarchi.net;

[ScriptService]
public class LabService:WebService {
 sealed class Auth:P.GabineteQueryAuthorizationAdapter {
  readonly P.GabineteQueryContext context;
  public Auth(P.GabineteQueryContext context){this.context=context;}
  public override P.GabineteQueryContext Resolve(int id,string action){if(id!=1)throw new P.GabineteQueryException("GAB_QUERY_FORBIDDEN");return context;}
 }
 static MySqlConnection Open(){
  string settings=System.Configuration.ConfigurationManager.AppSettings["Doc135LabReader"];
  var j=JObject.Parse(File.ReadAllText(settings));
  if((string)j["host"]!="127.0.0.1"||(int)j["port"]!=33135||(string)j["database"]!="doc135_lab")throw new InvalidOperationException();
  var b=new MySqlConnectionStringBuilder{Server="127.0.0.1",Port=33135,Database="doc135_lab",UserID=(string)j["user"],Password=(string)j["password"],SslMode=MySqlSslMode.None,CharacterSet="utf8",ConnectionTimeout=5};
  var c=new MySqlConnection(b.ConnectionString);c.Open();return c;
 }
 static P.GabineteQueryContext CreateContext(){
  var physical=new P.GabineteQueryRepository(Open).ReadPhysicalColumns("mercantil");var list=new List<P.GabineteQueryColumn>();
  foreach(string field in new[]{"ID","DBT","MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA","DATE1"}){
   var c=physical[field];bool searchable=field=="MATRICULA"||field=="RAZONSOCIAL"||field=="NITCEDULA"||field=="RECIBOCAJA";
   list.Add(new P.GabineteQueryColumn(field,c.DataType,searchable,c.Nullable,true,true,c.MaximumLength,false,c.PhysicalColumnType,c.HasFullLeadingIndex,c.TextOrderMatchesConnection));
  }
  return new P.GabineteQueryContext(7,1,"mercantil",list,new List<P.class_campos_table_bostra_table>());
 }
 static readonly Lazy<P.GabineteQueryContext> fixture=new Lazy<P.GabineteQueryContext>(CreateContext);
 void Guard(){if(!Equals(Session["Doc135Fixture"],"synthetic-only"))throw new InvalidOperationException();}
 [WebMethod(EnableSession=true)]
 public object Init(){Session["Doc135Fixture"]="synthetic-only";var c=fixture.Value;return new{Fixture="synthetic-only",Ready=c!=null};}
 [WebMethod(EnableSession=true)]
 public object Delay(int milliseconds){
  Guard();if(milliseconds!=800)throw new InvalidOperationException();long start=DateTime.UtcNow.Ticks;var timer=Stopwatch.StartNew();
  using(var c=Open())using(var cmd=new MySqlCommand("SELECT SLEEP(@delay)",c)){cmd.CommandTimeout=3;cmd.Parameters.AddWithValue("@delay",milliseconds/1000.0);cmd.ExecuteScalar();}
  return new{State="Ready",ServiceMs=timer.Elapsed.TotalMilliseconds,StartTicks=start,EndTicks=DateTime.UtcNow.Ticks};
 }
 [WebMethod(EnableSession=true)]
 public object QueryAll(){return Execute(true);}
 [WebMethod(EnableSession=true)]
 public object Suggest(){return Execute(false);}
 object Execute(bool all){
  Guard();long start=DateTime.UtcNow.Ticks;var timer=Stopwatch.StartNew();var service=new P.GabineteQueryService(new Auth(fixture.Value),new P.GabineteQueryRepository(Open));
  if(all){var r=service.Query(new P.GabineteQueryRequestDto{IdGabinete=1,Termino="9913"});return new{State=r.Estado,Error=r.Error==null?null:r.Error.Codigo,Count=r.Filas.Count,ServiceMs=timer.Elapsed.TotalMilliseconds,StartTicks=start,EndTicks=DateTime.UtcNow.Ticks};}
  else{var r=service.Suggestions(new P.GabineteQueryRequestDto{IdGabinete=1,Termino="9913",CampoTexto="MATRICULA"});return new{State=r.Estado,Error=r.Error==null?null:r.Error.Codigo,Count=r.Sugerencias.Count,ServiceMs=timer.Elapsed.TotalMilliseconds,StartTicks=start,EndTicks=DateTime.UtcNow.Ticks};}
 }
}
