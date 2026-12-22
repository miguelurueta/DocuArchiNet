using System;
using System.Reflection;
public static partial class ImportacionCarpetasBehaviorTests {
    static ConsultaConfirmacionImportacionResultado ConfirmationDecision(ConfirmacionLecturaImportacion read){
        try{return (ConsultaConfirmacionImportacionResultado)typeof(ServicioConsultaImportacion).GetMethod("ProyectarDecisionConfirmacion",BindingFlags.NonPublic|BindingFlags.Static).Invoke(null,new object[]{read,"7",new DateTime(2026,12,22,12,0,0,DateTimeKind.Utc)});}catch(TargetInvocationException e){throw e.InnerException;}
    }
    static ConfirmacionLecturaImportacion ConfirmationRead(){return new ConfirmacionLecturaImportacion{DecisionSerializada=true,Plan=new PlanImportacionCarpetas{PlanId="17",Estado="REVISABLE",Revision=5,Huella=new string('a',64),ExpiraUtc="2026-12-22T13:00:00.000Z",Resultado=new ResultadoPreparacionImportacion{PuedeConfirmar=true}}};}
    public static void RunDoc136ConfirmationDecisions(){
        int count=0;Action<string,Action> run=(name,work)=>{work();count++;Console.WriteLine("DOC136 confirmation PASS "+name);};
        run("same_plan_requires_serialized_negative_evidence",()=>{var read=ConfirmationRead();var result=ConfirmationDecision(read);Check(!result.confirmada&&result.loteId==null&&result.decisionVersion==1&&result.accionDisponible=="REINTENTAR_CONFIRMACION"&&result.planId=="17"&&result.nivelRef=="7"&&result.revisionEsperada==5&&result.planHashEsperado==new string('a',64),"DOC136 retry decision invalid");});
        run("unserialized_negative_is_not_retry_permission",()=>{var read=ConfirmationRead();read.DecisionSerializada=false;var result=ConfirmationDecision(read);Check(result.accionDisponible=="DIAGNOSTICO"&&result.revisionEsperada==null&&result.planHashEsperado==null,"DOC136 negative read grants retry");});
        run("confirmed_lot_is_returned_even_after_plan_expiration",()=>{var read=ConfirmationRead();read.Plan.Estado="CONFIRMADO";read.Plan.ExpiraUtc="2026-12-01T13:00:00.000Z";read.Lote=new LoteImportacionCarpetas{LoteId="20",PlanId="17"};var result=ConfirmationDecision(read);Check(result.confirmada&&result.loteId=="20"&&result.accionDisponible=="CONSULTAR_LOTE"&&result.revisionEsperada==null&&result.planHashEsperado==null,"DOC136 confirmed lot lost");});
        run("expired_serialized_plan_allows_new_review_without_confirming",()=>{var read=ConfirmationRead();read.Plan.ExpiraUtc="2026-12-22T11:59:59.999Z";var result=ConfirmationDecision(read);Check(!result.confirmada&&result.accionDisponible=="PREPARAR_REVISION"&&result.motivoCodigo=="PLAN_VENCIDO_SIN_LOTE"&&read.Plan.Estado=="REVISABLE"&&read.Plan.Revision==5,"DOC136 query changed plan");});
        run("exact_expiration_is_expired",()=>{var read=ConfirmationRead();read.Plan.ExpiraUtc="2026-12-22T12:00:00.000Z";Check(ConfirmationDecision(read).accionDisponible=="PREPARAR_REVISION","DOC136 expiration boundary");});
        foreach(var state in new[]{"CONFIRMADO","INVALIDADO","EXPIRADO","DESCONOCIDO"}){var copy=state;run("state_"+copy+"_does_not_grant_negative_retry",()=>{var read=ConfirmationRead();read.Plan.Estado=copy;Check(ConfirmationDecision(read).accionDisponible=="DIAGNOSTICO","DOC136 bad state grants retry");});}
        foreach(var date in new[]{"not-a-date","2026-12-22","2026-99-22T13:00:00Z",null}){var copy=date;run("invalid_expiration_has_no_negative_proof_"+count,()=>{var read=ConfirmationRead();read.Plan.ExpiraUtc=copy;Check(ConfirmationDecision(read).accionDisponible=="DIAGNOSTICO","DOC136 bad expiry grants retry");});}
        run("missing_or_invalid_fingerprint_cannot_create_command",()=>{foreach(var hash in new[]{null,"x",new string('A',64)}){var read=ConfirmationRead();read.Plan.Huella=hash;var result=ConfirmationDecision(read);Check(result.accionDisponible=="DIAGNOSTICO"&&result.planHashEsperado==null,"DOC136 bad fingerprint");}});
        run("revision_outside_mutation_range_has_no_retry",()=>{foreach(var revision in new[]{0u,uint.MaxValue}){var read=ConfirmationRead();read.Plan.Revision=revision;Check(ConfirmationDecision(read).accionDisponible=="DIAGNOSTICO","DOC136 bad revision");}});
        run("blocked_review_remains_diagnostic",()=>{var read=ConfirmationRead();read.Plan.Resultado.PuedeConfirmar=false;Check(ConfirmationDecision(read).accionDisponible=="DIAGNOSTICO","DOC136 blocked plan");});
        Console.WriteLine("DOC136 confirmation native cases: "+count);
    }
}
