using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Collections.Generic;

public static partial class ImportacionCarpetasBehaviorTests {
    static object TrabajoCall(object target,string method,params object[] args){
        try{return target.GetType().GetMethod(method,BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance).Invoke(target,args);}
        catch(TargetInvocationException e){throw e.InnerException;}
    }
    static object TrabajoStatic(string method,params object[] args){
        try{return typeof(AlmacenStagingImportacion).GetMethod(method,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,args);}
        catch(TargetInvocationException e){throw e.InnerException;}
    }
    static string TrabajoRuta(object lease){return (string)lease.GetType().GetProperty("Ruta").GetValue(lease,null);}
    public static void RunTrabajoPrivado(){
        int count=0;Action<string,Action> run=(name,action)=>{action();count++;Console.WriteLine("DOC133 work: "+name+": passed");};
        run("259 accepted 260 rejected without IO",()=>{
            var root=@"C:\"+new string('r',70);var name=new string('n',148)+".pdf";
            var path=(string)TrabajoStatic("ValidarLongitudTrabajo",root,name);Check(path.Length==259,"Wrong boundary fixture");
            Rejected("RUTA_TRABAJO_NO_ADMITIDA",()=>TrabajoStatic("ValidarLongitudTrabajo",root,"n"+name));
            Check(((string)TrabajoStatic("ValidarLongitudTrabajo",@"C:\r",new string('n',156)+".pdf")).EndsWith(".pdf"),"Maximum valid name shortened");
            Rejected("RUTA_TRABAJO_NO_ADMITIDA",()=>TrabajoStatic("ValidarLongitudTrabajo",@"C:\"+new string('r',212),"a.pdf"));
        });
        run("private named copies preserve original and isolate leases",()=>{using(var f=new StagingV2Fixture()){
            var original=File.ReadAllBytes(f.Path);var name=f.Source.FileRecord.NombreOriginal;
            var a=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,name);
            var b=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,name);
            try{
                var pa=TrabajoRuta(a);var pb=TrabajoRuta(b);Check(pa!=pb&&pa.Contains(Path.Combine("App_Data","ICWork")),"Work isolation/root");
                Check(Path.GetFileName(pa)==name&&File.ReadAllBytes(pa).SequenceEqual(original),"Work name or bytes changed");
                Check(new DirectoryInfo(Path.GetDirectoryName(pa)).Name.Length==32,"GUID is not fixed 32");
                SharingV2(()=>Directory.Move(Path.GetDirectoryName(pa),Path.GetDirectoryName(pa)+"-moved"),true);
                ((IDisposable)a).Dispose();Check(!Directory.Exists(Path.GetDirectoryName(pa))&&File.Exists(pb)&&File.ReadAllBytes(f.Path).SequenceEqual(original),"Lease removed sibling/original or leaked own work");
                TrabajoCall(b,"Validar");
            }finally{((IDisposable)a).Dispose();((IDisposable)b).Dispose();}
        }});
        run("writer may consume copy without recreating it",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            var p=TrabajoRuta(w);File.Delete(p);TrabajoCall(w,"Validar");((IDisposable)w).Dispose();
            Check(!Directory.Exists(Path.GetDirectoryName(p))&&File.Exists(f.Path),"Consumed copy recreated or original removed");
        }});
        run("live owner blocks old orphan retirement",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            try{var p=TrabajoRuta(w);SharingV2(()=>TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,Path.GetFileName(Path.GetDirectoryName(p)),DateTime.UtcNow.AddDays(2)));Check(File.Exists(p),"Live work retired");}
            finally{((IDisposable)w).Dispose();}
        }});
        run("abandoned own work needs age and exact identity",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            var p=TrabajoRuta(w);var dir=Path.GetDirectoryName(p);var guid=Path.GetFileName(dir);
            // Simulate process handle release on this disposable fixture only.
            ((IDisposable)w.GetType().GetField("_marcador",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w)).Dispose();
            foreach(var h in (System.Collections.IEnumerable)w.GetType().GetField("_handles",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w))((IDisposable)h).Dispose();
            Check(!(bool)TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,guid,DateTime.UtcNow),"Young work retired");
            Check((bool)TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,guid,DateTime.UtcNow.AddDays(2)),"Own old orphan not retired");
            Check(!Directory.Exists(dir)&&File.Exists(f.Path),"Orphan retirement touches original");
        }});
        run("preflight denial happens before reservation",()=>{using(var f=new DocumentPhaseFixture()){
            var property=typeof(CoordinadorImportacionCarpetas).GetProperty("ValidarCapacidadTrabajo",BindingFlags.Instance|BindingFlags.NonPublic);
            property.SetValue(f.Coordinator,new Action<LoteImportacionCarpetas,ArchivoImportacionCarpetas>((l,a)=>{throw new PerfilImportacionException("RUTA_TRABAJO_NO_ADMITIDA","Bounded failure");}),null);
            Rejected("RUTA_TRABAJO_NO_ADMITIDA",()=>f.Run());Check(f.Reservations==0&&f.Source.Writers==0,"Preflight claimed or invoked writer");
        }});
        run("orphan with changed identity is retained",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            var p=TrabajoRuta(w);var dir=Path.GetDirectoryName(p);var marker=Path.Combine(dir,"owner.lock");
            ((IDisposable)w.GetType().GetField("_marcador",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w)).Dispose();
            foreach(var h in (System.Collections.IEnumerable)w.GetType().GetField("_handles",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w))((IDisposable)h).Dispose();
            var meta=File.ReadAllText(marker).Split('\n');meta[3]="another-object";File.WriteAllText(marker,string.Join("\n",meta),new System.Text.UTF8Encoding(false));
            Rejected("RESULTADO_INCIERTO",()=>TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,Path.GetFileName(dir),DateTime.UtcNow.AddDays(2)));
            Check(File.Exists(p)&&File.Exists(f.Path),"Changed identity retired work/original");
        }});
        run("V2 pipeline releases work after failed writer",()=>{using(var f=new AdapterV2Fixture()){
            f.Mode="writer_fail";var result=f.Run();Check(result.Estado=="INCIERTO"&&f.Writers==1,"Writer failure hidden");
            var root=Path.Combine(f.Disk.Source.Stage.Receipt.Root,"App_Data","ICWork");
            Check(Directory.Exists(root)&&Directory.GetDirectories(root).Length==0&&File.Exists(f.Disk.Path),"V2 leaked copy/removed original");
        }});
        Check(count==8,"Work case count changed");Console.WriteLine("DOC133 private work cases: 8 passed; local NTFS and writer doubles; zero real SQL or HTTP");
    }
}
