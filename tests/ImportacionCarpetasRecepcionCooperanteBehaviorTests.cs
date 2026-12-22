using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

public static partial class ImportacionCarpetasBehaviorTests {
    // Ejercita coordinación/guards reales con control en memoria; no ejecuta SQL.
    sealed partial class Doc136CooperativeRepository : IRecepcionArchivosImportacionRepository,IReclamacionRecepcionProtegidaRepository {
        public readonly ReceiptRepository Base;public int Claims;public Action AtClaim,AtConfirmation;
        public Doc136CooperativeRepository(ReceiptRepository value){Base=value;}
        public ContextoImportacionCarpetas ObtenerContextoLote(ContextoImportacionCarpetas c,string lot){return Base.ObtenerContextoLote(c,lot);}
        public LoteImportacionCarpetas ObtenerLote(ContextoImportacionCarpetas c,string lot){return Base.ObtenerLote(c,lot);}
        public ArchivoImportacionCarpetas ObtenerArchivo(ContextoImportacionCarpetas c,string lot,string file){return Base.ObtenerArchivo(c,lot,file);}
        public IntentoImportacionCarpetas ReservarIntento(ContextoImportacionCarpetas c,ReclamacionImportacionCarpetas request){return Base.ReservarIntento(c,request);}
        public IntentoImportacionCarpetas ObtenerIntentoRecepcion(ContextoImportacionCarpetas c,string lot,string file,string attempt){return Base.ObtenerIntentoRecepcion(c,lot,file,attempt);}
        public ArchivoImportacionCarpetas ConfirmarRecepcion(ContextoImportacionCarpetas c,string lot,string file,string attempt,string token,RecepcionVerificadaImportacion receipt){if(AtConfirmation!=null)AtConfirmation();return Base.ConfirmarRecepcion(c,lot,file,attempt,token,receipt);}
        public void RegistrarFalloRecepcion(ContextoImportacionCarpetas c,string lot,string file,string attempt,string token,string code){Base.RegistrarFalloRecepcion(c,lot,file,attempt,token,code);}
        public void ComprobarReclamacionRecepcion(ContextoImportacionCarpetas c,string lot,string file,string attempt,string token,uint revision){
            if(AtClaim!=null)AtClaim();var currentLot=Base.ObtenerLote(c,lot);var currentFile=Base.ObtenerArchivo(c,lot,file);var currentAttempt=Base.ObtenerIntentoRecepcion(c,lot,file,attempt);
            RepositoryHelper("ValidarReclamacionRecepcionProtegida",currentLot,currentFile,currentAttempt,attempt,token,revision);Claims++;Base.Events++;Base.Lot.Revision++;
        }
    }
    sealed class Doc136CooperativeFixture : IDisposable {
        public readonly ReceiptFixture Receipt=new ReceiptFixture();public readonly Doc136CooperativeRepository Repository;
        public readonly ServicioRecepcionImportacion Service;public AlmacenStagingImportacion Store;public Action AtFactory;
        public Doc136CooperativeFixture(){Repository=new Doc136CooperativeRepository(Receipt.Repository);var r=Receipt.Resources;
            Service=new ServicioRecepcionImportacion(()=>r.Adapter.Resolver(r.Http),Repository,level=>r.Adapter.ResolverDestino(r.Http,level,"RECIBIR_ARCHIVO"),(c,s)=>r.Adapter.AutorizarRecursos(r.Http,c,s,"RECIBIR_ARCHIVO"),Receipt.Limits,(lot,file)=>{Store=new AlmacenStagingImportacion(Receipt.Root,Receipt.Limits,lot,file,10,200);if(AtFactory!=null)AtFactory();return Store;});
        }
        public void Busy(){try{using(var guard=Store.AbrirExclusionRecepcion(Receipt.Repository.Lot.Contexto,Receipt.Repository.Attempt)){}throw new Exception("DOC136 service released reception guard");}catch(PerfilImportacionException ex){Check(ex.Codigo=="RECEPCION_OCUPADA","DOC136 service lost physical exclusion");}}
        public void Dispose(){Receipt.Dispose();}
    }
    static void Doc136ClaimRejected(Action<LoteImportacionCarpetas,ArchivoImportacionCarpetas,IntentoImportacionCarpetas> mutate){
        using(var f=new ReceiptFixture()){
            var lot=ReceiptClone(f.Repository.Lot);var file=ReceiptClone(f.Repository.File);file.EstadoRecepcion="RECIBIENDO";file.IntentoActivoId="50";file.Revision=2;
            var attempt=new IntentoImportacionCarpetas{IntentoId="50",LoteId="20",RaizId="40",ArchivoId="30",Fase="RECEPCION",Estado="EN_CURSO",TokenReclamacion=new string('a',32),EjecutorRef="WEB_R1_"+new string('b',32)};
            RepositoryHelper("ValidarReclamacionRecepcionProtegida",lot,file,attempt,"50",new string('a',32),2u);
            mutate(lot,file,attempt);Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("ValidarReclamacionRecepcionProtegida",lot,file,attempt,"50",new string('a',32),2u));
        }
    }
    public static void RunRecepcionCooperanteDoc136(){
        int cases=0;Action<string,Action> run=(name,body)=>{body();cases++;Console.WriteLine("DOC136 cooperative PASS "+name);};
        run("production_repository_exposes_fencing_port",()=>Check(typeof(IReclamacionRecepcionProtegidaRepository).IsAssignableFrom(typeof(MySqlImportacionCarpetasRepository)),"DOC136 repository port not included in package"));
        run("server_claim_and_commit_share_the_physical_guard",()=>{
            using(var f=new Doc136CooperativeFixture()){f.Repository.AtClaim=f.Busy;f.Repository.AtConfirmation=f.Busy;var received=f.Service.Recibir(f.Receipt.Request,new StagingStream(f.Receipt.Pdf));
                Check(f.Receipt.Repository.File.EstadoRecepcion=="RECIBIDO"&&f.Repository.Claims==1&&f.Receipt.Repository.Commits==1&&f.Receipt.Completed().Length==1,"DOC136 protected receiver failed");
                Check(ProtocoloRecepcionProtegidaImportacion.EsCompatible(f.Receipt.Repository.Attempt)&&f.Receipt.Repository.Attempt.EjecutorRef.Length==39,"DOC136 protocol version not recorded");
                using(var released=f.Store.AbrirExclusionRecepcion(f.Receipt.Repository.Lot.Contexto,f.Receipt.Repository.Attempt))released.Validar();
            }
        });
        run("metadata_failure_can_reconcile_the_same_complete_without_rewrite",()=>{
            using(var f=new Doc136CooperativeFixture()){
                f.Receipt.Repository.FailBeforeCommit=true;Rejected("RESULTADO_INCIERTO",()=>f.Service.Recibir(f.Receipt.Request,new StagingStream(f.Receipt.Pdf)));
                Check(f.Receipt.Repository.File.EstadoRecepcion=="INCIERTO"&&f.Receipt.Completed().Length==1,"DOC136 failed checkpoint lost complete");var file=f.Receipt.Completed().Single();var original=File.ReadAllBytes(file);
                f.Receipt.Repository.FailBeforeCommit=false;f.Repository.AtConfirmation=f.Busy;f.Service.Recibir(f.Receipt.Request,new StagingStream(f.Receipt.Pdf));
                Check(f.Repository.Claims==1&&f.Receipt.Repository.Reservations==1&&f.Receipt.Repository.Commits==1&&f.Receipt.Completed().Length==1&&File.ReadAllBytes(file).SequenceEqual(original),"DOC136 reconciliation rewrote or re-reserved receipt");
            }
        });
        run("lost_commit_response_never_degrades_a_confirmed_receipt",()=>{
            using(var f=new Doc136CooperativeFixture()){f.Receipt.Repository.FailAfterCommit=true;Rejected("RESULTADO_INCIERTO",()=>f.Service.Recibir(f.Receipt.Request,new StagingStream(f.Receipt.Pdf)));Check(f.Receipt.Repository.File.EstadoRecepcion=="RECIBIDO","DOC136 lost response degraded receipt");f.Receipt.Repository.FailAfterCommit=false;f.Service.Recibir(f.Receipt.Request,new StagingStream(f.Receipt.Pdf));Check(f.Repository.Claims==1&&f.Receipt.Repository.Commits==1&&f.Receipt.Repository.Reservations==1&&f.Receipt.Completed().Length==1,"DOC136 lost response duplicated receipt");}
        });
        run("a_closed_claim_cannot_write_after_the_recovery_guard_is_released",()=>{
            using(var f=new Doc136CooperativeFixture())using(var waiting=new ManualResetEventSlim())using(var resume=new ManualResetEventSlim()){
                f.AtFactory=()=>{waiting.Set();Check(resume.Wait(10000),"DOC136 race fixture did not resume");};var input=new StagingStream(f.Receipt.Pdf);
                var writer=Task.Run(()=>{try{f.Service.Recibir(f.Receipt.Request,input);return "UNEXPECTED_SUCCESS";}catch(PerfilImportacionException e){return e.Codigo;}});
                try{Check(waiting.Wait(10000),"DOC136 writer did not reach staging boundary");
                    using(var recovery=f.Store.AbrirExclusionRecepcion(f.Receipt.Repository.Lot.Contexto,f.Receipt.Repository.Attempt)){
                        Check(recovery.Examinar().Clase==ClaseTemporalRecepcionImportacion.AUSENTE,"DOC136 race original unexpectedly exists");
                        // Simulación de la decisión transaccional; no es una prueba MySQL.
                        f.Receipt.Repository.File.IntentoActivoId=null;f.Receipt.Repository.File.EstadoRecepcion="RECHAZADO";f.Receipt.Repository.File.Revision++;
                        f.Receipt.Repository.Attempt.Estado="RECHAZADO";f.Receipt.Repository.Attempt.FinUtc="2026-12-21T00:00:00Z";
                    }
                }finally{resume.Set();}
                Check(writer.Wait(10000)&&writer.Result=="CONFLICTO_REVISION"&&input.BytesRead==0&&f.Receipt.Completed().Length==0&&f.Repository.Claims==0,"DOC136 invalidated request wrote after recovery");
            }
        });
        run("legacy_attempt_is_not_accredited_by_age_or_absence",()=>Doc136ClaimRejected((l,f,a)=>{a.EjecutorRef="WEB_"+new string('b',32);a.InicioUtc="2000-01-01T00:00:00Z";}));
        run("changed_revision_rejects_the_writer",()=>Doc136ClaimRejected((l,f,a)=>f.Revision++));
        run("another_active_attempt_rejects_the_writer",()=>Doc136ClaimRejected((l,f,a)=>f.IntentoActivoId="51"));
        run("closed_or_uncertain_attempt_cannot_write",()=>{Doc136ClaimRejected((l,f,a)=>a.Estado="INCIERTO");Doc136ClaimRejected((l,f,a)=>a.FinUtc="2026-12-21T00:00:00Z");});
        run("different_resource_and_token_are_rejected",()=>{Doc136ClaimRejected((l,f,a)=>a.ArchivoId="31");Doc136ClaimRejected((l,f,a)=>a.TokenReclamacion=new string('c',32));});
        run("documental_start_prevents_receiving_again",()=>Doc136ClaimRejected((l,f,a)=>f.EstadoEfecto="INICIADO"));
        run("stopped_lot_and_unproven_pending_lot_reject_the_writer",()=>{Doc136ClaimRejected((l,f,a)=>l.DetencionSolicitada=true);Doc136ClaimRejected((l,f,a)=>l.Estado="PENDIENTE_VERIFICACION");});
        Console.WriteLine("DOC136 cooperative reception native cases: "+cases);
    }
}
