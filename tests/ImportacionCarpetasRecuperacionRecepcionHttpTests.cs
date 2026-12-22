using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Web;
using System.Web.Services;

public static partial class ImportacionCarpetasBehaviorTests {
    sealed class Doc136HttpFixture : IDisposable {
        public readonly Doc136RecoveryFixture Recovery;public readonly WebServiceImportacionCarpetas Endpoint;public int Factories;public int Status;public DiagnosticoPublicoImportacion Saved;
        public Doc136HttpFixture(int mode=0,bool diagnostic=false){Recovery=new Doc136RecoveryFixture(mode);
            var constructor=typeof(WebServiceImportacionCarpetas).GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single(c=>c.GetParameters().Length==8);
            Func<HttpContext,ImportacionCarpetasContextAdapter,LimitesImportacionCarpetas,ServicioRecepcionImportacion> service=(h,a,l)=>{Factories++;return Recovery.Service;};
            Func<HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> capture=diagnostic?new Func<HttpContext,string,object,DiagnosticoOperacionImportacion.Captura>((h,op,input)=>new DiagnosticoOperacionImportacion.Captura(op,"RECEPCION",r=>{Saved=DiagnosticoOperacionImportacion.ProyectarDiagnostico(r.Observacion);return "REGISTRADO";})):null;
            Endpoint=(WebServiceImportacionCarpetas)constructor.Invoke(new object[]{Recovery.Source.Receipt.Resources.Adapter,(Func<LimitesImportacionCarpetas>)(()=>RequestLimits(16384)),null,null,null,null,capture,service});
        }
        public RespuestaPerfilImportacion Send(string operation,object request,Action<ImportRequest,HttpContext> change=null,string raw=null){
            var previous=HttpContext.Current;try{
                var worker=new ImportRequest{Body=System.Text.Encoding.UTF8.GetBytes(raw??PerfilImportacionJson.Escribir(new{solicitud=request}))};var http=SessionFixture(worker:worker);
                worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());if(change!=null)change(worker,http);HttpContext.Current=http;
                var method=typeof(WebServiceImportacionCarpetas).GetMethod(operation);var coerced=Activator.CreateInstance(method.GetParameters()[0].ParameterType);
                var output=(RespuestaPerfilImportacion)method.Invoke(Endpoint,new[]{coerced});Status=http.Response.StatusCode;
                Check(http.Response.Cache.GetCacheability()==HttpCacheability.NoCache&&http.Response.SuppressFormsAuthenticationRedirect,"DOC136 recovery response cache/auth redirect changed");
                var json=PerfilImportacionJson.Escribir(output);Check(!json.Contains("TokenReclamacion")&&!json.Contains("ContextoHash")&&!json.Contains("StagingRef")&&!json.Contains("PRIVATE_")&&!json.Contains(Recovery.Source.Receipt.Root),"DOC136 HTTP published private recovery details");return output;
            }catch(TargetInvocationException e){throw e.InnerException??e;}finally{HttpContext.Current=previous;}
        }
        public void Dispose(){Recovery.Dispose();}
    }
    public static void RunRecuperacionRecepcionHttpDoc136(){
        int cases=0;Action<string,Action> run=(name,body)=>{body();cases++;Console.WriteLine("DOC136 HTTP PASS "+name);};
        var operations=new[]{"ConsultarRecuperacionRecepcion","RecuperarRecepcion","ConsultarResultadoRecuperacionRecepcion"};
        Func<Doc136HttpFixture,string,object> request=(f,op)=>op=="RecuperarRecepcion"?(object)f.Recovery.Command():op=="ConsultarRecuperacionRecepcion"?new ConsultarRecuperacionRecepcionSolicitud{loteId="20",archivoId="30"}:new ConsultarResultadoRecuperacionRecepcionSolicitud{loteId="20",archivoId="30",claveOperacion="http-recovery"};
        run("all_recovery_methods_require_post_and_session",()=>{
            foreach(var operation in operations){var method=typeof(WebServiceImportacionCarpetas).GetMethod(operation);var web=(WebMethodAttribute)method.GetCustomAttributes(typeof(WebMethodAttribute),false).Single();var script=method.GetCustomAttributes(false).Single(a=>a.GetType().FullName=="System.Web.Script.Services.ScriptMethodAttribute");Check(web.EnableSession&&!(bool)script.GetType().GetProperty("UseHttpGet").GetValue(script,null),"DOC136 endpoint is not POST/session");}
        });
        run("guarded_capability_query_uses_body_and_does_not_mutate",()=>{
            using(var f=new Doc136HttpFixture()){var before=f.Recovery.State.File.Revision;var response=f.Send(operations[0],request(f,operations[0]));var data=(ConsultaRecuperacionRecepcionResultado)response.datos;Check(response.ok&&f.Status==200&&data.loteId=="20"&&data.acciones.SequenceEqual(new[]{"CERRAR_SIN_EFECTOS"})&&f.Recovery.Repository.RecoveryCommits==0&&f.Recovery.State.File.Revision==before,"DOC136 capability query mutated or ignored body");}
        });
        run("close_returns_success_without_claiming_document_completion",()=>{
            using(var f=new Doc136HttpFixture()){var response=f.Send(operations[1],request(f,operations[1]));var data=(RecuperacionRecepcionResultado)response.datos;Check(response.ok&&response.codigo=="OK"&&f.Status==200&&data.estado=="CERRADA_SIN_EFECTOS"&&data.estadoEfecto=="NO_INICIADO"&&response.mensaje.Contains("separada")&&f.Recovery.State.Reservations==1,"DOC136 close reported documental completion or implicit send");}
        });
        run("verify_returns_received_content_without_upload",()=>{
            using(var f=new Doc136HttpFixture(2)){var command=f.Recovery.Command("VERIFICAR");var response=f.Send(operations[1],command);Check(response.ok&&f.Status==200&&((RecuperacionRecepcionResultado)response.datos).estado=="VERIFICADA"&&f.Recovery.State.Reservations==1&&f.Recovery.Source.Receipt.Completed().Length==1,"DOC136 verify endpoint uploaded again");}
        });
        run("missing_csrf_is_denied_before_constructing_service",()=>{
            foreach(var op in operations)using(var f=new Doc136HttpFixture()){var response=f.Send(op,request(f,op),(w,h)=>w.Token=null);Check(!response.ok&&response.codigo=="SOLICITUD_NO_VERIFICADA"&&f.Status==403&&f.Factories==0&&f.Recovery.Repository.RecoveryCommits==0,"DOC136 endpoint accepts missing CSRF");}
        });
        run("get_and_cross_origin_are_denied_before_service",()=>{
            foreach(bool get in new[]{true,false})foreach(var op in operations)using(var f=new Doc136HttpFixture()){var response=f.Send(op,request(f,op),(w,h)=>{if(get)w.Verb="GET";else w.Origin="https://foreign.invalid";});Check(!response.ok&&response.codigo=="SOLICITUD_NO_VERIFICADA"&&f.Status==403&&f.Factories==0,"DOC136 endpoint accepted method/origin");}
        });
        run("missing_session_is_401_before_constructing_service",()=>{
            foreach(var op in operations)using(var f=new Doc136HttpFixture()){var response=f.Send(op,request(f,op),(w,h)=>h.Session.Clear());Check(!response.ok&&response.codigo=="SESION_REQUERIDA"&&f.Status==401&&f.Factories==0,"DOC136 missing session read recovery");}
        });
        run("revoked_permission_is_403_and_never_reaches_service",()=>{
            foreach(var op in operations)using(var f=new Doc136HttpFixture()){var body=request(f,op);f.Recovery.Source.Receipt.Resources.ImportAllowed=false;var response=f.Send(op,body);Check(!response.ok&&response.codigo=="ACCESO_DENEGADO"&&f.Status==403&&f.Factories==0,"DOC136 recovery cached old permission");}
        });
        run("different_user_and_company_cannot_query_or_recover",()=>{
            foreach(bool user in new[]{true,false})foreach(var op in operations)using(var f=new Doc136HttpFixture()){var response=f.Send(op,request(f,op),(w,h)=>h.Session[user?"GA_IDUSUARIOGESTION":"GA_IDEMPRESA"]="999");Check(!response.ok&&response.codigo=="ACCESO_DENEGADO"&&f.Status==403&&f.Recovery.Repository.RecoveryCommits==0,"DOC136 crossed user/tenant");}
        });
        run("destination_access_or_route_change_is_revalidated_for_all_ports",()=>{
            foreach(bool moved in new[]{true,false})foreach(var op in operations)using(var f=new Doc136HttpFixture()){var body=request(f,op);if(moved)f.Recovery.Source.Receipt.Resources.Moved=true;else f.Recovery.Source.Receipt.Resources.LevelAllowed=false;var response=f.Send(op,body);Check(!response.ok&&(f.Status==403||f.Status==409)&&f.Recovery.Repository.RecoveryCommits==0,"DOC136 endpoint reused stale destination authority");}
        });
        run("different_owned_resource_reference_does_not_expose_data",()=>{
            foreach(var op in operations)using(var f=new Doc136HttpFixture()){var body=request(f,op);body.GetType().GetProperty("archivoId").SetValue(body,"31",null);var response=f.Send(op,body);Check(!response.ok&&response.codigo=="ACCESO_DENEGADO"&&f.Status==403&&f.Factories==1&&f.Recovery.Repository.RecoveryCommits==0,"DOC136 crossed file id");}
        });
        run("private_authority_and_path_fields_are_rejected_by_closed_json",()=>{
            foreach(var op in operations)using(var f=new Doc136HttpFixture()){var json=PerfilImportacionJson.Escribir(new{solicitud=request(f,op)});var at=json.LastIndexOf('}');json=json.Substring(0,at-1)+",\"tokenReclamacion\":\"PRIVATE_VALUE\"}}";var response=f.Send(op,request(f,op),raw:json);Check(!response.ok&&f.Status==400&&f.Factories==0,"DOC136 private payload reached service");}
        });
        run("invalid_action_and_zero_revisions_are_400",()=>{
            using(var f=new Doc136HttpFixture()){var command=f.Recovery.Command();command.accion="REENVIAR";var response=f.Send(operations[1],command);Check(!response.ok&&response.codigo=="SOLICITUD_INVALIDA"&&f.Status==400&&f.Recovery.Repository.RecoveryCommits==0,"DOC136 invalid action accepted");command.accion="CERRAR_SIN_EFECTOS";command.revisionArchivoEsperada=0;response=f.Send(operations[1],command);Check(!response.ok&&f.Status==400,"DOC136 missing revision accepted");}
        });
        run("stale_revision_is_409_and_preserves_active_attempt",()=>{
            using(var f=new Doc136HttpFixture()){var command=f.Recovery.Command();f.Recovery.State.File.Revision++;var response=f.Send(operations[1],command);Check(!response.ok&&response.codigo=="CONFLICTO_REVISION"&&f.Status==409&&f.Recovery.State.File.IntentoActivoId!=null&&f.Recovery.Repository.RecoveryCommits==0,"DOC136 stale HTTP recovery released attempt");}
        });
        run("close_diagnostic_records_no_documental_start_in_reception_phase",()=>{
            using(var f=new Doc136HttpFixture(diagnostic:true)){var response=f.Send(operations[1],f.Recovery.Command());Check(response.ok&&f.Saved!=null&&f.Saved.fase=="RECEPCION"&&f.Saved.certezaObservada=="NO_INICIADO"&&f.Saved.archivoId=="30"&&f.Saved.intentoId==f.Recovery.State.Attempt.IntentoId,"DOC136 close diagnostic falsely confirms a document");}
        });
        run("lost_response_is_409_and_result_query_recovers_the_commit",()=>{
            using(var f=new Doc136HttpFixture()){var command=f.Recovery.Command();f.Recovery.Repository.FailAfterRecoveryCommit=true;var response=f.Send(operations[1],command);Check(!response.ok&&response.codigo=="RESULTADO_INCIERTO"&&f.Status==409,"DOC136 lost commit became generic unavailable");var query=f.Send(operations[2],new ConsultarResultadoRecuperacionRecepcionSolicitud{loteId="20",archivoId="30",claveOperacion=command.claveOperacion});Check(query.ok&&f.Status==200&&((ConsultaResultadoRecuperacionRecepcionResultado)query.datos).estado=="REGISTRADO"&&f.Recovery.Repository.RecoveryCommits==1,"DOC136 HTTP query did not recover lost reply");}
        });
        Console.WriteLine("DOC136 receipt recovery HTTP native cases: "+cases);
    }
}
