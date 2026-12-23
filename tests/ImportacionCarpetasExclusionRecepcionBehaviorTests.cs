using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;

public static partial class ImportacionCarpetasBehaviorTests {
    sealed class Doc136GuardFixture : IDisposable {
        public readonly ReceiptFixture Receipt=new ReceiptFixture();
        public readonly AlmacenStagingImportacion Store;
        public readonly IntentoImportacionCarpetas Attempt;
        public readonly string Folder,Reference;
        public Doc136GuardFixture(){
            var c=Receipt.Repository.Lot.Contexto;
            Attempt=new IntentoImportacionCarpetas{IntentoId="50",LoteId="20",RaizId="40",ArchivoId="30",Fase="RECEPCION",Estado="EN_CURSO",TokenReclamacion=new string('a',32)};
            Store=new AlmacenStagingImportacion(Receipt.Root,Receipt.Limits,Receipt.Repository.Lot,Receipt.Repository.File,10,200);
            Folder=Path.Combine(Receipt.Root,"App_Data","ImportacionCarpetas",c.SelloDestino,c.AmbitoRef,c.UsuarioRef,"20","30");
            Reference=(string)typeof(AlmacenStagingImportacion).GetMethod("ReferenciaIntento",BindingFlags.Instance|BindingFlags.NonPublic).Invoke(Store,new object[]{c,Attempt});
        }
        public IExclusionRecepcionImportacion Open(){return Store.AbrirExclusionRecepcion(Receipt.Repository.Lot.Contexto,Attempt);}
        public void Dispose(){Receipt.Dispose();}
        public void Busy(){try{using(var other=Open()){}throw new Exception("DOC136 another writer entered guard");}catch(PerfilImportacionException ex){Check(ex.Codigo=="RECEPCION_OCUPADA","DOC136 occupied guard misclassified");}}
        public void NoMetadataChanges(){Check(Receipt.Repository.Reservations==0&&Receipt.Repository.Commits==0&&Receipt.Repository.Events==0,"DOC136 physical evidence changed metadata");}
    }
    public static void RunExclusionRecepcionDoc136(){
        int cases=0;Action<string,Action> run=(name,body)=>{body();cases++;Console.WriteLine("DOC136 guard PASS "+name);};
        run("unauthorized_context_cannot_create_private_directories",()=>{
            using(var f=new Doc136GuardFixture()){var context=ReceiptClone(f.Receipt.Repository.Lot.Contexto);context.UsuarioRef="999";try{using(var guard=f.Store.AbrirExclusionRecepcion(context,f.Attempt)){}throw new Exception("DOC136 foreign receipt opened");}catch(PerfilImportacionException ex){Check(ex.Codigo=="ACCESO_DENEGADO","DOC136 foreign context not denied");}Check(!Directory.Exists(Path.Combine(f.Receipt.Root,"App_Data")),"DOC136 denial created staging");}
        });
        run("readonly_missing_query_does_not_create_staging",()=>{
            using(var f=new Doc136GuardFixture()){var result=f.Store.ConsultarTemporalRecepcion(f.Receipt.Repository.Lot.Contexto,f.Attempt);Check(result.Clase==ClaseTemporalRecepcionImportacion.AUSENTE&&!Directory.Exists(Path.Combine(f.Receipt.Root,"App_Data")),"DOC136 readonly query created staging");f.NoMetadataChanges();}
        });
        run("readonly_query_reports_a_busy_writer_and_releases_its_handle",()=>{
            using(var f=new Doc136GuardFixture()){
                using(var guard=f.Open())Check(f.Store.ConsultarTemporalRecepcion(f.Receipt.Repository.Lot.Contexto,f.Attempt).Clase==ClaseTemporalRecepcionImportacion.OCUPADO,"DOC136 busy writer not classified");
                Check(f.Store.ConsultarTemporalRecepcion(f.Receipt.Repository.Lot.Contexto,f.Attempt).Clase==ClaseTemporalRecepcionImportacion.AUSENTE,"DOC136 free missing receipt misclassified");
                using(var guard=f.Open())guard.Validar();f.NoMetadataChanges();
            }
        });
        run("readonly_obstructed_ancestor_is_insufficient_evidence",()=>{
            using(var f=new Doc136GuardFixture()){File.WriteAllText(Path.Combine(f.Receipt.Root,"App_Data"),"fixture obstruction");Check(f.Store.ConsultarTemporalRecepcion(f.Receipt.Repository.Lot.Contexto,f.Attempt).Clase==ClaseTemporalRecepcionImportacion.NO_COMPROBADO,"DOC136 obstructed parent became absence");f.NoMetadataChanges();}
        });
        run("guard_excludes_new_and_existing_receiver",()=>{
            using(var f=new Doc136GuardFixture())using(var guard=f.Open()){
                f.Busy();try{f.Store.Recibir(f.Receipt.Repository.Lot.Contexto,f.Attempt,new StagingStream(f.Receipt.Pdf),f.Receipt.Repository.File.BytesPrevistos);throw new Exception("DOC136 old receiver bypassed guard");}catch(PerfilImportacionException ex){Check(ex.Codigo=="RECEPCION_OCUPADA","DOC136 old receiver guard changed");}
                Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.AUSENTE,"DOC136 missing receipt not classified");f.NoMetadataChanges();
            }
        });
        run("complete_is_verified_without_releasing_decision_guard",()=>{
            using(var f=new Doc136GuardFixture()){
                using(var guard=f.Open()){
                    int claims=0;var receipt=guard.Recibir(new StagingStream(f.Receipt.Pdf),f.Receipt.Repository.File.BytesPrevistos,()=>{claims++;f.Busy();});
                    var proof=guard.Examinar();Check(claims==1&&proof.Clase==ClaseTemporalRecepcionImportacion.COMPLETO_VERIFICADO&&proof.Recepcion.ContenidoHash==receipt.ContenidoHash,"DOC136 complete not verified");
                    f.Busy();Check(guard.Verificar().ContenidoHash==receipt.ContenidoHash,"DOC136 verification changed digest");
                    var clone=proof.Recepcion;clone.ContenidoHash="PRIVATE_CHANGE";Check(proof.Recepcion.ContenidoHash==receipt.ContenidoHash,"DOC136 evidence was mutable");
                    Check(!PerfilImportacionJson.Escribir(proof).Contains(receipt.StagingRef),"DOC136 private staging ref serialized");f.NoMetadataChanges();
                }
                using(var another=f.Open())Check(another.Examinar().Clase==ClaseTemporalRecepcionImportacion.COMPLETO_VERIFICADO,"DOC136 release lost complete");
            }
        });
        run("failed_stream_preserves_partial_and_guard",()=>{
            using(var f=new Doc136GuardFixture())using(var guard=f.Open()){
                var input=new StagingStream(f.Receipt.Pdf){Fail=true};try{guard.Recibir(input,f.Receipt.Repository.File.BytesPrevistos,()=>{});throw new Exception("DOC136 expected stream fault");}catch(PerfilImportacionException ex){Check(ex.Codigo=="CAPACIDAD_NO_DISPONIBLE"&&ex.InnerException is IOException,"DOC136 stream cause lost");}
                Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.PARCIAL&&File.Exists(Path.Combine(f.Folder,f.Reference+".part")),"DOC136 partial removed or mislabeled");f.Busy();f.NoMetadataChanges();
            }
        });
        run("invalid_complete_does_not_become_absence",()=>{
            using(var f=new Doc136GuardFixture())using(var guard=f.Open()){Directory.CreateDirectory(f.Folder);File.WriteAllText(Path.Combine(f.Folder,f.Reference+".bin"),"not a PDF");Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.NO_COMPROBADO,"DOC136 invalid complete became negative proof");Check(File.Exists(Path.Combine(f.Folder,f.Reference+".bin")),"DOC136 invalid complete removed");f.NoMetadataChanges();}
        });
        run("complete_plus_partial_is_ambiguous_and_immutable",()=>{
            using(var f=new Doc136GuardFixture())using(var guard=f.Open()){guard.Recibir(new StagingStream(f.Receipt.Pdf),f.Receipt.Repository.File.BytesPrevistos,()=>{});File.WriteAllText(Path.Combine(f.Folder,f.Reference+".part"),"evidence");Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.AMBIGUO&&Directory.GetFiles(f.Folder).Length==2,"DOC136 conflicting evidence accepted or removed");f.NoMetadataChanges();}
        });
        run("missing_claim_callback_never_opens_temporal",()=>{
            using(var f=new Doc136GuardFixture())using(var guard=f.Open()){try{guard.Recibir(new StagingStream(f.Receipt.Pdf),f.Receipt.Repository.File.BytesPrevistos,null);throw new Exception("DOC136 missing claim checker accepted");}catch(ArgumentNullException){}Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.AUSENTE,"DOC136 missing claim wrote file");}
        });
        run("invalidated_claim_is_checked_inside_guard_before_first_read",()=>{
            using(var f=new Doc136GuardFixture())using(var guard=f.Open()){
                var input=new StagingStream(f.Receipt.Pdf);bool checkedUnderGuard=false;try{guard.Recibir(input,f.Receipt.Repository.File.BytesPrevistos,()=>{f.Busy();checkedUnderGuard=true;throw new PerfilImportacionException("CONFLICTO_REVISION","fixture stale claim");});throw new Exception("DOC136 stale claim wrote");}catch(PerfilImportacionException ex){Check(ex.Codigo=="CONFLICTO_REVISION","DOC136 stale claim code changed");}
                Check(checkedUnderGuard&&input.BytesRead==0&&guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.AUSENTE,"DOC136 stale claim consumed content");f.Busy();f.NoMetadataChanges();
            }
        });
        run("parallel_writer_cannot_enter_during_postwrite_decision",()=>{
            using(var f=new Doc136GuardFixture()){
                using(var guard=f.Open()){guard.Recibir(new StagingStream(f.Receipt.Pdf),f.Receipt.Repository.File.BytesPrevistos,()=>{});Task.Run(()=>f.Busy()).GetAwaiter().GetResult();Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.COMPLETO_VERIFICADO,"DOC136 competing writer changed original");}
                using(var guard=f.Open())Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.COMPLETO_VERIFICADO,"DOC136 guard not released after decision");f.NoMetadataChanges();
            }
        });
        run("directory_obstruction_does_not_become_absence",()=>{
            using(var f=new Doc136GuardFixture())using(var guard=f.Open()){File.WriteAllText(f.Folder,"fixture path obstruction");Check(guard.Examinar().Clase==ClaseTemporalRecepcionImportacion.NO_COMPROBADO,"DOC136 obstruction became negative proof");}
        });
        run("disposed_guard_cannot_observe_or_write",()=>{
            using(var f=new Doc136GuardFixture()){var guard=f.Open();guard.Dispose();guard.Dispose();try{guard.Examinar();throw new Exception("DOC136 disposed guard read");}catch(ObjectDisposedException){}try{guard.Recibir(new StagingStream(f.Receipt.Pdf),f.Receipt.Repository.File.BytesPrevistos,()=>{});throw new Exception("DOC136 disposed guard wrote");}catch(ObjectDisposedException){}using(var replacement=f.Open())Check(replacement.Examinar().Clase==ClaseTemporalRecepcionImportacion.AUSENTE,"DOC136 disposed guard retained lock");}
        });
        Console.WriteLine("DOC136 reception guard native cases: "+cases);
    }
}
