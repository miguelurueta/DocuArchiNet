using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using Newtonsoft.Json.Linq;

// Scope/claim reales del helper renderizado; no invoca HTTP, SQL o escritor.
public static class Doc132ReceptionBindingTests {
    static readonly Type Binding=typeof(PerfilImportacionJson).Assembly.GetType("Doc132ReceptionAckBinding",true);
    static void Check(bool value,string code){if(!value)throw new Exception(code);}
    static object Open(ComandoAlmacenamientoCarpetas c){try{return Binding.GetMethod("Abrir",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{c,(uint)4});}catch(TargetInvocationException e){throw e.InnerException;}}
    static ComandoAlmacenamientoCarpetas Command(string root,string name,string hash,string bytes,string user="141",string lot="71",string file="5157",string version="56"){
        var context=new ContextoImportacionCarpetas{UsuarioRef=user,AmbitoRef="2",NivelRef="7"};
        var r=new RaizImportacionCarpetas{NombreOriginal=root,ClienteRaizId="r1"};
        var a=new ArchivoImportacionCarpetas{ArchivoId=file,NombreOriginal=name,ClienteArchivoId="a1",ContenidoHash=hash,BytesRecibidos=bytes,BytesPrevistos=bytes,ValoresEfectivos=new List<ValorReglaPerfilImportacion>{new ValorReglaPerfilImportacion{DestinoTipo="TIPOLOGIA",Valor="225"}}};
        var s=new SnapshotPerfilImportacionOperativa{PerfilId="35",VersionId=version,Configuracion=new ConfiguracionPerfilImportacion()};
        var i=new IntentoImportacionCarpetas{IntentoId="8018",LoteId=lot,Estado="RESERVADO",EjecutorRef="WEB_DOCUMENTO"};
        return (ComandoAlmacenamientoCarpetas)typeof(ComandoAlmacenamientoCarpetas).GetConstructors(BindingFlags.NonPublic|BindingFlags.Instance).Single().Invoke(new object[]{context,r,a,s,i,false});
    }
    static void Reject(Action action){bool rejected=false;try{action();}catch(InvalidOperationException){rejected=true;}Check(rejected,"scope accepted incompatible command");}
    public static int Main(string[] args){try{
        var s=JObject.Parse(File.ReadAllText(args[0]));string root=(string)s["rootName"],name=(string)s["fileNames"][0],hash=(string)s["contentSha256"],bytes=(string)s["bytes"],dir=args[1];
        Check(Open(Command(root+"other",name,hash,bytes))==null&&Open(Command(root,name+"other",hash,bytes))==null,"unrelated operation instrumented");
        Reject(()=>Open(Command(root,name,hash,bytes,user:"142")));Reject(()=>Open(Command(root,name,hash,bytes,version:"55")));Reject(()=>Open(Command(root,name,hash,bytes,lot:"70")));Reject(()=>Open(Command(root,name,hash,bytes,file:"4134")));Reject(()=>Open(Command(root,name,new string('b',64),bytes)));
        Check(!File.Exists(Path.Combine(dir,"fault.claim")),"scope rejection claimed the window");
        using(var handle=(IDisposable)Open(Command(root,name,hash,bytes))){Check(File.Exists(Path.Combine(dir,"fault.claim")),"claim not durable");}
        var result=JObject.Parse(File.ReadAllText(Path.Combine(dir,"fault-result.json")));Check((string)result["windowId"]==(string)s["windowId"]&&(int)result["acuse"]["callbacks"]==0&&(int)result["acuse"]["perdidas"]==0&&(bool)result["acuse"]["cerrado"],"scope-only observation fabricated acknowledgment loss");
        bool consumed=false;try{Open(Command(root,name,hash,bytes));}catch(IOException){consumed=true;}Check(consumed,"consumed window rearmed");
        Console.WriteLine("DOC132 reception binding: 8 scope/claim cases passed; zero HTTP/SQL/writer; acknowledgment loss tested by existing DOC118 native cases");return 0;
    }catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
}
