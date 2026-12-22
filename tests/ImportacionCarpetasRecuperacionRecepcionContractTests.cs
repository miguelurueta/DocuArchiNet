using System;
using System.Data;
using System.Linq;
using System.Reflection;

public static partial class ImportacionCarpetasBehaviorTests {
    sealed partial class Doc136CooperativeRepository : IResultadoRecuperacionRecepcionRepository {
        public int ResultReads;public Func<ConsultarResultadoRecuperacionRecepcionSolicitud,ConsultaResultadoRecuperacionRecepcionResultado> ResultReader;
        public ConsultaResultadoRecuperacionRecepcionResultado ConsultarResultadoRecuperacionRecepcion(ContextoImportacionCarpetas c,ConsultarResultadoRecuperacionRecepcionSolicitud request){
            Base.ObtenerLote(c,request.loteId);Base.ObtenerArchivo(c,request.loteId,request.archivoId);ResultReads++;
            return ResultReader!=null?ResultReader(request):new ConsultaResultadoRecuperacionRecepcionResultado{loteId=request.loteId,archivoId=request.archivoId,claveOperacion=request.claveOperacion};
        }
    }
    static ServicioRecepcionImportacion Doc136ResultService(Doc136CooperativeFixture f,Func<ContextoImportacionCarpetas> identity=null,Func<string,ContextoImportacionCarpetas> destination=null,Action<ContextoImportacionCarpetas,ConfiguracionPerfilImportacion> authorize=null){
        var r=f.Receipt.Resources;return new ServicioRecepcionImportacion(identity??(()=>r.Adapter.Resolver(r.Http)),f.Repository,destination??(level=>r.Adapter.ResolverDestino(r.Http,level,"RECIBIR_ARCHIVO")),authorize??((c,s)=>r.Adapter.AutorizarRecursos(r.Http,c,s,"RECIBIR_ARCHIVO")),f.Receipt.Limits,(l,a)=>{throw new Exception("DOC136 result query must not open staging");});
    }
    static ConsultarResultadoRecuperacionRecepcionSolicitud Doc136ResultRequest(){return new ConsultarResultadoRecuperacionRecepcionSolicitud{loteId="20",archivoId="30",claveOperacion="recover_key_1"};}
    static string Doc136Fingerprint(object value){return (string)typeof(RecuperacionRecepcionImportacion).GetMethod("Huella",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{value});}
    static RecuperarRecepcionSolicitud Doc136RecoveryRequest(){return new RecuperarRecepcionSolicitud{loteId="20",archivoId="30",intentoId="50",revisionLoteEsperada=2,revisionArchivoEsperada=2,claveOperacion="recover_key_1",accion="VERIFICAR"};}
    sealed class Doc136RecoveryReadFixture : IDisposable {
        public readonly ReceiptFixture Receipt=new ReceiptFixture();public readonly RegistroRecuperacionRecepcionImportacion Record;public DataTable Rows;public string Sql;public object[] Parameters;public int Reads;
        public Doc136RecoveryReadFixture(bool close=false){
            Receipt.Repository.Lot.Revision=100;Receipt.Repository.File.Revision=100;
            Record=new RegistroRecuperacionRecepcionImportacion{LoteId="20",ArchivoId="30",IntentoId="50",ClaveOperacion="recover_key_1",SolicitudHash=Doc136Fingerprint(Doc136RecoveryRequest()),ContextoHash=Doc136Fingerprint(Receipt.Repository.Lot.Contexto),SnapshotHash=Receipt.Repository.Lot.Snapshot.Huella,Accion=close?"CERRAR_SIN_EFECTOS":"VERIFICAR",RevisionLoteAnterior=2,RevisionLoteNueva=3,RevisionArchivoAnterior=2,RevisionArchivoNueva=3};
            Record.Resultado=new RecuperacionRecepcionResultado{loteId="20",archivoId="30",intentoId="50",claveOperacion=Record.ClaveOperacion,accion=Record.Accion,estado=close?"CERRADA_SIN_EFECTOS":"VERIFICADA",codigo=close?"RECEPCION_CERRADA_SIN_EFECTOS":"ARCHIVO_RECIBIDO",estadoRecepcion=close?"RECHAZADO":"RECIBIDO",estadoEfecto="NO_INICIADO",revisionLote=3,revisionArchivo=3};
            Reset();
        }
        public void Reset(){Rows=new DataTable();Rows.Columns.Add("codigo",typeof(string));Rows.Columns.Add("intento_id",typeof(string));Rows.Columns.Add("detalle_doc",typeof(string));Rows.Rows.Add(Record.Resultado.codigo,Record.IntentoId,PerfilImportacionJson.Escribir(Record));}
        public RegistroRecuperacionRecepcionImportacion Read(string hash=null,string key="recover_key_1"){
            Func<string,object[],DataTable> reader=(sql,args)=>{Reads++;Sql=sql;Parameters=args;return Rows;};
            return (RegistroRecuperacionRecepcionImportacion)RepositoryHelper("LeerHistorialRecuperacionRecepcion",Receipt.Repository.Lot,Receipt.Repository.File,key,hash,reader);
        }
        public object Param(string name){for(int i=0;i<Parameters.Length;i+=2)if((string)Parameters[i]==name)return Parameters[i+1];throw new Exception("DOC136 parameter missing "+name);}
        public void Dispose(){Receipt.Dispose();}
    }
    public static void RunContratosRecuperacionRecepcionDoc136(){
        int cases=0;Action<string,Action> run=(name,body)=>{body();cases++;Console.WriteLine("DOC136 recovery contract PASS "+name);};
        run("commands_roundtrip_both_explicit_actions",()=>{
            foreach(var action in new[]{"VERIFICAR","CERRAR_SIN_EFECTOS"}){var request=Doc136RecoveryRequest();request.accion=action;var roundtrip=PerfilImportacionJson.Leer<RecuperarRecepcionSolicitud>(PerfilImportacionJson.Escribir(request));RecuperacionRecepcionImportacion.ValidarRecuperacion(roundtrip);Check(roundtrip.accion==action&&roundtrip.revisionArchivoEsperada==2,"DOC136 request roundtrip changed");}
        });
        run("query_allows_only_an_optional_valid_attempt_reference",()=>{
            var request=new ConsultarRecuperacionRecepcionSolicitud{loteId="20",archivoId="30"};RecuperacionRecepcionImportacion.ValidarConsulta(request);request.intentoId="50";RecuperacionRecepcionImportacion.ValidarConsulta(request);request.intentoId="";Rejected("SOLICITUD_INVALIDA",()=>RecuperacionRecepcionImportacion.ValidarConsulta(request));
        });
        run("invalid_resource_references_are_rejected",()=>{
            foreach(var value in new[]{null,"","0","-1","4294967296","20 OR 1=1","../20"}){var request=Doc136RecoveryRequest();request.loteId=value;Rejected("SOLICITUD_INVALIDA",()=>RecuperacionRecepcionImportacion.ValidarRecuperacion(request));request=Doc136RecoveryRequest();request.archivoId=value;Rejected("SOLICITUD_INVALIDA",()=>RecuperacionRecepcionImportacion.ValidarRecuperacion(request));}
        });
        run("missing_revision_or_unknown_action_never_selects_a_default_action",()=>{
            foreach(var action in new[]{null,"","verificar","REENVIAR","CERRAR"}){var request=Doc136RecoveryRequest();request.accion=action;Rejected("SOLICITUD_INVALIDA",()=>RecuperacionRecepcionImportacion.ValidarRecuperacion(request));}
            var missing=Doc136RecoveryRequest();missing.revisionArchivoEsperada=0;Rejected("SOLICITUD_INVALIDA",()=>RecuperacionRecepcionImportacion.ValidarRecuperacion(missing));missing=Doc136RecoveryRequest();missing.revisionLoteEsperada=0;Rejected("SOLICITUD_INVALIDA",()=>RecuperacionRecepcionImportacion.ValidarRecuperacion(missing));
        });
        run("operation_key_rejects_whitespace_wildcards_and_oversize",()=>{
            foreach(var key in new[]{null,""," ","key%","key=","key' OR 1=1",new string('a',65)}){var request=new ConsultarResultadoRecuperacionRecepcionSolicitud{loteId="20",archivoId="30",claveOperacion=key};Rejected("SOLICITUD_INVALIDA",()=>RecuperacionRecepcionImportacion.ValidarConsultaResultado(request));}
            Check(RecuperacionRecepcionImportacion.ClaveValida("key-with_underscore-0123"),"DOC136 valid operation key rejected");
        });
        run("json_contract_does_not_accept_private_tokens_or_paths",()=>{
            var json=PerfilImportacionJson.Escribir(Doc136RecoveryRequest());foreach(var property in new[]{"tokenReclamacion","stagingRef","ruta"}){
                bool denied=false;try{PerfilImportacionJson.Leer<RecuperarRecepcionSolicitud>(json.Substring(0,json.Length-1)+",\""+property+"\":\"PRIVATE_VALUE\"}");}catch(PerfilImportacionException){denied=true;}Check(denied,"DOC136 private property accepted "+property);
            }
            Check(!json.Contains("token")&&!json.Contains("ruta"),"DOC136 public request includes private fields");
        });
        run("missing_audit_is_not_a_permission_to_retry",()=>{
            using(var f=new Doc136RecoveryReadFixture()){f.Rows.Rows.Clear();Check(f.Read()==null,"DOC136 absent audit invented result");var result=new ConsultaResultadoRecuperacionRecepcionResultado{loteId="20",archivoId="30",claveOperacion="recover_key_1"};Check(result.estado=="SIN_RESULTADO_CONFIRMADO"&&result.resultado==null&&!PerfilImportacionJson.Escribir(result).Contains("acciones"),"DOC136 absence authorized another operation");}
        });
        run("confirmed_verification_result_replays_after_later_revisions",()=>{
            using(var f=new Doc136RecoveryReadFixture()){var result=f.Read(f.Record.SolicitudHash);Check(PerfilImportacionJson.Escribir(result.Resultado)==PerfilImportacionJson.Escribir(f.Record.Resultado),"DOC136 replay altered original result");var again=f.Read(f.Record.SolicitudHash);Check(PerfilImportacionJson.Escribir(result)==PerfilImportacionJson.Escribir(again),"DOC136 replay not deterministic");}
        });
        run("closed_receipt_result_remains_distinct_from_a_received_document",()=>{
            using(var f=new Doc136RecoveryReadFixture(true)){var result=f.Read(f.Record.SolicitudHash).Resultado;Check(result.estado=="CERRADA_SIN_EFECTOS"&&result.estadoRecepcion=="RECHAZADO"&&result.estadoEfecto=="NO_INICIADO","DOC136 close replay became documental completion");}
        });
        run("same_key_with_different_request_hash_is_a_conflict",()=>{
            using(var f=new Doc136RecoveryReadFixture()){var other=Doc136RecoveryRequest();other.accion="CERRAR_SIN_EFECTOS";Rejected("CONFLICTO_REVISION",()=>f.Read(Doc136Fingerprint(other)));}
        });
        run("query_scopes_actor_lot_file_and_escapes_literal_underscore",()=>{
            using(var f=new Doc136RecoveryReadFixture()){f.Read();Check(f.Sql.Contains("lote_id=@lote")&&f.Sql.Contains("recurso_id=@archivo")&&f.Sql.Contains("actor_ref=@actor")&&f.Sql.Contains("accion=@accion")&&f.Sql.Contains("intento_id IS NOT NULL")&&f.Sql.Contains("LIMIT 2")&&f.Sql.Contains("ESCAPE '='")&&!f.Sql.Contains("JSON_"),"DOC136 result query lost scope or MySQL51 compatibility");Check(Convert.ToString(f.Param("@lote"))=="20"&&Convert.ToString(f.Param("@archivo"))=="30"&&(string)f.Param("@actor")==f.Receipt.Repository.Lot.Contexto.UsuarioRef&&((string)f.Param("@filtro")).Contains("recover=_key=_1"),"DOC136 private audit key not parameterized literally");}
        });
        run("foreign_or_future_audit_is_rejected",()=>{
            Action<RegistroRecuperacionRecepcionImportacion>[] mutations={r=>r.LoteId="21",r=>r.ArchivoId="31",r=>r.ContextoHash=new string('a',64),r=>r.SnapshotHash=new string('b',64),r=>r.RevisionLoteNueva=101,r=>r.RevisionArchivoNueva=101,r=>r.Version=2};
            foreach(var mutate in mutations)using(var f=new Doc136RecoveryReadFixture()){mutate(f.Record);f.Reset();Rejected("CONFLICTO_REVISION",()=>f.Read());}
        });
        run("inconsistent_public_outcome_is_rejected",()=>{
            Action<RecuperacionRecepcionResultado>[] mutations={r=>r.archivoId="31",r=>r.intentoId="51",r=>r.estadoEfecto="CONFIRMADO",r=>r.estadoRecepcion="INCIERTO",r=>r.accion="CERRAR_SIN_EFECTOS",r=>r.codigo="PRIVATE_CODE",r=>r.revisionArchivo=4};
            foreach(var mutate in mutations)using(var f=new Doc136RecoveryReadFixture()){mutate(f.Record.Resultado);f.Reset();Rejected("CONFLICTO_REVISION",()=>f.Read());}
        });
        run("duplicate_audits_cannot_be_selected_arbitrarily",()=>{
            using(var f=new Doc136RecoveryReadFixture()){f.Rows.ImportRow(f.Rows.Rows[0]);Rejected("CONFLICTO_REVISION",()=>f.Read());}
        });
        run("event_metadata_must_match_its_private_record",()=>{
            using(var f=new Doc136RecoveryReadFixture()){f.Rows.Rows[0]["intento_id"]="51";Rejected("CONFLICTO_REVISION",()=>f.Read());f.Reset();f.Rows.Rows[0]["codigo"]="OTHER";Rejected("CONFLICTO_REVISION",()=>f.Read());}
        });
        run("invalid_key_does_not_reach_the_reader",()=>{
            using(var f=new Doc136RecoveryReadFixture()){Rejected("SOLICITUD_INVALIDA",()=>f.Read(key:"key%"));Check(f.Reads==0,"DOC136 invalid key reached SQL reader");}
        });
        run("authorized_result_query_does_not_access_staging_or_mutate_control",()=>{
            using(var f=new Doc136CooperativeFixture()){var response=Doc136ResultService(f).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest());Check(response.estado=="SIN_RESULTADO_CONFIRMADO"&&f.Repository.ResultReads==1&&f.Receipt.Repository.Events==0&&f.Receipt.Repository.Reservations==0&&f.Receipt.Repository.Commits==0&&!System.IO.Directory.Exists(System.IO.Path.Combine(f.Receipt.Root,"App_Data")),"DOC136 result query caused effects");}
        });
        run("historical_result_is_readable_after_current_document_completion",()=>{
            using(var f=new Doc136CooperativeFixture())using(var evidence=new Doc136RecoveryReadFixture()){
                f.Receipt.Repository.File.EstadoRecepcion="RECIBIDO";f.Receipt.Repository.File.EstadoEfecto="CONFIRMADO";
                f.Repository.ResultReader=request=>new ConsultaResultadoRecuperacionRecepcionResultado{loteId=request.loteId,archivoId=request.archivoId,claveOperacion=request.claveOperacion,estado="REGISTRADO",resultado=evidence.Record.Resultado};
                var response=Doc136ResultService(f).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest());Check(response.estado=="REGISTRADO"&&response.resultado.estado=="VERIFICADA"&&f.Receipt.Repository.File.EstadoEfecto=="CONFIRMADO"&&f.Receipt.Repository.Events==0,"DOC136 historical result blocked or reset document");
            }
        });
        run("foreign_user_cannot_query_a_recovery_result",()=>{
            using(var f=new Doc136CooperativeFixture()){var identity=ReceiptClone(f.Receipt.Repository.Lot.Contexto);identity.UsuarioRef="999";Rejected("ACCESO_DENEGADO",()=>Doc136ResultService(f,()=>identity).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));Check(f.Repository.ResultReads==0,"DOC136 foreign user reached result reader");}
        });
        run("foreign_tenant_cannot_query_a_recovery_result",()=>{
            using(var f=new Doc136CooperativeFixture()){var identity=ReceiptClone(f.Receipt.Repository.Lot.Contexto);identity.AmbitoRef="999";Rejected("ACCESO_DENEGADO",()=>Doc136ResultService(f,()=>identity).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));Check(f.Repository.ResultReads==0,"DOC136 foreign tenant reached result reader");}
        });
        run("different_destination_level_is_denied",()=>{
            using(var f=new Doc136CooperativeFixture()){var target=ReceiptClone(f.Receipt.Repository.Lot.Contexto);target.NivelRef="999";Rejected("ACCESO_DENEGADO",()=>Doc136ResultService(f,destination:level=>target).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));Check(f.Repository.ResultReads==0,"DOC136 other destination reached result reader");}
        });
        run("changed_destination_seal_or_route_is_not_rebound",()=>{
            foreach(bool seal in new[]{true,false})using(var f=new Doc136CooperativeFixture()){var target=ReceiptClone(f.Receipt.Repository.Lot.Contexto);if(seal)target.SelloDestino=new string('b',64);else target.RutaCanonica="OTHER_PRIVATE_ROUTE";Rejected("CONFLICTO_REVISION",()=>Doc136ResultService(f,destination:level=>target).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));Check(f.Repository.ResultReads==0,"DOC136 destination rebound during lookup");}
        });
        run("revoked_import_permission_prevents_result_read",()=>{
            using(var f=new Doc136CooperativeFixture()){var identity=ReceiptClone(f.Receipt.Repository.Lot.Contexto);identity.PuedeImportar=false;Rejected("ACCESO_DENEGADO",()=>Doc136ResultService(f,()=>identity).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));Check(f.Repository.ResultReads==0,"DOC136 revoked role read result");}
        });
        run("resource_authorizer_runs_before_the_result_reader",()=>{
            using(var f=new Doc136CooperativeFixture()){Rejected("ACCESO_DENEGADO",()=>Doc136ResultService(f,authorize:(c,s)=>{throw new PerfilImportacionException("ACCESO_DENEGADO","fixture revoked resource");}).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));Check(f.Repository.ResultReads==0,"DOC136 result read before resource authorization");}
        });
        run("mis_scoped_port_result_cannot_be_published",()=>{
            foreach(bool nested in new[]{true,false})using(var f=new Doc136CooperativeFixture())using(var evidence=new Doc136RecoveryReadFixture()){
                f.Repository.ResultReader=request=>{var result=new ConsultaResultadoRecuperacionRecepcionResultado{loteId="20",archivoId="30",claveOperacion=request.claveOperacion,estado="REGISTRADO",resultado=evidence.Record.Resultado};if(nested)result.resultado.archivoId="31";else result.archivoId="31";return result;};
                Rejected("CAPACIDAD_NO_DISPONIBLE",()=>Doc136ResultService(f).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));
            }
        });
        run("missing_session_preserves_its_error_and_does_not_read_history",()=>{
            using(var f=new Doc136CooperativeFixture()){Rejected("SESION_REQUERIDA",()=>Doc136ResultService(f,identity:()=>{throw new PerfilImportacionException("SESION_REQUERIDA","fixture missing session");}).ConsultarResultadoRecuperacionRecepcion(Doc136ResultRequest()));Check(f.Repository.ResultReads==0,"DOC136 expired session read history");}
        });
        Console.WriteLine("DOC136 recovery contract native cases: "+cases);
    }
}
