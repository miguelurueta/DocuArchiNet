using System;
using System.IO;
using System.Reflection;
using System.Data;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    static Type ReturnBinaryType(Assembly a,string name){return a.GetType("GestionDocumental_Docuarchi.net."+name,true);}
    static object DecodeReturnModel(Assembly a,Type type,object source){return ReturnBinaryType(a,"PerfilImportacionJson").GetMethod("Leer",BindingFlags.Static|BindingFlags.Public).MakeGenericMethod(type).Invoke(null,new object[]{PerfilImportacionJson.Escribir(source)});}
    static object ReadWithBinary(Assembly assembly,string method,object view){
        var type=ReturnBinaryType(assembly,"VistaRecuperacionDocumentoV2Importacion");var converted=Activator.CreateInstance(type,true);var operation=type.GetProperty("Operacion");var target=Activator.CreateInstance(operation.PropertyType,true);var source=view.GetType().GetProperty("Operacion").GetValue(view,null);
        foreach(var p in operation.PropertyType.GetProperties()){
            var value=source.GetType().GetProperty(p.Name).GetValue(source,null);
            p.SetValue(target,p.Name=="Diario"?(object)((DataTable)value).Copy():p.PropertyType==typeof(string)?value:DecodeReturnModel(assembly,p.PropertyType,value),null);
        }
        operation.SetValue(converted,target,null);var plan=type.GetProperty("Plan");plan.SetValue(converted,DecodeReturnModel(assembly,plan.PropertyType,view.GetType().GetProperty("Plan").GetValue(view,null)),null);
        try{return ReturnBinaryType(assembly,"MySqlImportacionCarpetasRepository").GetMethod(method,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new[]{converted});}catch(TargetInvocationException e){throw e.InnerException;}
    }
    public static int RunReturnReaders(string[] args){
        try{
            if(args.Length!=4)return 2;var root=Path.GetFullPath(Environment.CurrentDirectory);var previous=Path.GetFullPath(args[1]);
            if(previous!=Path.Combine(root,"bin","GestionDocumental-Docuarchi.net.dll")&&(!previous.StartsWith(Path.Combine(root,".tmp")+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)||Path.GetFileName(previous)!="GestionDocumental-Docuarchi.net.dll"))return 2;
            foreach(var file in new[]{args[2],args[3]})if(!Path.GetFullPath(file).StartsWith(Path.Combine(root,".tmp")+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)||Path.GetFileName(file)!="GestionDocumental-Docuarchi.net.dll")return 2;
            var old=Assembly.LoadFile(previous);Check(ReturnBinaryType(old,"MySqlImportacionCarpetasRepository").GetMethod("LeerHistorialPreparado",BindingFlags.Static|BindingFlags.NonPublic)==null,"Previous runtime unexpectedly supports prepared closure; requalify it");
            using(var f=new RecoveryV2Fixture())using(var causal=new CausalFixture()){
                f.EnablePrepared();foreach(var file in new[]{args[2],args[3]}){
                    var current=Assembly.LoadFile(Path.GetFullPath(file));Check(ReadWithBinary(current,"LeerHistorialPreparado",f.View())==null,"New binary invents history before an event");
                    var parser=ReturnBinaryType(current,"CausasConsolidacionImportacion").GetMethod("Leer",BindingFlags.Static|BindingFlags.NonPublic);Check(parser.Invoke(null,new object[]{PerfilImportacionJson.Escribir(causal.RootCertificate)})!=null,"New binary cannot read its causal event");
                }
                f.Run();Check(ReadWithBinary(old,"LeerHistorialRecuperacionV2",f.View())==null,"Old reader interpreted a protocol it does not own");
                foreach(var file in new[]{args[2],args[3]}){
                    var current=Assembly.LoadFile(Path.GetFullPath(file));var read=ReadWithBinary(current,"LeerHistorialPreparado",f.View());Check(read!=null&&JToken.DeepEquals(JToken.Parse(PerfilImportacionJson.Escribir(read)),JToken.Parse(PerfilImportacionJson.Escribir(f.Sql.State.Attempt.Resultado))),"Compiled return reader changed durable result");
                }
                Check(f.Sql.Flow.Writers==0,"Reader proof invoked writer");
            }
            Console.WriteLine("DOC133 compiled readers: previous incompatible; feature and return read both protocols; zero real SQL/HTTP/writer");return 0;
        }catch(Exception e){Console.Error.WriteLine("DOC133_READER_PROOF_"+e.GetType().Name);return 1;}
    }
}
