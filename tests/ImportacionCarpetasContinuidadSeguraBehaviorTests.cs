using System;
using System.Data;
using System.IO;
using System.Reflection;
using System.Linq;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    public static int RunContinuidadChild(string[] args) {
        try {
            if(args.Length!=2)return 2;var root=Path.GetFullPath(args[1]);
            if(Path.GetDirectoryName(root)!=Path.GetFullPath(Path.GetTempPath()).TrimEnd(Path.DirectorySeparatorChar)||!Path.GetFileName(root).StartsWith("doc111-reception-",StringComparison.Ordinal))return 2;
            var metadata=Path.Combine(root,"doc133-continuity-cold.json");if(new FileInfo(metadata).Length>65536)return 2;
            var json=JObject.Parse(File.ReadAllText(metadata));var lot=json["lot"].ToObject<LoteImportacionCarpetas>();lot.ControlArchivos=json["control"].ToObject<CabeceraControlArchivosImportacion>();
            var file=json["file"].ToObject<ArchivoImportacionCarpetas>();var limits=json["limits"].ToObject<LimitesImportacionCarpetas>();var document=V2("Leer",(string)json["document"]);
            var store=new AlmacenStagingImportacion(root,limits,lot,file,10,200);
            using(var exclusion=(IDisposable)StagingV2(store,"AbrirExclusionRetorno",lot.Contexto,document)){StagingV2(exclusion,"ConservarDurante",new Action(()=>StagingV2(exclusion,"Validar")));}
            Console.WriteLine("DOC133 continuity cold NTFS exclusion PASS");return 0;
        }catch(Exception error){Console.Error.WriteLine("DOC133_CONTINUITY_CHILD_"+error.GetType().Name);return 1;}
    }
    static object ContinuityView(RecoveryV2Fixture f) {
        var view=f.View();var operation=Get(view,"Operacion");
        // Seals/creation are explicit loader doubles in this classifier test.
        ((LoteImportacionCarpetas)Get(operation,"Lote")).ControlArchivos=new CabeceraControlArchivosImportacion();
        ((ArchivoImportacionCarpetas)Get(operation,"Archivo")).ProcedenciaVerificada=true;
        view.GetType().GetProperty("CreacionVerificada",BindingFlags.Instance|BindingFlags.Public|BindingFlags.NonPublic).SetValue(view,true,null);
        return view;
    }
    static void ContinuityRefused(Action action) {bool denied=false;try{action();}catch(PerfilImportacionException){denied=true;}Check(denied,"DOC133 unsafe independent continuity proof accepted");}
    public static void RunContinuidadSegura() {
        using(var f=new RecoveryV2Fixture(true)) {
            var observed=f.Sql.Current();var uncertain=f.Sql.Result();uncertain.Estado="INCIERTO";f.Sql.Step("RESULTADO",observed,uncertain);f.Sql.State.Lot.DetencionSolicitada=true;
            Func<object,object> classify=view=>RecoveryRepo("ClasificarRetornoInciertoContinuidad",view);
            var view=ContinuityView(f);var document=classify(view);var before=f.Sql.State.Snapshot();var writes=f.Sql.Writes;
            foreach(var mutate in new Action<object>[] {
                v=>((LoteImportacionCarpetas)Get(Get(v,"Operacion"),"Lote")).ControlArchivos=null,
                v=>((ArchivoImportacionCarpetas)Get(Get(v,"Operacion"),"Archivo")).ProcedenciaVerificada=false,
                v=>v.GetType().GetProperty("CreacionVerificada",BindingFlags.Instance|BindingFlags.Public|BindingFlags.NonPublic).SetValue(v,false,null),
                v=>((IntentoImportacionCarpetas)Get(Get(v,"Operacion"),"Intento")).Estado="EN_CURSO",
                v=>((ArchivoImportacionCarpetas)Get(Get(v,"Operacion"),"Archivo")).IntentoActivoId="999",
                v=>((RaizImportacionCarpetas)Get(Get(v,"Operacion"),"Raiz")).IntentoActivoId="999",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[2]["actor_ref"]="999",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[3]["recurso_id"]="999",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows.RemoveAt(3),
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows.RemoveAt(4),
                v=>((IntentoImportacionCarpetas)Get(Get(v,"Operacion"),"Intento")).Resultado.DocumentoId="999"
            }) {var changed=ContinuityView(f);mutate(changed);ContinuityRefused(()=>classify(changed));}
            var operation=Get(view,"Operacion");var lot=(LoteImportacionCarpetas)Get(operation,"Lote");var file=(ArchivoImportacionCarpetas)Get(operation,"Archivo");
            var store=new AlmacenStagingImportacion(f.Sql.Flow.Disk.Source.Stage.Receipt.Root,f.Sql.Flow.Disk.Source.Stage.Receipt.Limits,lot,file,10,200);
            using(var held=new FileStream(f.Sql.Flow.Disk.Path,FileMode.Open,FileAccess.Read,FileShare.Read)) {
                ContinuityRefused(()=>StagingV2(store,"AbrirExclusionRetorno",lot.Contexto,document));
            }
            using(var exclusion=(IDisposable)StagingV2(store,"AbrirExclusionRetorno",lot.Contexto,document)) {
                int sections=0;StagingV2(exclusion,"ConservarDurante",new Action(()=>{sections++;StagingV2(exclusion,"Validar");}));
                Check(sections==1&&((string)exclusion.GetType().GetProperty("PruebaActualHash").GetValue(exclusion,null)).Length==64,"DOC133 exclusion proof not held");
                SharingV2(()=>{using(var other=new FileStream(f.Sql.Flow.Disk.Path,FileMode.Open,FileAccess.Read,FileShare.Read)){};});
            }
            var rootPath=f.Sql.Flow.Disk.Source.Stage.Receipt.Root;
            File.WriteAllText(Path.Combine(rootPath,"doc133-continuity-cold.json"),Newtonsoft.Json.JsonConvert.SerializeObject(new {lot,file,control=lot.ControlArchivos,limits=f.Sql.Flow.Disk.Source.Stage.Receipt.Limits,document=V2("Escribir",document)}));
            var childStart=new System.Diagnostics.ProcessStartInfo(Assembly.GetExecutingAssembly().Location,"--doc133-continuity-child \""+rootPath+"\""){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true};
            using(var child=System.Diagnostics.Process.Start(childStart)){Check(child.WaitForExit(10000),"DOC133 continuity child timeout");Check(child.ExitCode==0&&child.StandardOutput.ReadToEnd().Contains("cold NTFS exclusion PASS"),"DOC133 another epoch could not prove current exclusion: "+child.StandardError.ReadToEnd());}
            Check(f.Sql.State.Snapshot()==before&&f.Sql.Writes==writes&&f.Sql.Flow.Writers==0,"DOC133 continuity inspection mutated uncertain resource");
            var bytes=File.ReadAllBytes(f.Sql.Flow.Disk.Path);File.Move(f.Sql.Flow.Disk.Path,f.Sql.Flow.Disk.Path+".retained");File.WriteAllBytes(f.Sql.Flow.Disk.Path,bytes);
            ContinuityRefused(()=>StagingV2(store,"AbrirExclusionRetorno",lot.Contexto,document));
        }
        using(var f=new RecoveryV2Fixture()) {f.Sql.Gate();ContinuityRefused(()=>RecoveryRepo("ClasificarRetornoInciertoContinuidad",ContinuityView(f)));}
        Console.WriteLine("DOC-133 continuity proof: canonical return, current NTFS exclusion, live holder and replacement guards passed; seals/creation/SQL doubles; zero real database or writer");
        RunContinuidadControl();
    }
}
