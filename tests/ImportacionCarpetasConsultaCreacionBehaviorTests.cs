using System;
using System.Linq;
public static partial class ImportacionCarpetasBehaviorTests {
    sealed class Doc136CreationQueryFixture : IDisposable,IControlLoteImportacionRepository {
        public CreationPhaseFixture Source=new CreationPhaseFixture();public bool Allowed=true,SameIdentity=true;public int Reads,Verifies,Saves;
        public VistaReconciliacionImportacion View;
        public CoordinadorImportacionCarpetas Coordinator;
        public Doc136CreationQueryFixture(){
            Source.ThrowWriter=true;Source.Run();View=new VistaReconciliacionImportacion{Lote=Source.Stage.View.Lote,Plan=Source.Stage.View.Plan,Raiz=Source.Stage.View.Raiz,Intento=Source.Attempt};
            View.Plan.Resultado.Elementos.Clear();View.Plan.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="RAIZ",RaizIdCliente=View.Raiz.ClienteRaizId,Valores=ReceiptClone(View.Raiz.ValoresPlan)});
            Coordinator=new CoordinadorImportacionCarpetas(()=>{var c=ReceiptClone(View.Lote.Contexto);if(!SameIdentity)c.UsuarioRef="999";return c;},this,n=>ReceiptClone(View.Lote.Contexto),(c,config)=>{if(!Allowed)throw new PerfilImportacionException("ACCESO_DENEGADO","Synthetic revoked");},
                (c,l,i)=>{Reads++;return ReceiptClone(View);},v=>{Verifies++;throw new Exception("Query must not invoke verifier");},(v,r)=>{Saves++;throw new Exception("Query must not save");});
        }
        public ConsultaRecuperacionCreacionResultado Read(){return Coordinator.ConsultarRecuperacionCreacion(new ConsultarRecuperacionCreacionSolicitud{loteId="20",raizId="40",intentoId="50"});}
        public ContextoImportacionCarpetas ObtenerContextoLote(ContextoImportacionCarpetas c,string id){if(c.UsuarioRef!=View.Lote.Contexto.UsuarioRef||c.AmbitoRef!=View.Lote.Contexto.AmbitoRef||id!=View.Lote.LoteId)throw new PerfilImportacionException("ACCESO_DENEGADO","Synthetic foreign context");return ReceiptClone(View.Lote.Contexto);}
        public LoteImportacionCarpetas ObtenerLote(ContextoImportacionCarpetas c,string id){throw new Exception("Query must not use mutable control repository");}
        public IntentoImportacionCarpetas ReservarIntento(ContextoImportacionCarpetas c,ReclamacionImportacionCarpetas r){throw new Exception("Query must not claim");}
        public LoteImportacionCarpetas SolicitarDetencion(ContextoImportacionCarpetas c,string id,uint rev){throw new Exception("Query must not stop");}
        public void Dispose(){Source.Dispose();}
    }
    public static void RunDoc136CreationQuery(){
        int count=0;Action<string,Action> run=(name,work)=>{work();count++;Console.WriteLine("DOC136 creation query PASS "+name);};
        run("observed_identity_is_available_without_verifying_or_writing",()=>{using(var f=new Doc136CreationQueryFixture()){var before=PerfilImportacionJson.Escribir(f.View);var writers=f.Source.Writers;var r=f.Read();Check(r.accionDisponible=="VERIFICAR"&&r.motivoCodigo=="CREACION_IDENTIDAD_OBSERVADA"&&r.expedienteId=="60"&&r.relacionNivelId=="70"&&r.loteId=="20"&&r.raizId=="40"&&r.intentoId=="50"&&r.revisionLote==f.View.Lote.Revision&&r.revisionRaiz==f.View.Raiz.Revision,"DOC136 observed creation not projected");Check(f.Verifies==0&&f.Saves==0&&f.Source.Writers==writers&&PerfilImportacionJson.Escribir(f.View)==before,"DOC136 creation query has effects");}});
        run("missing_observed_identity_requires_assistance",()=>{using(var f=new Doc136CreationQueryFixture()){f.View.Intento.Resultado.Expediente=null;var r=f.Read();Check(r.accionDisponible=="ASISTIDA"&&r.expedienteId==null&&r.relacionNivelId==null&&r.motivoCodigo=="CREACION_SIN_PRUEBA_SUFICIENTE"&&f.Verifies==0&&f.Saves==0,"DOC136 query fabricated identity");}});
        run("incomplete_creation_evidence_does_not_grant_verification",()=>{using(var f=new Doc136CreationQueryFixture()){f.View.Intento.Resultado.Creacion.CicloArchivoId=null;Check(f.Read().accionDisponible=="ASISTIDA","DOC136 missing creation evidence ignored");}});
        run("reserved_creation_only_requests_fresh_audited_lot_state",()=>{using(var f=new Doc136CreationQueryFixture()){f.Source.EnableResume();f.View=new VistaReconciliacionImportacion{Lote=f.Source.Stage.View.Lote,Plan=f.Source.Stage.View.Plan,Raiz=f.Source.Stage.View.Raiz,Intento=f.Source.Attempt};var r=f.Read();Check(r.accionDisponible=="CONSULTAR_LOTE"&&r.motivoCodigo=="CREACION_RESERVA_SIN_INICIO"&&r.expedienteId==null&&f.Verifies==0&&f.Saves==0,"DOC136 reserve query granted execution or identity");}});
        run("invalid_reserved_claim_does_not_offer_resumption",()=>{using(var f=new Doc136CreationQueryFixture()){f.Source.EnableResume();f.View=new VistaReconciliacionImportacion{Lote=f.Source.Stage.View.Lote,Plan=f.Source.Stage.View.Plan,Raiz=f.Source.Stage.View.Raiz,Intento=f.Source.Attempt};f.View.Intento.TokenReclamacion="bad";Check(f.Read().accionDisponible=="ASISTIDA"&&f.Verifies==0&&f.Saves==0,"DOC136 malformed reserve accepted");}});
        run("another_root_is_rejected",()=>{using(var f=new Doc136CreationQueryFixture()){Rejected("CONFLICTO_REVISION",()=>f.Coordinator.ConsultarRecuperacionCreacion(new ConsultarRecuperacionCreacionSolicitud{loteId="20",raizId="41",intentoId="50"}));Check(f.Verifies==0&&f.Saves==0,"DOC136 wrong root reached effects");}});
        run("malformed_request_does_not_read_repository",()=>{using(var f=new Doc136CreationQueryFixture()){Rejected("SOLICITUD_INVALIDA",()=>f.Coordinator.ConsultarRecuperacionCreacion(new ConsultarRecuperacionCreacionSolicitud{loteId="20",raizId="40",intentoId="bad"}));Check(f.Reads==0,"DOC136 malformed request read evidence");}});
        run("permission_revocation_does_not_disclose_identity",()=>{using(var f=new Doc136CreationQueryFixture()){f.Allowed=false;Rejected("ACCESO_DENEGADO",()=>f.Read());Check(f.Verifies==0&&f.Saves==0,"DOC136 denied query has effects");}});
        run("another_actor_does_not_reach_evidence_reader",()=>{using(var f=new Doc136CreationQueryFixture()){f.SameIdentity=false;Rejected("ACCESO_DENEGADO",()=>f.Read());Check(f.Reads==0,"DOC136 foreign actor read evidence");}});
        run("documentary_intent_cannot_be_classified_as_creation",()=>{using(var f=new Doc136CreationQueryFixture()){f.View.Intento.Fase="ALMACENAR";Rejected("CONFLICTO_REVISION",()=>f.Read());Check(f.Verifies==0&&f.Saves==0,"DOC136 documentary intent reached effects");}});
        run("confirmed_identity_returns_the_existing_result_without_verifier",()=>{using(var f=new Doc136CreationQueryFixture()){f.View.Intento.Estado="CONFIRMADO";f.View.Intento.FinUtc="2026-12-22T00:00:00Z";f.View.Intento.Resultado.Estado="CONFIRMADO";f.View.Intento.Resultado.Codigo="EXPEDIENTE_CONFIRMADO";f.View.Raiz.IdentidadExpediente=ReceiptClone(f.View.Intento.Resultado.Expediente);f.View.Raiz.IntentoActivoId=null;f.View.Raiz.Estado="EXPEDIENTE_CONFIRMADO";var r=f.Read();Check(r.accionDisponible=="CONSULTAR_LOTE"&&r.motivoCodigo=="CREACION_YA_CONFIRMADA"&&r.expedienteId=="60"&&r.relacionNivelId=="70"&&f.Verifies==0&&f.Saves==0,"DOC136 confirmed identity changed");}});
        Console.WriteLine("DOC136 creation query native cases: "+count);
    }
}
