using System;using System.Collections.Concurrent;using System.Collections.Generic;using System.IO;using System.Linq;using System.Web;using System.Web.Services;using System.Web.Script.Services;using Newtonsoft.Json.Linq;using P=GestionDocumental_Docuarchi.net;
[ScriptService]
public class ReadFixture:WebService {
 static readonly ConcurrentDictionary<string,Dictionary<string,object>> snapshots=new ConcurrentDictionary<string,Dictionary<string,object>>();
 Dictionary<string,object> Snapshot(){return Session.Keys.Cast<string>().ToDictionary(k=>k,k=>Session[k]);}
 [WebMethod(EnableSession=true)] public object Init(string profile){
  int user,group;
  switch(profile){case "A":user=9100135;group=9100135;break;case "B":user=9100136;group=9100136;break;case "C":user=9100137;group=0;break;case "D":user=9100138;group=9100138;break;default:throw new InvalidOperationException();}
  var cfg=JObject.Parse(File.ReadAllText(System.Configuration.ConfigurationManager.AppSettings["Doc135LabReader"]));
  if((string)cfg["host"]!="127.0.0.1"||(int)cfg["port"]!=33135||(string)cfg["database"]!="doc135_lab")throw new InvalidOperationException();
  Session["ID_USUARIO_DOCUARCHI"]=user;Session["DA_gruposusu"]=group;
  foreach(string prefix in new[]{"DA_","RA_"}){
   Session[prefix+"TYPE_DBMS_MODULO"]="mysql";Session[prefix+"DB_NAME_MODULO"]="doc135_lab";
   // The legacy connector embeds this trusted fixture value in its connection string.
   Session[prefix+"IP_SERVER_MODULO"]="127.0.0.1;Port=33135";
   Session[prefix+"USER_DBMS_MODULO"]=(string)cfg["user"];Session[prefix+"PASW_DBMS_MODULO"]=(string)cfg["password"];
   Session[prefix+"ACTIVA_POOL_DBMS"]="0";Session[prefix+"NUMERO_DBMS_CONEX"]="5";
  }
  snapshots[Session.SessionID]=Snapshot();return new{Ready=true,Scope="synthetic-auth-metadata"};
 }
 [WebMethod(EnableSession=true)] public object Audit(){
  Dictionary<string,object> before;var now=Snapshot();bool unchanged=snapshots.TryGetValue(Session.SessionID,out before)&&before.Count==now.Count&&before.All(p=>now.ContainsKey(p.Key)&&Equals(now[p.Key],p.Value));
  return new{Unchanged=unchanged};
 }
 [WebMethod(EnableSession=true)] public object Expire(){Session.Abandon();return new{Expired=true};}
 [WebMethod(EnableSession=true)] public object Hold(){
  Session["Doc135TransientWriter"]=true;
  try{File.WriteAllText(Path.Combine(System.Configuration.ConfigurationManager.AppSettings["Doc135LabOutput"],"writer-entered"),"ready");System.Threading.Thread.Sleep(800);return new{Done=true};}
  finally{Session.Remove("Doc135TransientWriter");}
 }
}
[ScriptService]
public class LegacyReadFixture:WebService {
 [WebMethod(EnableSession=true)] public object ExpiredCursor(P.GabineteQueryRequestDto request){
  var context=new P.GabineteQueryAuthorizationAdapter().Resolve(request.IdGabinete,"Read");
  var normalized=new P.GabineteQuerySqlBuilder().Normalize(request,context);
  var protector=new P.GabineteQueryCursorProtector();
  return new{Cursor=protector.Protect(new P.GabineteQueryCursorData{Huella=protector.Fingerprint(normalized,context),UltimoId=50,UltimoValor="50",ExpiraUtc=DateTime.UtcNow.AddMinutes(-1)})};
 }
 [WebMethod(EnableSession=true)] public P.GabineteQueryResponseDto FaultQuery(P.GabineteQueryRequestDto request,string fault){
  if(fault!="timeout"&&fault!="missing-table")throw new InvalidOperationException("FIXED_FAULT_REQUIRED");
  return new P.GabineteQueryService(new P.GabineteQueryAuthorizationAdapter(),new FixedReadFault(fault)).Query(request);
 }
 private class FixedReadFault:P.GabineteQueryRepository {
  readonly string fault;public FixedReadFault(string value){fault=value;}
  public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan ignored,int maximumRows){
   return base.Read(new P.GabineteQueryPlan{CommandText=fault=="timeout"?"SELECT SLEEP(2) AS ID":"SELECT ID FROM doc135_gab_missing_fixture",TimeoutSeconds=1},1);
  }
 }

 [WebMethod(EnableSession=true)] public object OldList(List<P.CDParamenterGabinete> Parameter){return new P.WebServiceDocuarchi().ServiceConsultaGabinete(Parameter);}

 [WebMethod(EnableSession=true)] public P.GabineteQueryResponseDto ServiceConsultaGabinetePaginada(P.GabineteQueryRequestDto request){return new P.WebServiceDocuarchi().ServiceConsultaGabinetePaginada(request);}
 [WebMethod(EnableSession=true)] public P.GabineteSuggestionsResponseDto ServiceAutoCompleteGabinetePaginado(P.GabineteQueryRequestDto request){return new P.WebServiceDocuarchi().ServiceAutoCompleteGabinetePaginado(request);}
}
