using System;
using System.IO;
using System.Reflection;
using System.Data;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    public static int RunRestorationReturnReaders(string[] args){
        if(RunContinuityReturnReaders(args)!=0)return 1;
        try{using(var f=new RestorationFixture(true)){
            f.Service.Restaurar(f.Request());var suffix=CausalSuffix(f.Lot,"RESTAURAR_DOC_V1","METADATOS_RESTAURADOS_VERIFICADOS",f.Audit);suffix.Rows[0]["recurso_tipo"]="ARCHIVO";suffix.Rows[0]["recurso_id"]=f.Source.Sql.State.File.ArchivoId;suffix.Rows[0]["intento_id"]=f.Source.Sql.State.Attempt.IntentoId;
            foreach(var file in new[]{args[2],args[3]}){
                var binary=Assembly.LoadFile(Path.GetFullPath(file));var lot=DecodeReturnModel(binary,ReturnBinaryType(binary,"LoteImportacionCarpetas"),f.Lot);
                var reader=ReturnBinaryType(binary,"RestauracionDocumentoImportacion").GetMethod("LeerAuditoria",BindingFlags.Static|BindingFlags.NonPublic);var read=reader.Invoke(null,new object[]{f.Audit,lot});Check(JToken.DeepEquals(JToken.Parse(f.Audit),JToken.Parse(PerfilImportacionJson.Escribir(read))),"Compiled restoration reader rewrites business audit");
                var causal=ReturnBinaryType(binary,"MySqlImportacionCarpetasRepository").GetMethod("SufijoCausalAdmitido",BindingFlags.Static|BindingFlags.NonPublic);Check((bool)causal.Invoke(null,new object[]{suffix.Copy(),lot,"2"}),"Compiled causal reader rejects restoration");var changed=suffix.Copy();changed.Rows[0]["detalle_doc"]=f.Audit.Replace("\"Version\":1","\"Version\":2");Check(!(bool)causal.Invoke(null,new object[]{changed,lot,"2"}),"Compiled return accepts unknown restoration codec");
                var flags=BindingFlags.Static|BindingFlags.Public|BindingFlags.NonPublic;var native=ReturnBinaryType(binary,"ModuleConfiguracion");var pathBuilder=ReturnBinaryType(binary,"AlmacenStagingImportacion").GetMethod("ConstruirRutaDocumentoGabinete",flags);
                foreach(var folder in new[]{"0","1","99999","100000","4294967295"})foreach(var document in new[]{"1","90","11455","99999999","100000000","4294967295"}){
                    var folderArgs=new object[]{folder,""};var documentArgs=new object[]{"",long.Parse(document)};Check((string)native.GetMethod("Ceros_Imagen_Carpeta",flags).Invoke(null,folderArgs)=="YES"&&(string)native.GetMethod("Ceros_Imagen_Almacenada",flags).Invoke(null,documentArgs)=="YES","Native storage padding unavailable");
                    var expected="D:\\Native\\gab0\\"+(string)folderArgs[1]+folder+"\\DIG"+(string)documentArgs[0]+document+".pdf";Check((string)pathBuilder.Invoke(null,new object[]{"D:/Native/","gab","0",folder,document})==expected,"Restoration storage address differs from native cabinet reader");
                }
            }
            Check(f.Source.Sql.Flow.Writers==0,"Compiled restoration reader invoked storage");
        }Console.WriteLine("DOC133 compiled restoration readers: candidate and return read four protocols and reject unknown restoration version; no SQL/HTTP/writer");return 0;}catch(Exception error){Console.Error.WriteLine("DOC133_RESTORATION_READER_"+error.GetType().Name);return 1;}
    }
    public static int RunContinuityReturnReaders(string[] args){
        try{
            if(args.Length!=4)return 2;var root=Path.GetFullPath(Environment.CurrentDirectory);var old=Assembly.LoadFile(Path.GetFullPath(args[1]));
            Check(old.GetType("GestionDocumental_Docuarchi.net.ContinuidadSeguraImportacion",false)==null,"Observed old runtime already has the new reader; requalify it");
            using(var f=new ContinuityControlFixture())using(var prepared=new RecoveryV2Fixture())using(var causes=new CausalFixture()){
                prepared.EnablePrepared();prepared.Run();
                f.Service.Continuar(f.Request());var suffix=CausalSuffix(f.Lot,"CONTINUAR_SEGURO_V1","PAUSA_LEVANTADA_SEGURA",f.Audit);
                foreach(var file in new[]{args[2],args[3]}){
                    Check(Path.GetFullPath(file).StartsWith(Path.Combine(root,".tmp")+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase),"Reader target outside isolated builds");
                    var binary=Assembly.LoadFile(Path.GetFullPath(file));var lotType=ReturnBinaryType(binary,"LoteImportacionCarpetas");var lot=DecodeReturnModel(binary,lotType,f.Lot);
                    var closed=ReadWithBinary(binary,"LeerHistorialPreparado",prepared.View());Check(closed!=null&&JToken.DeepEquals(JToken.Parse(PerfilImportacionJson.Escribir(closed)),JToken.Parse(PerfilImportacionJson.Escribir(prepared.Sql.State.Attempt.Resultado))),"Compiled continuity return lost existing prepared history");
                    var causesReader=ReturnBinaryType(binary,"CausasConsolidacionImportacion").GetMethod("Leer",BindingFlags.Static|BindingFlags.NonPublic);Check(causesReader.Invoke(null,new object[]{PerfilImportacionJson.Escribir(causes.RootCertificate)})!=null,"Compiled return lost existing causal codec");
                    var codec=ReturnBinaryType(binary,"ContinuidadSeguraImportacion").GetMethod("LeerAuditoria",BindingFlags.Static|BindingFlags.NonPublic);
                    var read=codec.Invoke(null,new[]{(object)f.Audit,lot});Check(JToken.DeepEquals(JToken.Parse(PerfilImportacionJson.Escribir(read)),JToken.Parse(f.Audit)),"Compiled continuity codec rewrites durable audit");
                    var causal=ReturnBinaryType(binary,"MySqlImportacionCarpetasRepository").GetMethod("SufijoCausalAdmitido",BindingFlags.Static|BindingFlags.NonPublic);
                    Check((bool)causal.Invoke(null,new object[]{suffix.Copy(),lot,"2"}),"Compiled causal reader rejects the new control");
                    var forged=suffix.Copy();forged.Rows[0]["detalle_doc"]=f.Audit.Replace("\"Version\":1","\"Version\":2");Check(!(bool)causal.Invoke(null,new object[]{forged,lot,"2"}),"Compiled return accepts unknown continuity codec");
                }
                Check(f.Source.Sql.Flow.Writers==0,"Return qualification invoked writer");
            }
            Console.WriteLine("DOC133 compiled continuity readers: old incompatible; candidate and return retain canonical audit and reject unknown version; no SQL/HTTP/writer");return 0;
        }catch(Exception e){Console.Error.WriteLine("DOC133_CONTINUITY_READER_"+e.GetType().Name);return 1;}
    }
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
