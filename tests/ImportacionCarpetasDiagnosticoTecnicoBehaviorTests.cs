using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using System.Web;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    static bool Doc136Write(string root,Exception error,string operation,string point="RECEPCION_ESCRITURA") {
        var method=typeof(DiagnosticoOperacionImportacion).GetMethod("EscribirTecnicoPrivado",BindingFlags.Static|BindingFlags.NonPublic);
        return (bool)method.Invoke(null,new object[]{root,error,"RECEPCION",operation,point});
    }
    static Exception Doc136PrivateFailure(){return new PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE","PRIVATE_PASSWORD_COOKIE_CONNECTION",new IOException("PRIVATE_PATH_SQL_LICENSE"));}
    static string Doc136Journal(string root,string op){return Directory.GetFiles(Path.Combine(root,"App_Data","ImportacionCarpetas","Diagnosticos"),"importacion-"+op+".jsonl",SearchOption.AllDirectories).Single();}
    static void Doc136StageCase(string expected,Action<ReceiptFixture,AlmacenStagingImportacion,IntentoImportacionCarpetas,StagingStream,string> prepare,bool known=false,string knownCode="ARCHIVO_RECHAZADO") {
        using(var f=new ReceiptFixture()) {
            var c=f.Repository.Lot.Contexto;
            var attempt=new IntentoImportacionCarpetas{IntentoId="50",LoteId="20",RaizId="40",ArchivoId="30",Fase="RECEPCION",Estado="EN_CURSO",TokenReclamacion=new string('a',32)};
            var store=new AlmacenStagingImportacion(f.Root,f.Limits,f.Repository.Lot,f.Repository.File,10,200);
            var folder=Path.Combine(f.Root,"App_Data","ImportacionCarpetas",c.SelloDestino,c.AmbitoRef,c.UsuarioRef,"20","30");
            using(var stream=new StagingStream(f.Pdf)) {
                prepare(f,store,attempt,stream,folder);
                PerfilImportacionException failure=null;
                var row=CapturarDiagnostico(c,()=>{
                    try{store.Recibir(c,attempt,stream,f.Repository.File.BytesPrevistos);throw new Exception("DOC136 expected synthetic failure");}
                    catch(PerfilImportacionException ex){failure=ex;var response=new RespuestaPerfilImportacion();DiagnosticoOperacionImportacion.Publicar(response,ex);return response;}
                });
                Check(failure!=null&&failure.Codigo==(known?knownCode:"CAPACIDAD_NO_DISPONIBLE"),"DOC136 public code changed "+expected);
                Check(known||failure.InnerException is IOException||failure.InnerException is UnauthorizedAccessException,"DOC136 original cause discarded "+expected);
                Check(row.puntos.Contains(expected),"DOC136 wrong failure point "+expected);
                Check(row.clasificacion==(known?"RECHAZO_CONOCIDO":"FALLO_TECNICO"),"DOC136 incorrect cause classification "+expected);
                var text=PerfilImportacionJson.Escribir(row);Check(!text.Contains("PRIVATE_")&&!text.Contains(f.Root),"DOC136 private diagnostics leaked to HTTP");
                Check(f.Repository.Commits==0&&f.Repository.FailureCalls==0&&f.Repository.File.EstadoRecepcion=="PENDIENTE","DOC136 logging mutated control");
            }
        }
    }
    public static void RunDiagnosticoTecnicoDoc136() {
        int cases=0;Action<string,Action> run=(name,body)=>{body();cases++;Console.WriteLine("DOC136 diagnostics PASS "+name);};
        run("directory_failure_preserves_io_and_point",()=>Doc136StageCase("RECEPCION_DIRECTORIO",(f,s,a,input,folder)=>{Directory.CreateDirectory(Path.GetDirectoryName(Path.GetDirectoryName(folder)));File.WriteAllText(Path.GetDirectoryName(folder),"fixture");}));
        run("open_failure_preserves_permission_and_point",()=>Doc136StageCase("RECEPCION_APERTURA",(f,s,a,input,folder)=>{Directory.CreateDirectory(folder);var reference=(string)typeof(AlmacenStagingImportacion).GetMethod("ReferenciaIntento",BindingFlags.Instance|BindingFlags.NonPublic).Invoke(s,new object[]{f.Repository.Lot.Contexto,a});Directory.CreateDirectory(Path.Combine(folder,reference+".part"));}));
        run("stream_failure_preserves_original_exception",()=>Doc136StageCase("RECEPCION_ESCRITURA",(f,s,a,input,folder)=>{input.Fail=true;}));
        run("invalid_pdf_keeps_known_rejection",()=>Doc136StageCase("RECEPCION_VALIDACION",(f,s,a,input,folder)=>{f.Pdf[0]=0;},true));
        run("pdf_parser_keeps_original_cause_and_known_rejection",()=>{
            using(var f=new ReceiptFixture()){
                for(int i=8;i<f.Pdf.Length-6;i++)f.Pdf[i]=32;
                var row=CapturarDiagnostico(f.Repository.Lot.Contexto,()=>{try{f.Service.Recibir(f.Request,new StagingStream(f.Pdf));throw new Exception("DOC136 expected parser failure");}catch(PerfilImportacionException ex){Check(ex.Codigo=="ARCHIVO_RECHAZADO"&&ex.InnerException!=null,"DOC136 PDF parser cause discarded");var r=new RespuestaPerfilImportacion();DiagnosticoOperacionImportacion.Publicar(r,ex);return r;}});
                Check(row.clasificacion=="RECHAZO_CONOCIDO"&&row.puntos.Contains("RECEPCION_VALIDACION")&&f.Repository.File.EstadoRecepcion=="RECHAZADO","DOC136 parser failure changed public semantics");
            }
        });
        run("rename_failure_preserves_complete_evidence",()=>Doc136StageCase("RECEPCION_RENOMBRADO",(f,s,a,input,folder)=>{bool created=false;input.OnRead=()=>{if(created)return;created=true;var reference=(string)typeof(AlmacenStagingImportacion).GetMethod("ReferenciaIntento",BindingFlags.Instance|BindingFlags.NonPublic).Invoke(s,new object[]{f.Repository.Lot.Contexto,a});File.WriteAllText(Path.Combine(folder,reference+".bin"),"fixture existing evidence");};}));
        run("capacity_limit_identifies_the_failed_check",()=>Doc136StageCase("RECEPCION_CAPACIDAD",(f,s,a,input,folder)=>{Directory.CreateDirectory(folder);using(var output=new FileStream(Path.Combine(folder,"other.part"),FileMode.CreateNew))output.SetLength((long)f.Limits.MaximoBytesLote+1);},true,"LIMITE_EXCEDIDO"));
        run("occupied_guard_is_known_rejection_before_writing",()=>{
            using(var f=new ReceiptFixture()) {
                var c=f.Repository.Lot.Contexto;var folder=Path.Combine(f.Root,"App_Data","ImportacionCarpetas",c.SelloDestino,c.AmbitoRef,c.UsuarioRef,"20");Directory.CreateDirectory(folder);
                using(var guard=new FileStream(Path.Combine(folder,"recepcion.lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None)) {
                    var row=CapturarDiagnostico(c,()=>{try{f.Service.Recibir(f.Request,new StagingStream(f.Pdf));throw new Exception("DOC136 expected occupied receipt");}catch(PerfilImportacionException ex){Check(ex.Codigo=="RECEPCION_OCUPADA","DOC136 occupied receipt code changed");var r=new RespuestaPerfilImportacion();DiagnosticoOperacionImportacion.Publicar(r,ex);return r;}});
                    Check(row.puntos.Contains("RECEPCION_EXCLUSION")&&f.Repository.File.EstadoRecepcion=="RECHAZADO"&&f.Completed().Length==0,"DOC136 occupied guard lost its known state");
                }
            }
        });
        run("commit_checkpoint_failure_keeps_original_and_uncertainty",()=>{
            using(var f=new ReceiptFixture()) {
                f.Repository.FailBeforeCommit=true;
                var row=CapturarDiagnostico(f.Repository.Lot.Contexto,()=>{try{f.Service.Recibir(f.Request,new StagingStream(f.Pdf));throw new Exception("DOC136 expected metadata failure");}catch(PerfilImportacionException ex){Check(ex.Codigo=="RESULTADO_INCIERTO","DOC136 checkpoint failure became replay permission");var r=new RespuestaPerfilImportacion();DiagnosticoOperacionImportacion.Publicar(r,ex);return r;}});
                Check(row.puntos.Contains("CONFIRMACION_RECEPCION")&&row.incidencias.Any(i=>i.Codigo=="RECEPCION_CONFIRMACION_FALLIDA"),"DOC136 failed checkpoint not identified");
                Check(f.Repository.File.EstadoRecepcion=="INCIERTO"&&f.Repository.File.IntentoActivoId!=null&&f.Completed().Length==1,"DOC136 checkpoint diagnostics lost original or claim");
            }
        });
        run("inner_causes_are_typed_and_bounded",()=>{
            Check(DiagnosticoOperacionImportacion.MotivoTecnico(Doc136PrivateFailure())=="FALLO_ENTRADA_SALIDA","DOC136 nested IO not classified");
            Check(DiagnosticoOperacionImportacion.MotivoTecnico(new Exception("PRIVATE_PATH",new UnauthorizedAccessException()))=="FALLO_PERMISO_ARCHIVO","DOC136 nested permission not classified");
            Check(DiagnosticoOperacionImportacion.MotivoTecnico(new Exception("IOException PRIVATE_PASSWORD"))==null,"DOC136 classified by arbitrary text");
            Exception deep=new IOException();for(int i=0;i<9;i++)deep=new Exception("PRIVATE_",deep);
            Check(DiagnosticoOperacionImportacion.MotivoTecnico(deep)==null,"DOC136 unbounded inner traversal");
        });
        run("private_jsonl_exists_without_trace_listeners",()=>{
            using(var f=new ReceiptFixture()){
                var saved=Trace.Listeners.Cast<TraceListener>().ToArray();try{Trace.Listeners.Clear();var op=Guid.NewGuid().ToString("N");
                    Check(Doc136Write(f.Root,Doc136PrivateFailure(),op),"DOC136 independent file channel unavailable");
                    var text=File.ReadAllText(Doc136Journal(f.Root,op));var record=JObject.Parse(text);
                    Check((string)record["operacionId"]==op&&(string)record["punto"]=="RECEPCION_ESCRITURA","DOC136 correlation or point missing");
                    Check((string)record["causas"][1]["tipo"]=="IOException"&&record["causas"][1]["hresult"]!=null,"DOC136 original technical cause missing");
                    Check(!text.Contains("PRIVATE_")&&!text.Contains(f.Root),"DOC136 private journal contains raw secrets");
                }finally{Trace.Listeners.Clear();foreach(var listener in saved)Trace.Listeners.Add(listener);}
            }
        });
        run("concurrent_append_is_complete_jsonl",()=>{
            using(var f=new ReceiptFixture()){var op=Guid.NewGuid().ToString("N");var written=new bool[24];Parallel.For(0,written.Length,i=>written[i]=Doc136Write(f.Root,Doc136PrivateFailure(),op));
                var rows=File.ReadAllLines(Doc136Journal(f.Root,op));Check(written.All(x=>x)&&rows.Length==written.Length,"DOC136 concurrent diagnostics lost");foreach(var row in rows)JObject.Parse(row);
            }
        });
        run("invalid_reference_and_unavailable_channel_are_nonthrowing",()=>{
            using(var f=new ReceiptFixture()){
                Check(!Doc136Write(f.Root,Doc136PrivateFailure(),"../PRIVATE_PATH"),"DOC136 unsafe operation accepted");
                var op=Guid.NewGuid().ToString("N");File.WriteAllText(Path.Combine(f.Root,"App_Data"),"fixture directory obstruction");
                var original=Doc136PrivateFailure();Check(!Doc136Write(f.Root,original,op),"DOC136 unavailable channel reported success");
                Check(original.InnerException is IOException&&((PerfilImportacionException)original).Codigo=="CAPACIDAD_NO_DISPONIBLE","DOC136 channel failure changed business exception");
            }
        });
        run("record_limit_preserves_existing_journal",()=>{
            using(var f=new ReceiptFixture()){var op=Guid.NewGuid().ToString("N");Check(Doc136Write(f.Root,Doc136PrivateFailure(),op),"DOC136 journal fixture failed");var file=Doc136Journal(f.Root,op);using(var stream=new FileStream(file,FileMode.Open,FileAccess.Write))stream.SetLength(262144);
                Check(!Doc136Write(f.Root,Doc136PrivateFailure(),op)&&new FileInfo(file).Length==262144,"DOC136 diagnostic size bound lost");
            }
        });
        Console.WriteLine("DOC136 diagnostics native cases: "+cases);
    }
}
