using System;
using System.Collections.Generic;
using System.Data;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    public sealed class FinalEvidenceEvent {
        public string evento_id {get;set;}
        public string lote_id {get;set;}
        public string intento_id {get;set;}
        public string accion {get;set;}
        public string codigo {get;set;}
        public string actor_ref {get;set;}
        public string recurso_tipo {get;set;}
        public string recurso_id {get;set;}
        public string detalle_doc {get;set;}
    }
    public sealed class FinalEvidenceRoot {
        public string RaizId {get;set;}
        public uint Revision {get;set;}
        public string Estado {get;set;}
    }
    public sealed class FinalEvidenceProtocol {
        public ArchivoImportacionCarpetas File {get;set;}
        public IntentoImportacionCarpetas Attempt {get;set;}
        public List<FinalEvidenceEvent> Events {get;set;}
    }
    public sealed class FinalEvidenceInput {
        public LoteImportacionCarpetas Lot {get;set;}
        public List<FinalEvidenceRoot> Roots {get;set;}
        public FinalEvidenceEvent Closure {get;set;}
        public List<FinalEvidenceProtocol> Protocols {get;set;}
    }
    // Pure decoding through production codecs. No repository connection, SQL,
    // storage adapter, repair, mutation or current physical-integrity assertion.
    public static Dictionary<string,object> ValidateFinalEvidence(string json){
        var input=PerfilImportacionJson.Leer<FinalEvidenceInput>(json);
        Check(input!=null&&input.Lot!=null&&input.Closure!=null&&input.Roots!=null&&input.Protocols!=null&&input.Protocols.Count>=1&&input.Protocols.Count<=2,"DOC133_FINAL_NATIVE_INPUT_INVALID");
        var lot=input.Lot;var closure=input.Closure;
        Check(closure.lote_id==lot.LoteId&&closure.actor_ref==lot.Contexto.UsuarioRef&&closure.recurso_tipo=="LOTE"&&closure.recurso_id==lot.LoteId&&closure.intento_id==null&&closure.accion=="CERRAR_LOTE_VERIFICADO_V1"&&closure.codigo=="LOTE_CERRADO_VERIFICADO","DOC133_FINAL_CLOSURE_SCOPE_INVALID");
        var type=typeof(PerfilImportacionJson).Assembly.GetType("CierreLoteImportacion",true);object audit;
        try{audit=type.GetMethod("Leer",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{closure.detalle_doc,lot});}catch(TargetInvocationException error){throw error.InnerException;}
        var roots=JObject.Parse(PerfilImportacionJson.Escribir(audit))["Raices"].ToObject<JArray>();
        Check(input.Roots.Count==roots.Count&&input.Roots.Select(root=>root.RaizId).Distinct().Count()==roots.Count&&roots.All(root=>input.Roots.Any(actual=>actual.RaizId==(string)root["RaizId"]&&actual.Revision==(uint)root["RevisionNueva"]&&actual.Estado=="COMPLETADA")),"DOC133_FINAL_ROOT_CHANGED");
        var protocols=new List<object>();
        Check(input.Protocols.Select(p=>p.File==null?null:p.File.ArchivoId).Distinct().Count()==input.Protocols.Count,"DOC133_FINAL_DUPLICATE_FILE");
        foreach(var protocol in input.Protocols){
            var file=protocol.File;var attempt=protocol.Attempt;
            Check(file!=null&&attempt!=null&&protocol.Events!=null&&protocol.Events.Count==5&&attempt.LoteId==lot.LoteId&&attempt.ArchivoId==file.ArchivoId&&attempt.RaizId==file.RaizId&&attempt.Fase=="ALMACENAR"&&attempt.Estado=="CONFIRMADO"&&attempt.FinUtc!=null&&file.EstadoEfecto=="COMPLETADO"&&file.IntentoActivoId==null&&file.Resultado!=null&&attempt.Resultado!=null&&PerfilImportacionJson.Escribir(file.Resultado)==PerfilImportacionJson.Escribir(attempt.Resultado),"DOC133_FINAL_PROTOCOL_SCOPE_INVALID");
            var table=new DataTable();foreach(var column in new[]{"accion","codigo","actor_ref","recurso_tipo","recurso_id","lote_id","intento_id","detalle_doc"})table.Columns.Add(column,typeof(string));
            ulong last=0;foreach(var row in protocol.Events){ulong id;Check(UInt64.TryParse(row.evento_id,out id)&&id>last,"DOC133_FINAL_JOURNAL_ORDER_INVALID");last=id;table.Rows.Add(row.accion,row.codigo,row.actor_ref,row.recurso_tipo,row.recurso_id,row.lote_id,row.intento_id,row.detalle_doc==null?(object)DBNull.Value:row.detalle_doc);}
            var returned=protocol.Events.Single(row=>row.accion=="OBSERVAR_RETORNO_DOCUMENTAL");var document=V2("Leer",returned.detalle_doc);var start=JObject.Parse(PerfilImportacionJson.Escribir(Get(document,"Inicio")));var observed=JObject.Parse(PerfilImportacionJson.Escribir(Get(document,"Retorno")));
            var result=PerfilImportacionJson.Leer<ResultadoEfectoImportacion>(protocol.Events.Single(row=>row.accion=="RESULTADO_ALMACENAMIENTO_V2").detalle_doc);
            var view=Activator.CreateInstance(typeof(PerfilImportacionJson).Assembly.GetType("VistaPersistenciaDocumentoV2Importacion",true),true);
            foreach(var pair in new Dictionary<string,object>{{"Lote",lot},{"Archivo",file},{"Intento",attempt},{"Diario",table}})ContinuitySet(view,pair.Key,pair.Value);
            var counts=(int[])RepositoryHelper("ValidarDiarioDocumentoV2",view,document,result);Check(counts.All(count=>count==1),"DOC133_FINAL_JOURNAL_INCOMPLETE");
            Check((string)start["IntentoId"]==attempt.IntentoId&&(string)start["LoteId"]==lot.LoteId&&(string)start["RaizId"]==file.RaizId&&(string)start["ArchivoId"]==file.ArchivoId&&(string)start["SolicitudHash"]==attempt.SolicitudHash&&(string)start["SnapshotHash"]==lot.Snapshot.Huella,"DOC133_FINAL_BEGIN_CHANGED");
            var context=lot.Contexto;Check((string)start["ContextoHash"]==CorreccionNombreHash(new {context.UsuarioRef,context.AmbitoRef,context.NivelRef,context.RutaCanonica,context.SelloDestino})&&(string)start["RecepcionHash"]==CorreccionNombreHash(new {file.StagingRef,file.BytesRecibidos,file.ContenidoHash})&&(string)start["Original"]["ContenidoHash"]==file.ContenidoHash&&(string)start["Original"]["Bytes"]==file.BytesRecibidos,"DOC133_FINAL_ORIGINAL_REFERENCE_CHANGED");
            Check((string)observed["DocumentoId"]==file.Resultado.DocumentoId&&(string)observed["InventarioId"]==file.Resultado.InventarioId&&result.DocumentoId==file.Resultado.DocumentoId&&result.InventarioId==file.Resultado.InventarioId,"DOC133_FINAL_RESULT_IDENTITY_CHANGED");
            protocols.Add(new {archivoId=file.ArchivoId,intentoId=attempt.IntentoId,documentoId=file.Resultado.DocumentoId,inventarioId=file.Resultado.InventarioId,initialResultState=result.Estado,nativeJournalVerified=true});
        }
        return new Dictionary<string,object>{{"status","NATIVE_FINAL_EVIDENCE_VERIFIED"},{"closureEventId",closure.evento_id},{"closureCodecVerified",true},{"protocols",protocols},{"pdfBytesVerified",false},{"fullCatalogVerification",false}};
    }
    public static int RunFinalEvidenceDecoder(){
        try{Console.InputEncoding=new UTF8Encoding(false,true);Console.OutputEncoding=new UTF8Encoding(false);var result=ValidateFinalEvidence(Console.In.ReadToEnd());Console.WriteLine(PerfilImportacionJson.Escribir(result));return 0;}
        catch{Console.Error.WriteLine("DOC133_FINAL_NATIVE_REJECTED");return 1;}
    }
    public static string FinalEvidenceFixtureJson(){
        using(var fixture=new SqlV2Fixture()){
            fixture.Flow.Run(fixture.Protocol);var state=fixture.State;state.Lot.PlanId="9";
            var view=new VistaConsolidacionImportacion{Lote=state.Lot,Plan=new PlanImportacionCarpetas{PlanId="9",Huella=new string('a',64)},Raices=new List<RaizImportacionCarpetas>{state.Root},Archivos=new List<ArchivoImportacionCarpetas>{state.File}};
            var text=PerfilImportacionJson.Escribir(ClosureAudit(view));state.Lot.Estado="COMPLETADO";state.Lot.Revision++;state.Root.Estado="COMPLETADA";state.Root.Revision++;
            var events=state.Journal.Rows.Cast<DataRow>().Select((row,index)=>new FinalEvidenceEvent{evento_id=(index+1).ToString(),lote_id=Convert.ToString(row["lote_id"]),intento_id=Convert.ToString(row["intento_id"]),accion=Convert.ToString(row["accion"]),codigo=Convert.ToString(row["codigo"]),actor_ref=Convert.ToString(row["actor_ref"]),recurso_tipo=Convert.ToString(row["recurso_tipo"]),recurso_id=Convert.ToString(row["recurso_id"]),detalle_doc=Convert.ToString(row["detalle_doc"])}).ToList();
            var input=new FinalEvidenceInput{Lot=state.Lot,Roots=new List<FinalEvidenceRoot>{new FinalEvidenceRoot{RaizId=state.Root.RaizId,Revision=state.Root.Revision,Estado=state.Root.Estado}},Closure=new FinalEvidenceEvent{evento_id="200",lote_id=state.Lot.LoteId,actor_ref=state.Lot.Contexto.UsuarioRef,recurso_tipo="LOTE",recurso_id=state.Lot.LoteId,accion="CERRAR_LOTE_VERIFICADO_V1",codigo="LOTE_CERRADO_VERIFICADO",detalle_doc=text},Protocols=new List<FinalEvidenceProtocol>{new FinalEvidenceProtocol{File=state.File,Attempt=state.Attempt,Events=events}}};
            return PerfilImportacionJson.Escribir(input);
        }
    }
    public static void RunFinalEvidenceCodecCases(){
            var json=FinalEvidenceFixtureJson();Check((string)ValidateFinalEvidence(json)["status"]=="NATIVE_FINAL_EVIDENCE_VERIFIED","Final evidence positive case failed");
            foreach(var kind in new[]{"closure","root","duplicate","actor","document","receipt","request"}){
                var changed=JObject.Parse(json);
                if(kind=="closure")changed["Closure"]["codigo"]="OTHER";
                if(kind=="root")changed["Roots"][0]["Revision"]=1;
                if(kind=="duplicate")((JArray)changed["Protocols"][0]["Events"]).Add(changed["Protocols"][0]["Events"][1].DeepClone());
                if(kind=="actor")changed["Protocols"][0]["Events"][1]["actor_ref"]="99999";
                if(kind=="document")changed["Protocols"][0]["File"]["Resultado"]["DocumentoId"]="99999";
                if(kind=="receipt")changed["Protocols"][0]["File"]["ContenidoHash"]=new string('d',64);
                if(kind=="request")changed["Protocols"][0]["Attempt"]["SolicitudHash"]=new string('e',64);
                bool denied=false;try{ValidateFinalEvidence(changed.ToString());}catch{denied=true;}Check(denied,"Final evidence admitted "+kind);
            }
        Console.WriteLine("DOC133 final evidence codecs: 8 passed; SQL=0 HTTP=0; synthetic audit and native codecs");
    }
}
