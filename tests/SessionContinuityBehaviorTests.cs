using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Security.Principal;
using System.Web;
using System.Web.SessionState;
using P=GestionDocumental_Docuarchi.net;
internal static class SessionContinuityBehaviorTests {
 static int assertions;
 static void Check(bool condition,string name){assertions++;if(!condition)throw new Exception(name);}
 sealed class Session:HttpSessionStateBase { public Dictionary<string,object> Values=new Dictionary<string,object>();public override object this[string name]{get {object value;return Values.TryGetValue(name,out value)?value:null;}set{Values[name]=value;}} }
 sealed class Context:HttpContextBase {public Session State=new Session();public IPrincipal Principal=new GenericPrincipal(new GenericIdentity("fixture","fixture"),new string[0]);public override HttpSessionStateBase Session{get{return State;}}public override IPrincipal User{get{return Principal;}set{Principal=value;}}}
 static void Identity(){
  foreach(string key in new[]{"GA_IDUSUARIOGESTION","ID_USUARIO_DOCUARCHI","Id_Usuario_Workflow","RA_ID_USUARIO"}){
   foreach(object id in new object[]{1,10L,"25"}){var c=new Context();c.State[key]=id;Check(P.SessionContinuityService.IsActive(c),"positive module identity "+key);}
   foreach(object id in new object[]{null,"",0,-1,"abc"}){var c=new Context();c.State[key]=id;Check(!P.SessionContinuityService.IsActive(c),"invalid identity "+key);}
  }
  var missing=new Context();Check(!P.SessionContinuityService.IsActive(missing),"empty context");Check(!P.SessionContinuityService.IsActive(null),"null context");
  missing.State["Id_Usuario_Workflow"]=1;missing.Principal=new GenericPrincipal(new GenericIdentity(""),new string[0]);Check(!P.SessionContinuityService.IsActive(missing),"anonymous identity");
  var pending=new Context();pending.State["Id_Usuario_Workflow"]=1;pending.State["LOGIN_SECOND_FACTOR_PENDING_V1"]=new object();Check(!P.SessionContinuityService.IsActive(pending),"pending 2FA never grants session");
 }
 static HttpContext Request(bool authenticated){var c=new HttpContext(new HttpRequest("","http://fixture.invalid/Gestor/workflow/refresh_session.ashx",""),new HttpResponse(new StringWriter()));c.User=new GenericPrincipal(new GenericIdentity(authenticated?"fixture":"",authenticated?"fixture":""),new string[0]);SessionStateUtility.AddHttpSessionStateToContext(c,new HttpSessionStateContainer("fixture",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false));HttpContext.Current=c;return c;}
 static void Handler(){var c=Request(true);c.Session["Id_Usuario_Workflow"]=1;new P.refresh_session().ProcessRequest(c);Check(c.Response.StatusCode==200,"workflow-only heartbeat");c=Request(false);new P.refresh_session().ProcessRequest(c);Check(c.Response.StatusCode==401&&c.Response.SuppressFormsAuthenticationRedirect,"anonymous heartbeat JSON rejection");}
 static void Set(object target,string name,object value){var p=target.GetType().GetProperty(name);if(p!=null&&p.CanWrite)p.SetValue(target,Convert.ChangeType(value,p.PropertyType),null);}
 static object Read(object target,string name){return target.GetType().GetProperty(name).GetValue(target,null);}
 static void Sii(){foreach(bool partial in new[]{false,true})foreach(string name in new[]{"ResolveCapabilities","QueryItems","GetPreview","PreflightImport","CreateImportIntent","ExecuteImportIntent","GetImportIntent","ReconcileImportIntent"}){
  var c=Request(partial);if(partial)c.Session["Id_Usuario_Workflow"]=1;var method=typeof(P.WebServiceImportarServicioWebModern).GetMethod(name);var request=Activator.CreateInstance(method.GetParameters()[0].ParameterType);
  Set(request,"SchemaVersion","1.0");Set(request,"TaskId",5);Set(request,"ProviderId","INTEGRACIONSII");Set(request,"OperationId","fixture-operation");Set(request,"CorrelationId","fixture-correlation");Set(request,"IntentId",new string('a',32));Set(request,"ExternalKey","fixture");
  object response=method.Invoke(new P.WebServiceImportarServicioWebModern(),new[]{request});var error=(P.ErrorImportacionServicioDto)Read(response,"Error");
  if(partial){Check(error!=null&&error.Codigo=="SESSION_WORKFLOW_GROUP_UNAVAILABLE",name+" keeps partial context diagnosis");Check(c.Response.StatusCode!=401,name+" context failure is not logout");Check(P.SessionContinuityService.IsActive(new HttpContextWrapper(c)),name+" general identity remains valid");}
  else{Check(error!=null&&error.Codigo==P.SessionContinuityService.AuthenticationRequired,name+" rejects before composition");Check(c.Response.StatusCode==401&&c.Response.SuppressFormsAuthenticationRedirect,name+" HTTP 401 JSON");Check(!String.IsNullOrWhiteSpace(error.Significado),name+" meaning preserved");Check(error.ReferenciaTrazabilidad=="fixture-correlation",name+" trace preserved");}
  if(name=="ExecuteImportIntent"||name=="GetImportIntent"||name=="ReconcileImportIntent")Check((string)Read(response,"IntentId")==new string('a',32),name+" intent preserved");
 }}
 public static int Main(){try{Identity();Handler();Sii();Console.WriteLine("DOC137_SESSION_BEHAVIOR_PASS assertions="+assertions);return 0;}catch(Exception ex){Console.Error.WriteLine(ex.ToString());return 1;}finally{HttpContext.Current=null;}}
}
