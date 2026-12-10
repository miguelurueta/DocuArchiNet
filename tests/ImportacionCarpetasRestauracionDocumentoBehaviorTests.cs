using System;
using System.Collections;
using System.Collections.Generic;
using System.Data;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    sealed class RestorationFixture:IDisposable {
        public readonly RecoveryV2Fixture Source;
        public readonly ServicioRestauracionDocumentoImportacion Service;
        public readonly string Path;
        public bool Allowed=true,Capable=true,LostResponse,FailVerification,FailConsolidation,NoDifference;
        public int Reads,Guards,Commits,FailAt,AttemptedWrites;public Action BeforeSave;public Action<object> ChangeProtocol;public string Audit;
        public DateTime Now=new DateTime(2026,12,9,22,0,0,DateTimeKind.Utc);
        public Dictionary<string,string> Text=new Dictionary<string,string>();readonly Dictionary<string,string> tokens=new Dictionary<string,string>(),history=new Dictionary<string,string>();
        public LoteImportacionCarpetas Lot{get{return Source.Sql.State.Lot;}}
        public RestorationFixture(bool caption=false,bool uncertainObserved=false){
            Source=new RecoveryV2Fixture(!uncertainObserved,true,caption?(Action<DocumentAdapterFixture>)ConfigurarNombreListadoDocumento:null);
            var result=Source.Sql.Result();result.Estado="INCIERTO";
            if(uncertainObserved){Source.Sql.Gate();Source.Sql.Step("OBSERVAR",V2("ConRetorno",Source.Sql.Current(),result));}
            Source.Sql.Step("RESULTADO",Source.Sql.Current(),result);Lot.ControlArchivos=new CabeceraControlArchivosImportacion();Lot.DetencionSolicitada=true;Source.Sql.State.File.ProcedenciaVerificada=true;Source.Sql.State.Root.Estado="INCIERTO";
            Path=(string)ExistingDocumentHelper("ConstruirRutaDocumentoGabinete",Source.Sql.Flow.Disk.Source.Stage.Receipt.Root+System.IO.Path.DirectorySeparatorChar,Source.Sql.Flow.Disk.Source.Data.GabineteNombre,"0","1",result.DocumentoId);Directory.CreateDirectory(System.IO.Path.GetDirectoryName(Path));File.Copy(Source.Sql.Flow.Disk.Path,Path);
            Text["nombre_indice"]="corrupted\u00e2.pdf";Text["nombre"]=Source.Sql.State.File.NombreOriginal;Text["segundo_nombre"]=Source.Sql.State.File.ObjetivoNombreListado==null?Source.Sql.State.File.NombreOriginal:Source.Sql.State.File.ObjetivoNombreListado.Valor;
            var ctor=typeof(PerfilImportacionJson).Assembly.GetType("ServicioRestauracionDocumentoImportacion").GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single();var p=ctor.GetParameters();
            Service=(ServicioRestauracionDocumentoImportacion)ctor.Invoke(new object[]{
                (Func<ContextoImportacionCarpetas>)(()=>ReceiptClone(Lot.Contexto)),(Func<ContextoImportacionCarpetas,string,ContextoImportacionCarpetas>)((c,id)=>ReceiptClone(Lot.Contexto)),(Func<string,ContextoImportacionCarpetas>)(level=>ReceiptClone(Lot.Contexto)),(Action<ContextoImportacionCarpetas,ConfiguracionPerfilImportacion>)((c,cfg)=>Authorize()),
                V2Callback(p[4].ParameterType,a=>{Reads++;return View();}),
                (Func<ContextoImportacionCarpetas,string,string,string,RestauracionDocumentoOperacionResultado>)((c,id,key,hash)=>History(key,hash)),
                V2Callback(p[6].ParameterType,a=>Open(a[0])),V2Callback(p[7].ParameterType,a=>Save(a)),
                (Func<string,string>)(text=>{var key=Guid.NewGuid().ToString("N");tokens.Add(key,text);return key;}),(Func<string,string>)(key=>tokens[key]),(Func<DateTime>)(()=>Now)
            });
        }
        void Authorize(){if(!Allowed)throw new PerfilImportacionException("ACCESO_DENEGADO","fixture");}
        RevisionDocumentoImportacion Review(Dictionary<string,string> text){var expected=Source.Sql.State.File.NombreOriginal;return CompareDocumentFields(text.Select(p=>{var target=p.Key=="segundo_nombre"&&Source.Sql.State.File.ObjetivoNombreListado!=null?Source.Sql.State.File.ObjetivoNombreListado.Valor:expected;return new CampoRevisionDocumentoImportacion(p.Key,p.Key=="nombre"?"DOCUMENTO:NOMBRE_TECNICO":p.Key=="nombre_indice"?"DOCUMENTO:INCORPORACION":"DOCUMENTO:NOMBRE_LISTADO",NoDifference?target:p.Value,target);}).ToArray());}
        string Route(VistaReconciliacionImportacion control){
            var data=Source.Sql.Flow.Disk.Source.Data;var schema=new Dictionary<string,Dictionary<string,object>>(StringComparer.OrdinalIgnoreCase){
                {"registro_producion_documental",new Dictionary<string,object>{{"ID_REGISTRO_PRODUCION_DOCUMENTAL",control.Intento.Resultado.InventarioId}}},
                {data.GabineteNombre,new Dictionary<string,object>{{"ID",control.Intento.Resultado.DocumentoId},{"DISC","0"},{"IDEX","1"},{"DBT",data.TipoArchivoId}}},
                {"ra_cert_indice_expediente",new Dictionary<string,object>{{"registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL",control.Intento.Resultado.InventarioId},{"ruta_documento","invalid\r\nindex\tpath"}}},
                {"SYSTEM1RUT",new Dictionary<string,object>{{"ruta_gabi",Source.Sql.Flow.Disk.Source.Stage.Receipt.Root+System.IO.Path.DirectorySeparatorChar}}}};
            Func<string,object[],DataTable> read=(sql,p)=>{var match=System.Text.RegularExpressions.Regex.Match(sql,@"\ASELECT ([A-Za-z_, ]+) FROM `?([A-Za-z_][A-Za-z0-9_]*)`? WHERE ");Check(match.Success&&schema.ContainsKey(match.Groups[2].Value),"DOC133 native route query does not match native table contract");var table=schema[match.Groups[2].Value];var columns=match.Groups[1].Value.Split(',').Select(c=>c.Trim()).ToArray();Check(columns.All(table.ContainsKey),"DOC133 route query selects an absent native column");return DocumentRow(columns.ToDictionary(c=>c,c=>table[c]));};
            return (string)RecoveryRepo("LeerRutaRestauracionDocumento",control,data,read);
        }
        public object View(SqlV2State state=null){
            var protocol=Source.View(state);var o=Get(protocol,"Operacion");((LoteImportacionCarpetas)Get(o,"Lote")).ControlArchivos=new CabeceraControlArchivosImportacion();((ArchivoImportacionCarpetas)Get(o,"Archivo")).ProcedenciaVerificada=true;ContinuitySet(protocol,"CreacionVerificada",true);
            if(ChangeProtocol!=null)ChangeProtocol(protocol);
            var control=new VistaReconciliacionImportacion{Lote=(LoteImportacionCarpetas)Get(o,"Lote"),Raiz=(RaizImportacionCarpetas)Get(o,"Raiz"),Archivo=(ArchivoImportacionCarpetas)Get(o,"Archivo"),Intento=(IntentoImportacionCarpetas)Get(o,"Intento"),Plan=Source.Plan};
            var view=Activator.CreateInstance(typeof(PerfilImportacionJson).Assembly.GetType("VistaRestauracionDocumentoImportacion"),true);var capacity=(CapacidadRevisionDocumentoImportacion)Activator.CreateInstance(typeof(CapacidadRevisionDocumentoImportacion),BindingFlags.Instance|BindingFlags.NonPublic,null,new object[]{Capable,Capable?"CAPACIDAD_DOCUMENTAL_VERIFICADA":"TRANSACCION_NO_DISPONIBLE",Capable?new string('a',64):null},CultureInfo.InvariantCulture);
            foreach(var pair in new Dictionary<string,object>{{"Control",control},{"Protocolo",protocol},{"Datos",Source.Sql.Flow.Disk.Source.Data},{"Revision",Review(Text)},{"Capacidad",capacity},{"RutaDocumento",Route(control)}})ContinuitySet(view,pair.Key,pair.Value);return view;
        }
        object Open(object view){
            Guards++;var protocol=Get(view,"Protocolo");var o=Get(protocol,"Operacion");var lot=(LoteImportacionCarpetas)Get(o,"Lote");var file=(ArchivoImportacionCarpetas)Get(o,"Archivo");
            var document=RecoveryRepo("ClasificarRetornoInciertoRestauracion",protocol);var store=new AlmacenStagingImportacion(Source.Sql.Flow.Disk.Source.Stage.Receipt.Root,Source.Sql.Flow.Disk.Source.Stage.Receipt.Limits,lot,file,10,200);
            var exclusion=StagingV2(store,"AbrirExclusionRestauracion",lot.Contexto,document);
            var type=typeof(PerfilImportacionJson).Assembly.GetType("GuardiaRestauracionDocumentoImportacion");var ctor=type.GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single();var factory=ctor.GetParameters()[1].ParameterType;
            try{return ctor.Invoke(new object[]{exclusion,V2Callback(factory,a=>ExistingDocumentHelper("AbrirOriginalDocumental",Path,file.BytesRecibidos,file.ContenidoHash))});}catch(TargetInvocationException error){throw error.InnerException;}
        }
        public ConsultarRestauracionDocumentoSolicitud Query(){return new ConsultarRestauracionDocumentoSolicitud{loteId=Lot.LoteId,intentoId=Source.Sql.State.Attempt.IntentoId,revisionEsperada=Lot.Revision};}
        public RestaurarMetadatosDocumentoSolicitud Request(){var q=Query();var read=Service.Consultar(q);Check(read.puedeRestaurar&&read.observacion!=null,"DOC133 fixture cannot restore original");return new RestaurarMetadatosDocumentoSolicitud{loteId=q.loteId,intentoId=q.intentoId,revisionEsperada=q.revisionEsperada,observacion=read.observacion,claveOperacion=Guid.NewGuid().ToString("N")};}
        RestauracionDocumentoOperacionResultado History(string key,string hash){Authorize();string text;if(!history.TryGetValue(key,out text))return null;var a=JObject.Parse(text);if(hash!=null&&(string)a["SolicitudHash"]!=hash)throw new PerfilImportacionException("OPERACION_REUTILIZADA","fixture");return new RestauracionDocumentoOperacionResultado{loteId=(string)a["LoteId"],archivoId=(string)a["ArchivoId"],intentoId=(string)a["IntentoId"],documentoId=(string)a["DocumentoId"],inventarioId=(string)a["InventarioId"],revisionLote=(uint)a["RevisionLoteNueva"],revisionArchivo=(uint)a["RevisionArchivoNueva"],claveOperacion=key,repeticion=true,verificado=true};}
        object Save(object[] args){
            if(BeforeSave!=null)BeforeSave();var request=(RestaurarMetadatosDocumentoSolicitud)args[2];var pending=Source.Sql.State.Copy();var view=View(pending);var control=(VistaReconciliacionImportacion)Get(view,"Control");var text=new Dictionary<string,string>(Text);string audit=null;int writes=0;
            Func<string,object[],int> execute=(sql,pairs)=>{
                SharingV2(()=>{using(var handle=new FileStream(Path,FileMode.Open,FileAccess.Read,FileShare.Read)){};});SharingV2(()=>{using(var handle=new FileStream(Source.Sql.Flow.Disk.Path,FileMode.Open,FileAccess.Read,FileShare.Read)){};});
                writes++;AttemptedWrites++;if(writes==FailAt)throw new InvalidOperationException("SYNTHETIC_RESTORATION_ROLLBACK");var p=new Dictionary<string,object>();for(int n=0;n<pairs.Length;n+=2)p[(string)pairs[n]]=pairs[n+1];Func<string,string> str=k=>p[k]==DBNull.Value?null:Convert.ToString(p[k],CultureInfo.InvariantCulture);
                if(sql.StartsWith("UPDATE ra_cert_indice_expediente")||sql.StartsWith("UPDATE registro_producion_documental")||sql.StartsWith("UPDATE `")){
                    var key=sql.StartsWith("UPDATE ra_cert")?"nombre_indice":sql.StartsWith("UPDATE registro")?"segundo_nombre":"nombre";Check(sql.Contains("CAST(CONVERT(")&&sql.Contains(" <=> ")&&sql.Contains("@anterior")&&!sql.Contains(Text["nombre_indice"]),"DOC133 textual repair is not binary/parameterized");Check(text[key]==str("@anterior"),"DOC133 repair ignores old value");text[key]=str("@nuevo");
                }else if(sql.StartsWith("UPDATE ra_integracion_intento")){control.Intento.Estado="CONFIRMADO";control.Intento.FinUtc=Now.ToString("o");control.Intento.Resultado=PerfilImportacionJson.Leer<ResultadoEfectoImportacion>(str("@evidencia"));}
                else if(sql.StartsWith("UPDATE ra_integracion_archivo")){control.Archivo.EstadoEfecto="COMPLETADO";control.Archivo.Resultado=PerfilImportacionJson.Leer<ResultadoEfectoImportacion>(str("@resultado"));control.Archivo.IntentoActivoId=null;control.Archivo.Revision++;}
                else if(sql.StartsWith("UPDATE ra_integracion_lote")){Check(!sql.Contains("SET estado")&&!sql.Contains("SET detencion_solicitada"),"DOC133 repair clears aggregate/pause");control.Lote.Revision++;}
                else{Check(sql.StartsWith("INSERT INTO ra_integracion_evento"),"DOC133 repair touches another table");audit=str("@detalle");}
                return 1;
            };
            var result=RecoveryRepo("PersistirRestauracionDocumento",args[1],view,request,args[3],args[4],Now,execute,new Func<RevisionDocumentoImportacion>(()=>FailVerification?Review(Text):Review(text)),new Action<ResultadoEfectoImportacion>(normal=>RepositoryHelper("PersistirReconciliacion",control,control,normal,Now,execute,new Action<ResultadoEfectoImportacion>(r=>{writes++;if(writes==FailAt)throw new InvalidOperationException("SYNTHETIC_RESTORATION_EVENT_FAILURE");}))),new Action(()=>{if(FailConsolidation)throw new InvalidOperationException("SYNTHETIC_RESTORATION_CONSOLIDATION_FAILURE");}),args[5]);
            Check(audit!=null,"DOC133 repair lacks durable audit");Source.Sql.State.Lot=control.Lote;Source.Sql.State.Root=control.Raiz;Source.Sql.State.File=control.Archivo;Source.Sql.State.Attempt=control.Intento;Text=text;Audit=audit;history.Add(request.claveOperacion,audit);Commits++;if(LostResponse)throw new IOException("SYNTHETIC_RESTORATION_LOST_ACK");return result;
        }
        public void Dispose(){Source.Dispose();}
    }
    static object ExistingDocumentHelper(string method,params object[] args){try{return typeof(AlmacenStagingImportacion).GetMethod(method,BindingFlags.NonPublic|BindingFlags.Static).Invoke(null,args);}catch(TargetInvocationException e){throw e.InnerException;}}
    public static void RunRestauracionDocumento(){
        int count=0;Action<string,Action> run=(name,act)=>{act();count++;Console.WriteLine("DOC133 restoration: "+name+": passed");};
        run("exclusive_document_retention_and_staging_keep_ids_pdf_pause_and_unknown_root",()=>{using(var f=new RestorationFixture()){
            var before=File.ReadAllBytes(f.Path);var request=f.Request();Check(f.Commits==0&&f.Guards==1,"DOC133 restoration query mutates");var root=PerfilImportacionJson.Escribir(f.Source.Sql.State.Root);var result=f.Service.Restaurar(request);
            Check(result.verificado&&!result.repeticion&&f.Commits==1&&f.Text["nombre_indice"]==f.Source.Sql.State.File.NombreOriginal&&f.Source.Sql.State.File.EstadoEfecto=="COMPLETADO"&&f.Source.Sql.State.File.IntentoActivoId==null,"DOC133 repair did not verify/confirm same file");Check(result.documentoId=="90"&&result.inventarioId=="100"&&f.Lot.DetencionSolicitada&&f.Lot.Estado=="PENDIENTE_VERIFICACION"&&root==PerfilImportacionJson.Escribir(f.Source.Sql.State.Root)&&File.ReadAllBytes(f.Path).SequenceEqual(before)&&f.Source.Sql.Flow.Writers==0,"DOC133 repair rewrites identities/PDF/unknown aggregates");
            var audit=JObject.Parse(f.Audit);Check(((JArray)audit["Cambios"]).Count==1&&(string)audit["Cambios"][0]["clave"]=="nombre_indice","DOC133 matching inventory name rewritten");
        }});
        run("lost_ack_and_replay_query_durable_result_without_opening_original_again",()=>{using(var f=new RestorationFixture()){
            var request=f.Request();f.LostResponse=true;bool lost=false;try{f.Service.Restaurar(request);}catch(IOException){lost=true;}var guards=f.Guards;var result=f.Service.ConsultarResultado(new ConsultarResultadoRestauracionSolicitud{loteId=request.loteId,claveOperacion=request.claveOperacion});Check(lost&&result.repeticion&&f.Commits==1&&f.Guards==guards,"DOC133 durable lookup repeats repair");Check(f.Service.Restaurar(request).repeticion&&f.Guards==guards,"DOC133 replay requires original or repeats repair");request.observacion="changed";Rejected("OPERACION_REUTILIZADA",()=>f.Service.Restaurar(request));
        }});
        run("each_write_verification_and_consolidation_failure_rolls_back_all_changes",()=>{foreach(var observed in new[]{false,true})for(int point=1;point<=8;point++)using(var f=new RestorationFixture(false,observed)){
            var request=f.Request();var before=f.Source.Sql.State.Snapshot();var text=f.Text["nombre_indice"];if(point<=6)f.FailAt=point;else if(point==7)f.FailVerification=true;else f.FailConsolidation=true;bool failed=false;try{f.Service.Restaurar(request);}catch(Exception e){if(e is IOException||e is PerfilImportacionException||e is InvalidOperationException)failed=true;else throw;}
            Check(failed&&f.Commits==0&&f.Text["nombre_indice"]==text&&f.Source.Sql.State.Snapshot()==before,"DOC133 repair partially committed at "+point);using(var released=new FileStream(f.Path,FileMode.Open,FileAccess.ReadWrite,FileShare.None)){}
        }});
        run("original_missing_changed_or_preview_transformation_never_grants_repair",()=>{foreach(var observed in new[]{false,true})foreach(var mode in new[]{0,1,2})using(var f=new RestorationFixture(false,observed)){
            if(mode==0)File.Delete(f.Path);else if(mode==1)File.WriteAllBytes(f.Path,new byte[]{1,2,3,4,5});else{var bytes=File.ReadAllBytes(f.Path);bytes[bytes.Length-1]^=1;File.WriteAllBytes(f.Path,bytes);}var read=f.Service.Consultar(f.Query());Check(!read.puedeRestaurar&&read.observacion==null&&f.Commits==0,"DOC133 invalid original grants restoration");
        }});
        run("live_stream_compatible_with_writing_is_not_an_integrity_lease",()=>{using(var f=new RestorationFixture())using(var held=new FileStream(f.Path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete)){
            Check(!f.Service.Consultar(f.Query()).puedeRestaurar&&f.Commits==0,"DOC133 streaming handle counted as repair exclusion");
        }});
        run("expiry_modified_observation_or_stale_revision_denies_before_write",()=>{foreach(var change in new Action<RestorationFixture,RestaurarMetadatosDocumentoSolicitud>[] {(f,r)=>f.Now=f.Now.AddMinutes(6),(f,r)=>r.observacion="forged",(f,r)=>r.revisionEsperada++,(f,r)=>r.intentoId="999"})using(var f=new RestorationFixture()){
            var request=f.Request();change(f,request);ContinuityRefused(()=>f.Service.Restaurar(request));Check(f.Commits==0,"DOC133 stale observation commits");
        }});
        run("revocation_or_concurrent_revision_during_transaction_rolls_back",()=>{foreach(var revoke in new[]{true,false})using(var f=new RestorationFixture()){
            var request=f.Request();f.BeforeSave=()=>{if(revoke)f.Allowed=false;else f.Lot.Revision++;};ContinuityRefused(()=>f.Service.Restaurar(request));Check(f.Commits==0,"DOC133 repair ignores revocation/revision race");
        }});
        run("no_difference_or_nontransactional_schema_has_no_restore_action",()=>{using(var f=new RestorationFixture()){
            f.Capable=false;Check(!f.Service.Consultar(f.Query()).puedeRestaurar&&f.Guards==0,"DOC133 unavailable schema opens original");f.Capable=true;f.NoDifference=true;Check(!f.Service.Consultar(f.Query()).puedeRestaurar&&f.Guards==0,"DOC133 already matching document offered repair");
        }});
        run("same_bytes_replaced_after_observation_are_not_the_same_physical_document",()=>{using(var f=new RestorationFixture()){
            var request=f.Request();var bytes=File.ReadAllBytes(f.Path);File.Move(f.Path,f.Path+".retained");File.WriteAllBytes(f.Path,bytes);Rejected("ORIGINAL_DOCUMENTAL_NO_COINCIDE",()=>f.Service.Restaurar(request));Check(f.Commits==0,"DOC133 replacement bypasses original identity");
        }});
        run("three_textual_targets_are_restored_but_original_and_fixed_values_are_immutable",()=>{using(var f=new RestorationFixture()){
            f.Text["nombre"]="bad.pdf";f.Text["segundo_nombre"]="bad-listed";var original=File.ReadAllBytes(f.Path);var values=PerfilImportacionJson.Escribir(f.Source.Sql.State.File.ValoresEfectivos);f.Service.Restaurar(f.Request());Check(((JArray)JObject.Parse(f.Audit)["Cambios"]).Count==3&&File.ReadAllBytes(f.Path).SequenceEqual(original)&&PerfilImportacionJson.Escribir(f.Source.Sql.State.File.ValoresEfectivos)==values,"DOC133 text repair changed PDF or indices");
        }});
        run("sealed_listing_target_remains_independent_and_is_read_by_consolidation_guard",()=>{using(var f=new RestorationFixture(true)){
            var listed=f.Text["segundo_nombre"];Check(listed!=f.Source.Sql.State.File.NombreOriginal,"DOC133 caption fixture not independent");f.Service.Restaurar(f.Request());Check(f.Text["segundo_nombre"]==listed&&((JArray)JObject.Parse(f.Audit)["Cambios"]).Count==1,"DOC133 index repair rewrites matching listing");
            var s=f.Source.Sql.State;var method=typeof(ComandoAlmacenamientoCarpetas).GetMethod("PrepararNombreListadoConfirmado",BindingFlags.Static|BindingFlags.NonPublic);var command=(ComandoAlmacenamientoCarpetas)method.Invoke(null,new object[]{s.Lot.Contexto,s.Root,s.File,s.Lot.Snapshot,s.Attempt});var rows=DocumentRow(new Dictionary<string,object>{{"codigo","METADATOS_RESTAURADOS_VERIFICADOS"},{"detalle_doc",f.Audit}});RepositoryHelper("ValidarNombreListadoRestaurado",command,s.Attempt.Resultado,rows);
            rows.Rows[0]["detalle_doc"]=f.Audit.Replace("\"Version\":1","\"Version\":2");ContinuityRefused(()=>RepositoryHelper("ValidarNombreListadoRestaurado",command,s.Attempt.Resultado,rows));
        }});
        run("new_causal_suffix_reads_repair_and_rejects_modified_actor_version_or_scope",()=>{using(var f=new RestorationFixture()){
            f.Service.Restaurar(f.Request());var suffix=CausalSuffix(f.Lot,"RESTAURAR_DOC_V1","METADATOS_RESTAURADOS_VERIFICADOS",f.Audit);suffix.Rows[0]["recurso_tipo"]="ARCHIVO";suffix.Rows[0]["recurso_id"]=f.Source.Sql.State.File.ArchivoId;suffix.Rows[0]["intento_id"]=f.Source.Sql.State.Attempt.IntentoId;
            Check((bool)RepositoryHelper("SufijoCausalAdmitido",suffix,f.Lot,"2"),"DOC133 causal reader rejects repair");foreach(var name in new[]{"actor_ref","recurso_id","detalle_doc"}){var changed=suffix.Copy();changed.Rows[0][name]=name=="detalle_doc"?f.Audit.Replace("\"Version\":1","\"Version\":2"):"999";Check(!(bool)RepositoryHelper("SufijoCausalAdmitido",changed,f.Lot,"2"),"DOC133 causal reader accepts altered repair");}
        }});
        run("native_preclaim_representation_checks_both_destinations_and_optional_cabinet",()=>{
            string charset="latin1",size="250";bool absent=true;int reads=0;
            Func<string,string,object[],DataTable> query=(origin,sql,p)=>{reads++;Check(sql.StartsWith("SELECT ")&&sql.Contains("LIMIT 2"),"DOC133 preclaim capacity unbounded/writing");if(sql.Contains("AS tabla_presente"))return DocumentRow(new Dictionary<string,object>{{"tabla_presente","1"},{"DATA_TYPE",absent?(object)DBNull.Value:"varchar"},{"nombre_configuraciones","0"},{"nombre_visible","-1"}});return DocumentRow(new Dictionary<string,object>{{"COLUMN_NAME",p[3]},{"DATA_TYPE","varchar"},{"CHARACTER_MAXIMUM_LENGTH",size},{"CHARACTER_SET_NAME",charset},{"IS_NULLABLE","YES"}});};
            Action<string> check=name=>DocumentCatalogHelper("LeerRepresentacionDocumental",name,"7004124647",(uint)7,"gab_fixture",query);
            check("a—b.pdf");Check(reads==3,"DOC133 absent cabinet column was required");Rejected("NOMBRE_ARCHIVO_INVALIDO",()=>check("aЖb.pdf"));charset="ascii";Rejected("NOMBRE_ARCHIVO_INVALIDO",()=>check("a—b.pdf"));charset="latin1";size="4";Rejected("NOMBRE_ARCHIVO_INVALIDO",()=>check("a.pdf"));size="250";absent=false;check("a—b.pdf");
            using(var f=new DocumentPhaseFixture()){typeof(CoordinadorImportacionCarpetas).GetProperty("ValidarRepresentacionDocumental",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(f.Coordinator,new Action<ContextoImportacionCarpetas,SnapshotPerfilImportacionOperativa,ArchivoImportacionCarpetas>((c,s,a)=>{throw new PerfilImportacionException("NOMBRE_ARCHIVO_INVALIDO","fixture");}),null);Rejected("NOMBRE_ARCHIVO_INVALIDO",()=>f.Run());Check(f.Reservations==0&&f.Source.Writers==0,"DOC133 unrepresentable name consumes claim");}
        });
        run("asmx_closed_contract_authority_csrf_and_own_audit_have_no_diagnostic_writes",()=>{using(var f=new RestorationFixture()){
            var resource=new ResourceFixture();var prior=System.Web.HttpContext.Current;int captures=0;string operation="QUERY";var ctor=typeof(WebServiceImportacionCarpetas).GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single(c=>c.GetParameters().Length==7);
            Func<System.Web.HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> capture=(h,o,s)=>{captures++;throw new Exception("Unexpected persistent capture");};var endpoint=(WebServiceImportacionCarpetas)ctor.Invoke(new object[]{resource.Adapter,(Func<LimitesImportacionCarpetas>)(()=>RequestLimits()),null,null,null,null,capture});typeof(WebServiceImportacionCarpetas).GetProperty("RestauracionDocumentoOperativa",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(endpoint,new Func<System.Web.HttpContext,string,ServicioRestauracionDocumentoImportacion>((h,a)=>f.Service),null);
            Func<string,bool,RespuestaPerfilImportacion> call=(body,csrf)=>{var worker=new ImportRequest{Body=System.Text.Encoding.UTF8.GetBytes(body)};var http=SessionFixture(worker:worker);worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());if(!csrf)worker.Token=null;System.Web.HttpContext.Current=http;return operation=="QUERY"?endpoint.ConsultarRestauracionDocumento(new ConsultarRestauracionDocumentoSolicitud()):operation=="CONTROL"?endpoint.RestaurarMetadatosDocumento(new RestaurarMetadatosDocumentoSolicitud()):endpoint.ConsultarResultadoRestauracion(new ConsultarResultadoRestauracionSolicitud());};
            try{var body="{\"solicitud\":"+PerfilImportacionJson.Escribir(f.Query())+"}";Check(call(body,true).ok&&captures==0&&f.Commits==0,"DOC133 ASMX query mutates");var reads=f.Reads;Check(!call(body,false).ok&&f.Reads==reads,"DOC133 CSRF reached restoration");Check(!call(body.Replace("\"loteId\":","\"ruta\":\"forged\",\"loteId\":"),true).ok&&f.Reads==reads,"DOC133 ASMX accepts path");var request=f.Request();operation="CONTROL";Check(call("{\"solicitud\":"+PerfilImportacionJson.Escribir(request)+"}",true).ok&&f.Commits==1&&captures==0,"DOC133 ASMX repair rejected or writes diagnostics");operation="HISTORY";Check(call("{\"solicitud\":"+PerfilImportacionJson.Escribir(new ConsultarResultadoRestauracionSolicitud{loteId=request.loteId,claveOperacion=request.claveOperacion})+"}",true).ok&&f.Commits==1&&captures==0,"DOC133 ASMX history repeats effect");}finally{System.Web.HttpContext.Current=prior;}
        }});
        run("restoration_rejections_identify_the_failed_guard_without_changing_legacy_continuity",()=>{
            var cases=new Dictionary<string,Action<object>> {
                {"RETORNO_CONTROL_NO_ACREDITADO",v=>((LoteImportacionCarpetas)Get(Get(v,"Operacion"),"Lote")).ControlArchivos=null},
                {"RETORNO_INTENTO_NO_ACREDITADO",v=>((IntentoImportacionCarpetas)Get(Get(v,"Operacion"),"Intento")).TokenReclamacion=""},
                {"RETORNO_RECEPCION_NO_ACREDITADA",v=>((ArchivoImportacionCarpetas)Get(Get(v,"Operacion"),"Archivo")).BytesRecibidos="5"},
                {"RETORNO_RESULTADO_NO_COINCIDE",v=>ContinuitySet(Get(v,"Operacion"),"Evidencia","{}")},
                {"RETORNO_DIARIO_NO_ACREDITADO",v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[4]["codigo"]="ALTERED"}
            };
            foreach(var pair in cases)using(var f=new RestorationFixture()){
                f.ChangeProtocol=pair.Value;var before=f.Source.Sql.State.Snapshot();
                Rejected(pair.Key,()=>f.Service.Consultar(f.Query()));
                Rejected("CONFLICTO_REVISION",()=>RecoveryRepo("ClasificarRetornoInciertoContinuidad",Get(f.View(),"Protocolo")));
                Check(f.Guards==0&&f.Commits==0&&f.Source.Sql.State.Snapshot()==before,"DOC133 rejected restoration altered state or opened physical original");
            }
        });
        run("uncertain_observed_return_with_matching_ids_repairs_existing_document_without_confirming_the_return",()=>{using(var f=new RestorationFixture(false,true)){
            var protocol=Get(f.View(),"Protocolo");var before=(DataTable)Get(Get(protocol,"Operacion"),"Diario");
            var observed=before.Rows.Cast<DataRow>().Single(r=>(string)r["accion"]=="OBSERVAR_RETORNO_DOCUMENTAL")["detalle_doc"].ToString();Check((string)JObject.Parse(observed)["Retorno"]["Estado"]=="INCIERTO","DOC133 fixture does not reproduce uncertain observed return");
            Rejected("CONFLICTO_REVISION",()=>RecoveryRepo("ClasificarRetornoInciertoContinuidad",protocol));
            var result=f.Service.Restaurar(f.Request());Check(result.verificado&&f.Commits==1&&result.documentoId=="90"&&result.inventarioId=="100","DOC133 uncertain observed return cannot repair exact existing identity");
            Check(f.Source.Sql.State.Journal.Rows.Cast<DataRow>().Single(r=>(string)r["accion"]=="OBSERVAR_RETORNO_DOCUMENTAL")["detalle_doc"].ToString()==observed,"DOC133 repair rewrote historical return");
        }});
        run("uncertain_observed_return_without_exact_document_and_inventory_never_grants_repair",()=>{foreach(var reference in new string[]{null,"999"})using(var f=new RestorationFixture(false,true)){
            f.ChangeProtocol=v=>{var o=Get(v,"Operacion");var journal=(DataTable)Get(o,"Diario");var row=journal.Rows.Cast<DataRow>().Single(r=>(string)r["accion"]=="OBSERVAR_RETORNO_DOCUMENTAL");var doc=V2("Leer",row["detalle_doc"]);ContinuitySet(Get(doc,"Retorno"),"DocumentoId",reference);row["detalle_doc"]=V2("Escribir",doc);};
            Rejected("RETORNO_DOCUMENTO_NO_COINCIDE",()=>f.Service.Consultar(f.Query()));Check(f.Guards==0&&f.Commits==0,"DOC133 uncertain return with missing/different ID grants physical guard or writes");
        }});
        run("physical_document_route_uses_native_cabinet_address_and_never_corrupted_index_path",()=>{using(var f=new RestorationFixture(false,true)){
            var view=f.View();var control=(VistaReconciliacionImportacion)Get(view,"Control");var data=(DatosAlmacenamientoImportacion)Get(view,"Datos");var tables=new List<string>();
            var schema=new Dictionary<string,string[]>(StringComparer.OrdinalIgnoreCase){{"registro_producion_documental",new[]{"ID_REGISTRO_PRODUCION_DOCUMENTAL"}},{data.GabineteNombre,new[]{"ID","DISC","IDEX","DBT"}},{"ra_cert_indice_expediente",new[]{"registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL"}},{"SYSTEM1RUT",new[]{"ruta_gabi"}}};
            Func<string,object[],DataTable> query=(sql,args)=>{
                var match=System.Text.RegularExpressions.Regex.Match(sql,@"\ASELECT ([A-Za-z_, ]+) FROM `?([A-Za-z_][A-Za-z0-9_]*)`? WHERE ");Check(match.Success&&sql.EndsWith("LIMIT 2 FOR UPDATE",StringComparison.Ordinal),"DOC133 physical route query is unbounded or changes lock mode");
                var table=match.Groups[2].Value;var columns=match.Groups[1].Value.Split(',').Select(c=>c.Trim()).ToArray();Check(schema.ContainsKey(table)&&columns.All(c=>schema[table].Contains(c,StringComparer.OrdinalIgnoreCase)),"DOC133 physical route selects a column absent from its native table or trusts index path");
                var predicates=table=="registro_producion_documental"?new[]{"ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario","ID_DOCUMENTO_DOCUARCHI_ALMACEN=@documento","ID_EMPRESA_DOCUMENTO=@empresa","ID_USUARIO_GESTION=@usuario","EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=@expediente","NOMBRE_GABINETE=@gabineteNombre"}:table=="ra_cert_indice_expediente"?new[]{"registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventario","expediente_archivo_ID_EXPEDIENTE=@expediente"}:table=="SYSTEM1RUT"?new[]{"gabinete=@gabineteNombre","tipo_rut=1","Est_rut=1"}:new[]{"ID=@documento","ID_INVENTARIO_DOCUMENTAL=@inventario","ID_EXPEDIENTE=@expediente","ID_USUARIO_GESTION=@usuario"};Check(predicates.All(sql.Contains),"DOC133 physical route drops ownership or identity predicates");
                var p=new Dictionary<string,object>();for(int i=0;i<args.Length;i+=2)p.Add((string)args[i],args[i+1]);Check(Convert.ToString(p["@inventario"])==control.Intento.Resultado.InventarioId&&Convert.ToString(p["@documento"])==control.Intento.Resultado.DocumentoId&&Convert.ToString(p["@usuario"])==control.Lote.Contexto.UsuarioRef&&Convert.ToString(p["@empresa"])==control.Lote.Contexto.AmbitoRef&&Convert.ToString(p["@expediente"])==control.Raiz.IdentidadExpediente.ExpedienteId,"DOC133 physical route crosses identity or owner");
                tables.Add(table);var values=new Dictionary<string,object>{{"ID_REGISTRO_PRODUCION_DOCUMENTAL",control.Intento.Resultado.InventarioId},{"ID",control.Intento.Resultado.DocumentoId},{"DISC","0"},{"IDEX","1"},{"DBT",data.TipoArchivoId},{"registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL",control.Intento.Resultado.InventarioId},{"ruta_gabi",f.Source.Sql.Flow.Disk.Source.Stage.Receipt.Root+System.IO.Path.DirectorySeparatorChar}};return DocumentRow(columns.ToDictionary(c=>c,c=>values[c]));
            };
            var route=(string)RecoveryRepo("LeerRutaRestauracionDocumento",control,data,query);Check(route==f.Path&&tables.SequenceEqual(new[]{"registro_producion_documental",data.GabineteNombre,"ra_cert_indice_expediente","SYSTEM1RUT"}),"DOC133 route has wrong provenance or lock order");
        }});
        run("physical_route_missing_or_ambiguous_identity_stops_before_later_locks",()=>{foreach(var stage in new[]{0,1,2,3})foreach(var countRows in new[]{0,2})using(var f=new RestorationFixture()){
            int reads=0;Func<string,object[],DataTable> query=(sql,p)=>{var index=reads++;var rows=index==1?DocumentRow(new Dictionary<string,object>{{"ID","90"},{"DISC","0"},{"IDEX","1"},{"DBT",f.Source.Sql.Flow.Disk.Source.Data.TipoArchivoId}}):DocumentRow(new Dictionary<string,object>{{index==0?"ID_REGISTRO_PRODUCION_DOCUMENTAL":index==2?"registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL":"ruta_gabi",index==3?f.Source.Sql.Flow.Disk.Source.Stage.Receipt.Root+System.IO.Path.DirectorySeparatorChar:"1"}});if(index==stage){if(countRows==0)rows.Clear();else rows.Rows.Add((object[])rows.Rows[0].ItemArray.Clone());}return rows;};
            var view=f.View();Rejected(new[]{"RESTAURACION_INVENTARIO_NO_UNICO","RESTAURACION_GABINETE_NO_UNICO","RESTAURACION_INDICE_NO_UNICO","RESTAURACION_RUTA_NO_UNICA"}[stage],()=>RecoveryRepo("LeerRutaRestauracionDocumento",Get(view,"Control"),Get(view,"Datos"),query));Check(reads==stage+1&&f.Commits==0,"DOC133 ambiguous route reads later locks or writes");
        }});
        run("native_storage_address_rejects_traversal_noncanonical_root_and_invalid_disk_folder",()=>{
            foreach(var input in new[]{new[]{"D:\\Store\\","bad\\cab","0","1","90"},new[]{"D:\\Store","cab","0","1","90"},new[]{"D:\\Store\\","cab","-1","1","90"},new[]{"D:\\Store\\","cab","0","../1","90"},new[]{"D:\\Store\\","cab","0","1","0"},new[]{"D:\\Store\\..\\Other\\","cab","0","1","90"}})Rejected("RESTAURACION_DIRECCION_NO_ACREDITADA",()=>ExistingDocumentHelper("ConstruirRutaDocumentoGabinete",input.Cast<object>().ToArray()));
        });
        Console.WriteLine("DOC-133 restoration cases: "+count+" passed; real NTFS originals and native repair/reconciliation with transaction/catalog doubles; no real SQL/HTTP/writer");
    }
}
