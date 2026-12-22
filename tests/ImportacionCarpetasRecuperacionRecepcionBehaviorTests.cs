using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;

public static partial class ImportacionCarpetasBehaviorTests {
    // Transacciones simuladas: acredita coordinación/decisiones y handles NTFS,
    // no la atomicidad ni la visibilidad de un servidor MySQL real.
    sealed partial class Doc136CooperativeRepository : IRecuperacionRecepcionRepository {
        readonly object RecoverySync=new object();
        public readonly Dictionary<string,RegistroRecuperacionRecepcionImportacion> RecoveryRecords=new Dictionary<string,RegistroRecuperacionRecepcionImportacion>(StringComparer.Ordinal);
        public bool RecoveryActivityKnown=true,RecoveryHasActivity,FailBeforeRecoveryCommit,FailAfterRecoveryCommit;
        public int RecoveryCommits;public Action BeforeRecoveryCommit;
        public VistaRecuperacionRecepcionImportacion ObtenerVistaRecuperacionRecepcion(ContextoImportacionCarpetas c,ConsultarRecuperacionRecepcionSolicitud request){lock(RecoverySync){
            var lot=Base.ObtenerLote(c,request.loteId);var file=Base.ObtenerArchivo(c,request.loteId,request.archivoId);var attempt=Base.Attempt==null?null:ReceiptClone(Base.Attempt);
            if(request.intentoId!=null&&(attempt==null||attempt.IntentoId!=request.intentoId))throw new PerfilImportacionException("CONFLICTO_REVISION","fixture unknown receipt attempt");
            return new VistaRecuperacionRecepcionImportacion{Lote=lot,Archivo=file,Intento=attempt,EsUltimoIntento=true,ActividadDocumentalComprobada=RecoveryActivityKnown,TieneActividadDocumental=RecoveryHasActivity};
        }}
        public RecuperacionRecepcionResultado ObtenerResultadoRecuperacionRecepcion(ContextoImportacionCarpetas c,RecuperarRecepcionSolicitud request){lock(RecoverySync){
            Base.ObtenerLote(c,request.loteId);Base.ObtenerArchivo(c,request.loteId,request.archivoId);RegistroRecuperacionRecepcionImportacion record;
            if(!RecoveryRecords.TryGetValue(request.claveOperacion,out record))return null;
            RepositoryHelper("ValidarRegistroRecuperacionRecepcion",record,Base.Lot,Base.File,request.claveOperacion,Doc136Fingerprint(request));return ReceiptClone(record.Resultado);
        }}
        public RecuperacionRecepcionResultado GuardarRecuperacionRecepcion(ContextoImportacionCarpetas c,RecuperarRecepcionSolicitud request,IExclusionRecepcionImportacion guard,PruebaTemporalRecepcionImportacion proof){lock(RecoverySync){
            var prior=ObtenerResultadoRecuperacionRecepcion(c,request);if(prior!=null)return prior;
            var view=ObtenerVistaRecuperacionRecepcion(c,new ConsultarRecuperacionRecepcionSolicitud{loteId=request.loteId,archivoId=request.archivoId,intentoId=request.intentoId});
            guard.ValidarPrueba(c,view.Intento,proof);RecuperacionRecepcionImportacion.ExigirDecision(view,request,proof);
            var previousLot=ReceiptClone(Base.Lot);var previousFile=ReceiptClone(Base.File);var previousAttempt=ReceiptClone(Base.Attempt);var previousEvents=Base.Events;var previousCommits=Base.Commits;bool committed=false;
            try{
                if(request.accion=="VERIFICAR")Base.ConfirmarRecepcion(c,request.loteId,request.archivoId,request.intentoId,view.Intento.TokenReclamacion,proof.Recepcion);
                else{Base.File.EstadoRecepcion="RECHAZADO";Base.File.IntentoActivoId=null;Base.File.Revision++;Base.Attempt.Estado="RECHAZADO";Base.Attempt.FinUtc="2026-12-21T00:00:00Z";Base.Attempt.Resultado=new ResultadoEfectoImportacion{Estado="RECHAZADO",Codigo="RECEPCION_CERRADA_SIN_EFECTOS"};}
                Base.Lot.Revision++;guard.ValidarPrueba(c,view.Intento,proof);
                var result=new RecuperacionRecepcionResultado{loteId=request.loteId,archivoId=request.archivoId,intentoId=request.intentoId,claveOperacion=request.claveOperacion,accion=request.accion,
                    estado=request.accion=="VERIFICAR"?"VERIFICADA":"CERRADA_SIN_EFECTOS",codigo=request.accion=="VERIFICAR"?"ARCHIVO_RECIBIDO":"RECEPCION_CERRADA_SIN_EFECTOS",estadoRecepcion=Base.File.EstadoRecepcion,estadoEfecto=Base.File.EstadoEfecto,revisionLote=Base.Lot.Revision,revisionArchivo=Base.File.Revision};
                var record=new RegistroRecuperacionRecepcionImportacion{LoteId=request.loteId,ArchivoId=request.archivoId,IntentoId=request.intentoId,ClaveOperacion=request.claveOperacion,Accion=request.accion,SolicitudHash=Doc136Fingerprint(request),ContextoHash=Doc136Fingerprint(Base.Lot.Contexto),SnapshotHash=Base.Lot.Snapshot.Huella,
                    RevisionLoteAnterior=previousLot.Revision,RevisionLoteNueva=Base.Lot.Revision,RevisionArchivoAnterior=previousFile.Revision,RevisionArchivoNueva=Base.File.Revision,Resultado=result};
                RepositoryHelper("ValidarRegistroRecuperacionRecepcion",record,Base.Lot,Base.File,request.claveOperacion,record.SolicitudHash);
                if(BeforeRecoveryCommit!=null)BeforeRecoveryCommit();if(FailBeforeRecoveryCommit)throw new IOException("PRIVATE_RECOVERY_ROLLBACK");
                RecoveryRecords.Add(request.claveOperacion,ReceiptClone(record));RecoveryCommits++;Base.Events++;committed=true;
                if(FailAfterRecoveryCommit)throw new IOException("PRIVATE_RECOVERY_LOST_RESPONSE");return ReceiptClone(result);
            }catch{if(!committed){Base.Lot=previousLot;Base.File=previousFile;foreach(var property in typeof(IntentoImportacionCarpetas).GetProperties().Where(p=>p.CanRead&&p.CanWrite))property.SetValue(Base.Attempt,property.GetValue(previousAttempt,null),null);Base.Events=previousEvents;Base.Commits=previousCommits;}throw;}
        }}
        public ConsultaResultadoRecuperacionRecepcionResultado RecoveryRead(ConsultarResultadoRecuperacionRecepcionSolicitud request){lock(RecoverySync){
            RegistroRecuperacionRecepcionImportacion record;var result=new ConsultaResultadoRecuperacionRecepcionResultado{loteId=request.loteId,archivoId=request.archivoId,claveOperacion=request.claveOperacion};
            if(RecoveryRecords.TryGetValue(request.claveOperacion,out record)){RepositoryHelper("ValidarRegistroRecuperacionRecepcion",record,Base.Lot,Base.File,request.claveOperacion,null);result.estado="REGISTRADO";result.resultado=ReceiptClone(record.Resultado);}return result;
        }}
    }
    sealed class Doc136RecoveryFixture : IDisposable {
        public readonly Doc136CooperativeFixture Source=new Doc136CooperativeFixture();
        public Doc136CooperativeRepository Repository{get{return Source.Repository;}}
        public ReceiptRepository State{get{return Source.Receipt.Repository;}}
        public ServicioRecepcionImportacion Service{get{return Source.Service;}}
        // 0 ausente, 1 parcial, 2 completo retenido tras fallo de confirmación.
        public Doc136RecoveryFixture(int mode=0){
            Repository.ResultReader=Repository.RecoveryRead;
            State.FailBeforeCommit=mode==2;var input=new StagingStream(Source.Receipt.Pdf){Fail=mode!=2};
            try{Service.Recibir(Source.Receipt.Request,input);throw new Exception("DOC136 fixture expected uncertain receipt");}catch(PerfilImportacionException e){Check(e.Codigo=="CAPACIDAD_NO_DISPONIBLE"||e.Codigo=="RESULTADO_INCIERTO","DOC136 fixture failed unexpectedly");}
            State.FailBeforeCommit=false;
            if(mode==0)foreach(var file in Directory.GetFiles(Source.Receipt.Root,"*.part",SearchOption.AllDirectories)){Check(Path.GetFullPath(file).StartsWith(Path.GetFullPath(Source.Receipt.Root)+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase),"DOC136 fixture delete outside temporary root");File.Delete(file);}
        }
        public ConsultaRecuperacionRecepcionResultado Query(){return Service.ConsultarRecuperacionRecepcion(new ConsultarRecuperacionRecepcionSolicitud{loteId="20",archivoId="30"});}
        public RecuperarRecepcionSolicitud Command(string action="CERRAR_SIN_EFECTOS",string key="recovery-once") {var view=Query();return new RecuperarRecepcionSolicitud{loteId="20",archivoId="30",intentoId=State.Attempt.IntentoId,revisionLoteEsperada=view.revisionLote,revisionArchivoEsperada=view.revisionArchivo,claveOperacion=key,accion=action};}
        public string[] Parts(){return Directory.GetFiles(Source.Receipt.Root,"*.part",SearchOption.AllDirectories);}
        public void Dispose(){Source.Dispose();}
    }
    public static void RunRecuperacionRecepcionDoc136(){
        int cases=0;Action<string,Action> run=(name,body)=>{body();cases++;Console.WriteLine("DOC136 recovery PASS "+name);};
        run("production_repository_exposes_recovery_port",()=>Check(typeof(IRecuperacionRecepcionRepository).IsAssignableFrom(typeof(MySqlImportacionCarpetasRepository)),"DOC136 recovery repository omitted"));
        run("compatible_absence_can_close_without_receiving_a_file",()=>{
            using(var f=new Doc136RecoveryFixture()){var query=f.Query();Check(query.clasificacion=="AUSENTE"&&query.acciones.SequenceEqual(new[]{"CERRAR_SIN_EFECTOS"}),"DOC136 absence capability incorrect");var reservations=f.State.Reservations;var result=f.Service.RecuperarRecepcion(f.Command());Check(result.estado=="CERRADA_SIN_EFECTOS"&&f.State.File.EstadoRecepcion=="RECHAZADO"&&f.State.File.IntentoActivoId==null&&f.State.Attempt.Estado=="RECHAZADO"&&f.State.Reservations==reservations&&f.Source.Receipt.Completed().Length==0&&f.Repository.RecoveryCommits==1,"DOC136 close received or lost control");}
        });
        run("partial_is_conserved_during_close",()=>{
            using(var f=new Doc136RecoveryFixture(1)){var part=f.Parts().Single();var original=File.ReadAllBytes(part);f.Service.RecuperarRecepcion(f.Command());Check(File.Exists(part)&&File.ReadAllBytes(part).SequenceEqual(original)&&f.Parts().Length==1&&f.Source.Receipt.Completed().Length==0,"DOC136 close deleted or renamed partial");Check(f.Query().acciones.SequenceEqual(new[]{"REENVIAR"}),"DOC136 closed compatible receipt cannot be reselected");}
        });
        run("new_send_requires_a_separate_command_and_new_claim",()=>{
            using(var f=new Doc136RecoveryFixture(1)){f.Service.RecuperarRecepcion(f.Command());Check(f.State.Reservations==1&&f.State.Commits==0,"DOC136 close implicitly sent content");var oldAttempt=f.State.Attempt.IntentoId;
                f.Service.Recibir(new RecibirArchivoImportacionSolicitud{loteId="20",archivoId="30",claveIntento="explicit-new-upload"},new StagingStream(f.Source.Receipt.Pdf));
                Check(f.State.Reservations==2&&f.State.Attempt.IntentoId!=oldAttempt&&f.State.File.EstadoRecepcion=="RECIBIDO"&&f.Parts().Length==1&&f.Source.Receipt.Completed().Length==1,"DOC136 new send reused old claim or removed evidence");}
        });
        run("verified_complete_is_confirmed_without_rewriting_it",()=>{
            using(var f=new Doc136RecoveryFixture(2)){var file=f.Source.Receipt.Completed().Single();var original=File.ReadAllBytes(file);var changed=File.GetLastWriteTimeUtc(file);var command=f.Command("VERIFICAR");Check(f.Query().acciones.SequenceEqual(new[]{"VERIFICAR"}),"DOC136 retained complete capability missing");var result=f.Service.RecuperarRecepcion(command);Check(result.estado=="VERIFICADA"&&f.State.File.EstadoRecepcion=="RECIBIDO"&&f.Source.Receipt.Completed().Length==1&&File.ReadAllBytes(file).SequenceEqual(original)&&File.GetLastWriteTimeUtc(file)==changed,"DOC136 verification rewrote original");}
        });
        run("same_command_returns_its_result_without_opening_staging_again",()=>{
            using(var f=new Doc136RecoveryFixture(2)){var command=f.Command("VERIFICAR");var result=f.Service.RecuperarRecepcion(command);f.Source.AtFactory=()=>{throw new Exception("DOC136 replay must not access staging");};var replay=f.Service.RecuperarRecepcion(command);Check(PerfilImportacionJson.Escribir(result)==PerfilImportacionJson.Escribir(replay)&&f.Repository.RecoveryCommits==1,"DOC136 replay changed result or wrote twice");}
        });
        run("same_key_different_request_conflicts_before_effects",()=>{
            using(var f=new Doc136RecoveryFixture()){var command=f.Command();f.Service.RecuperarRecepcion(command);command.accion="VERIFICAR";Rejected("CONFLICTO_REVISION",()=>f.Service.RecuperarRecepcion(command));Check(f.Repository.RecoveryCommits==1&&f.State.Reservations==1,"DOC136 reused key made another effect");}
        });
        run("lost_recovery_commit_response_is_resolved_by_query",()=>{
            using(var f=new Doc136RecoveryFixture(2)){var command=f.Command("VERIFICAR");f.Repository.FailAfterRecoveryCommit=true;Rejected("RESULTADO_INCIERTO",()=>f.Service.RecuperarRecepcion(command));var result=f.Service.ConsultarResultadoRecuperacionRecepcion(new ConsultarResultadoRecuperacionRecepcionSolicitud{loteId="20",archivoId="30",claveOperacion=command.claveOperacion});Check(result.estado=="REGISTRADO"&&result.resultado.estado=="VERIFICADA"&&f.State.File.EstadoRecepcion=="RECIBIDO"&&f.Repository.RecoveryCommits==1,"DOC136 lost recovery response not recoverable");var replay=f.Service.RecuperarRecepcion(command);Check(replay.estado=="VERIFICADA"&&f.Repository.RecoveryCommits==1,"DOC136 lost reply replay duplicated recovery");}
        });
        run("rollback_keeps_active_claim_and_original_and_has_no_result",()=>{
            using(var f=new Doc136RecoveryFixture(1)){var command=f.Command();var oldRevision=f.State.File.Revision;f.Repository.FailBeforeRecoveryCommit=true;Rejected("RESULTADO_INCIERTO",()=>f.Service.RecuperarRecepcion(command));Check(f.State.File.Revision==oldRevision&&f.State.File.EstadoRecepcion=="INCIERTO"&&f.State.File.IntentoActivoId==command.intentoId&&f.State.Attempt.Estado=="INCIERTO"&&f.Parts().Length==1&&f.Repository.RecoveryRecords.Count==0,"DOC136 rollback lost claim or partial");var result=f.Service.ConsultarResultadoRecuperacionRecepcion(new ConsultarResultadoRecuperacionRecepcionSolicitud{loteId="20",archivoId="30",claveOperacion=command.claveOperacion});Check(result.estado=="SIN_RESULTADO_CONFIRMADO","DOC136 rollback invented success");}
        });
        run("busy_guard_does_not_release_or_mutate_the_attempt",()=>{
            using(var f=new Doc136RecoveryFixture()){var command=f.Command();using(var guard=f.Source.Store.AbrirExclusionRecepcion(f.State.Lot.Contexto,f.State.Attempt)){Check(f.Query().clasificacion=="OCUPADO"&&f.Query().acciones.Count==0,"DOC136 busy recovery offered actions");Rejected("RECEPCION_OCUPADA",()=>f.Service.RecuperarRecepcion(command));}Check(f.State.File.EstadoRecepcion=="INCIERTO"&&f.State.File.IntentoActivoId==command.intentoId&&f.Repository.RecoveryCommits==0,"DOC136 busy attempt was released");}
        });
        run("old_or_foreign_proof_cannot_be_used_by_another_guard",()=>{
            using(var f=new Doc136RecoveryFixture()){PruebaTemporalRecepcionImportacion old;using(var guard=f.Source.Store.AbrirExclusionRecepcion(f.State.Lot.Contexto,f.State.Attempt))old=guard.Examinar();using(var guard=f.Source.Store.AbrirExclusionRecepcion(f.State.Lot.Contexto,f.State.Attempt)){Rejected("CONFLICTO_REVISION",()=>guard.ValidarPrueba(f.State.Lot.Contexto,f.State.Attempt,old));var current=guard.Examinar();guard.ValidarPrueba(f.State.Lot.Contexto,f.State.Attempt,current);var next=guard.Examinar();Rejected("CONFLICTO_REVISION",()=>guard.ValidarPrueba(f.State.Lot.Contexto,f.State.Attempt,current));guard.ValidarPrueba(f.State.Lot.Contexto,f.State.Attempt,next);}}
        });
        run("legacy_absence_and_age_never_authorize_close",()=>{
            foreach(var state in new[]{"RECIBIENDO","PENDIENTE_VERIFICACION","DETENIDO"})using(var f=new Doc136RecoveryFixture()){f.State.Lot.Estado=state;f.State.Lot.DetencionSolicitada=state!="RECIBIENDO";f.State.Attempt.EjecutorRef="WEB_"+new string('a',32);f.State.Attempt.InicioUtc="2000-01-01T00:00:00Z";var query=f.Query();Check(query.acciones.Count==0&&query.motivoCodigo=="PROTOCOLO_NO_ACREDITADO","DOC136 historical diagnosis was masked by lot stop or absence");Rejected("CONFLICTO_REVISION",()=>f.Service.RecuperarRecepcion(f.Command()));Check(f.State.File.IntentoActivoId!=null&&f.Repository.RecoveryCommits==0&&f.State.Lot.Estado==state&&f.State.Lot.DetencionSolicitada==(state!="RECIBIENDO"),"DOC136 historical attempt or lot was changed");}
        });
        run("legacy_complete_can_be_verified_with_positive_evidence",()=>{
            using(var f=new Doc136RecoveryFixture(2)){f.State.Attempt.EjecutorRef="WEB_"+new string('a',32);Check(f.Query().acciones.SequenceEqual(new[]{"VERIFICAR"}),"DOC136 legacy positive evidence was denied");f.Service.RecuperarRecepcion(f.Command("VERIFICAR"));Check(f.State.File.EstadoRecepcion=="RECIBIDO","DOC136 legacy complete not confirmed");}
        });
        run("documental_history_or_missing_proof_blocks_negative_recovery",()=>{
            foreach(bool known in new[]{true,false})using(var f=new Doc136RecoveryFixture()){f.Repository.RecoveryActivityKnown=known;f.Repository.RecoveryHasActivity=known;Check(f.Query().acciones.Count==0,"DOC136 absence bypassed documental history proof");Rejected("CONFLICTO_REVISION",()=>f.Service.RecuperarRecepcion(f.Command()));Check(f.Repository.RecoveryCommits==0&&f.State.File.IntentoActivoId!=null,"DOC136 documental uncertainty cleared");}
        });
        run("known_document_identity_or_registered_receipt_prevents_close",()=>{
            foreach(bool document in new[]{true,false})using(var f=new Doc136RecoveryFixture()){if(document)f.State.File.Resultado=new ResultadoEfectoImportacion{DocumentoId="900"};else f.State.File.StagingRef="";Check(f.Query().acciones.Count==0,"DOC136 existing persistence bypassed");Rejected("CONFLICTO_REVISION",()=>f.Service.RecuperarRecepcion(f.Command()));}
        });
        run("stale_revisions_or_replaced_active_attempt_are_rejected",()=>{
            foreach(int field in new[]{0,1,2})using(var f=new Doc136RecoveryFixture()){var command=f.Command();if(field==0)f.State.File.Revision++;else if(field==1)f.State.Lot.Revision++;else f.State.File.IntentoActivoId="51";Rejected("CONFLICTO_REVISION",()=>f.Service.RecuperarRecepcion(command));Check(f.Repository.RecoveryCommits==0,"DOC136 stale capability was used");}
        });
        run("complete_or_ambiguous_original_cannot_be_closed_as_absent",()=>{
            using(var f=new Doc136RecoveryFixture(2)){var file=f.Source.Receipt.Completed().Single();var command=f.Command();Rejected("CONFLICTO_REVISION",()=>f.Service.RecuperarRecepcion(command));File.WriteAllText(Path.ChangeExtension(file,"part"),"fixture ambiguity");Check(f.Query().clasificacion=="AMBIGUO"&&f.Query().acciones.Count==0,"DOC136 ambiguous original offered recovery");Rejected("CONFLICTO_REVISION",()=>f.Service.RecuperarRecepcion(f.Command()));Check(f.Source.Receipt.Completed().Length==1&&f.Parts().Length==1,"DOC136 ambiguous originals removed");}
        });
        run("repair_preserves_a_stopped_lot_and_does_not_offer_send",()=>{
            using(var f=new Doc136RecoveryFixture()){f.State.Lot.Estado="DETENIDO";f.State.Lot.DetencionSolicitada=true;f.Service.RecuperarRecepcion(f.Command());var query=f.Query();Check(f.State.Lot.Estado=="DETENIDO"&&f.State.Lot.DetencionSolicitada&&query.acciones.Count==0&&query.motivoCodigo=="LOTE_DETENIDO","DOC136 recovery implicitly resumed a stopped lot");}
        });
        run("unknown_rejection_is_not_reselectable",()=>{
            using(var f=new Doc136RecoveryFixture()){f.State.File.EstadoRecepcion="RECHAZADO";f.State.File.IntentoActivoId=null;f.State.Attempt.Estado="RECHAZADO";f.State.Attempt.FinUtc="2026-12-21T00:00:00Z";f.State.Attempt.Resultado=new ResultadoEfectoImportacion{Estado="RECHAZADO",Codigo="UNKNOWN_PRIVATE_REJECTION"};Check(f.Query().acciones.Count==0,"DOC136 arbitrary rejected receipt offered resend");f.State.Attempt.Resultado.Codigo="RECEPCION_OCUPADA";Check(f.Query().acciones.SequenceEqual(new[]{"REENVIAR"}),"DOC136 known no-effect rejection cannot be reselected");}
        });
        run("decision_guard_is_retained_through_the_commit_boundary",()=>{
            using(var f=new Doc136RecoveryFixture(1)){f.Repository.BeforeRecoveryCommit=f.Source.Busy;f.Service.RecuperarRecepcion(f.Command());Check(f.Repository.RecoveryCommits==1,"DOC136 guarded decision not committed");using(var guard=f.Source.Store.AbrirExclusionRecepcion(f.State.Lot.Contexto,f.State.Attempt))guard.Validar();}
        });
        Console.WriteLine("DOC136 receipt recovery native cases: "+cases);
    }
}
