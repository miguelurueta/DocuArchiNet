using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Web;
using Newtonsoft.Json.Linq;

public static class Doc132ReceptionConfirmationTests {
 static readonly Type Binding=typeof(PerfilImportacionJson).Assembly.GetType("Doc132ReceptionConfirmationBinding",true);
 static void Check(bool ok,string code){if(!ok)throw new Exception(code);}
 static object Call(string name,params object[] args){try{return Binding.GetMethod(name,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,args);}catch(TargetInvocationException e){throw e.InnerException;}}
 static ComandoAlmacenamientoCarpetas Command(JObject s,string file="5157",string lot="71",string user="141"){
  var c=new ContextoImportacionCarpetas{UsuarioRef=user,AmbitoRef="2",NivelRef="7"};
  var r=new RaizImportacionCarpetas{RaizId="94",NombreOriginal=(string)s["rootName"],ClienteRaizId="r1"};
  var a=new ArchivoImportacionCarpetas{ArchivoId=file,NombreOriginal=(string)s["fileNames"][0],ClienteArchivoId="a1",ContenidoHash=(string)s["contentSha256"],BytesRecibidos=(string)s["bytes"],BytesPrevistos=(string)s["bytes"],ValoresEfectivos=new List<ValorReglaPerfilImportacion>{new ValorReglaPerfilImportacion{DestinoTipo="TIPOLOGIA",Valor="225"}}};
  var snapshot=new SnapshotPerfilImportacionOperativa{PerfilId="35",VersionId="56",Configuracion=new ConfiguracionPerfilImportacion()};
  var attempt=new IntentoImportacionCarpetas{IntentoId="9001",LoteId=lot,Estado="RESERVADO",EjecutorRef="WEB_DOCUMENTO"};
  return (ComandoAlmacenamientoCarpetas)typeof(ComandoAlmacenamientoCarpetas).GetConstructors(BindingFlags.NonPublic|BindingFlags.Instance).Single().Invoke(new object[]{c,r,a,snapshot,attempt,false});
 }
 static void Reject(Action action){bool rejected=false;try{action();}catch(InvalidOperationException){rejected=true;}Check(rejected,"incompatible command accepted");}
 public static int Main(string[] args){try{
  var s=JObject.Parse(File.ReadAllText(args[0]));var dir=args[1];var c=Command(s);int realCalls=0;
  HttpContext.Current=new HttpContext(new HttpRequest("","http://localhost/", ""),new HttpResponse(new StringWriter()));
  Check((bool)Call("Verificar",c,new Func<bool>(()=>{realCalls++;return true;})),"unbound verifier changed");
  Reject(()=>Call("Abrir",Command(s,file:"5158"),(uint)4));Reject(()=>Call("Abrir",Command(s,lot:"70"),(uint)4));Reject(()=>Call("Abrir",Command(s,user:"142"),(uint)4));
  Check(!File.Exists(Path.Combine(dir,"fault.claim")),"rejected scope claimed");
  using(var active=(IDisposable)Call("Abrir",c,(uint)4)){
   Check(File.Exists(Path.Combine(dir,"fault.claim")),"claim not durable before writer");
   Check(!(bool)Call("Verificar",c,new Func<bool>(()=>{realCalls++;return true;})),"confirmation not withheld");
   Reject(()=>Call("Verificar",c,new Func<bool>(()=>{realCalls++;return true;})));
   Check(realCalls==2,"verifier repeated");
  }
  var proof=JObject.Parse(File.ReadAllText(Path.Combine(dir,"fault-result.json")));
  Check((string)proof["loteId"]=="71"&&(string)proof["archivoId"]=="5157"&&(int)proof["confirmacion"]["callbacks"]==1&&(bool)proof["confirmacion"]["verificada"]&&(int)proof["confirmacion"]["retenidas"]==1&&(bool)proof["confirmacion"]["cerrado"]&&!(bool)proof["confirmacion"]["ocupado"],"proof invalid");
  Check((bool)Call("Verificar",c,new Func<bool>(()=>{realCalls++;return true;})),"scope leaked after dispose");
  bool consumed=false;try{Call("Abrir",c,(uint)4);}catch(IOException){consumed=true;}Check(consumed,"window rearmed");
  Console.WriteLine("DOC132 confirmation binding: scope, durable claim, real verifier, single withholding, cleanup and no replay PASS; zero HTTP/SQL/writer");return 0;
 }catch(Exception e){Console.Error.WriteLine(e);return 1;}}
}
