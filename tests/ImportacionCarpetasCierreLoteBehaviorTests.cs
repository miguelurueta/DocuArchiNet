using System;
using System.IO;
using System.Data;
using System.Linq;
using System.Reflection;
using System.Collections.Generic;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    static object ClosureObject(string type,object value){return JsonConvert.DeserializeObject(PerfilImportacionJson.Escribir(value),typeof(PerfilImportacionJson).Assembly.GetType(type,true));}
    static object ClosureAudit(VistaConsolidacionImportacion v){return ClosureObject("AuditoriaCierreLoteImportacion",new {
        Version=1,LoteId=v.Lote.LoteId,ClaveOperacion=new string('a',32),ContextoHash=CorreccionNombreHash(v.Lote.Contexto),SolicitudHash=new string('b',64),SnapshotHash=v.Lote.Snapshot.Huella,PlanHash=v.Plan.Huella,PlanId=v.Plan.PlanId,IntegridadHash=new string('c',64),EventoLoteAnterior="123448",RevisionAnterior=v.Lote.Revision,RevisionNueva=v.Lote.Revision+1,TotalArchivos=v.Archivos.Count,
        Raices=v.Raices.Select(r=>new {RaizId=r.RaizId,RevisionAnterior=r.Revision,RevisionNueva=r.Revision+(r.Estado=="COMPLETADA"?0:1),EventoId="123447"}).ToArray()});}
    static string CorreccionNombreHash(object value){return (string)typeof(PerfilImportacionJson).Assembly.GetType("CorreccionNombreImportacion").GetMethod("Huella",BindingFlags.Static|BindingFlags.Public|BindingFlags.NonPublic).Invoke(null,new[]{value});}
    static void ClosureDenied(Action action){bool denied=false;try{action();}catch(PerfilImportacionException){denied=true;}Check(denied,"Closure admitted an invalid proof");}
    public static void RunCierreLoteReaders(string[] dlls){
        using(var f=new CausalFixture()){
            var text=PerfilImportacionJson.Escribir(ClosureAudit(f.View));f.View.Lote.Estado="COMPLETADO";f.View.Lote.Revision++;
            foreach(var file in dlls){
                var assembly=Assembly.Load(File.ReadAllBytes(System.IO.Path.GetFullPath(file)));const string prefix="GestionDocumental_Docuarchi.net.";var type=assembly.GetType(prefix+"CierreLoteImportacion",true);var method=type.GetMethod("Leer",BindingFlags.Static|BindingFlags.NonPublic);
                var lot=JsonConvert.DeserializeObject(PerfilImportacionJson.Escribir(f.View.Lote),method.GetParameters()[1].ParameterType);Check(method.Invoke(null,new object[]{text,lot})!=null,"Compiled lot closure reader failed");
                var changed=JObject.Parse(text);changed["RevisionNueva"]=1;bool rejected=false;try{method.Invoke(null,new object[]{PerfilImportacionJson.Escribir(changed),lot});}catch(TargetInvocationException){rejected=true;}Check(rejected,"Compiled reader accepted changed revision");
                var web=assembly.GetType(prefix+"WebServiceImportacionCarpetas",true);Check(web.GetMethod("ConsultarResultadoCierreLote")!=null,"Compiled result query missing");
            }
        }
        Console.WriteLine("DOC133 compiled lot closure: candidate and compatible return read closure audit and reject tampering");
    }
    public static void RunCierreLote(){
        int total=0;Action<string,Action> run=(name,body)=>{body();total++;Console.WriteLine("DOC133 lot closure "+name+": passed");};
        run("explicit current integrity resolves legacy marker while automatic consolidation remains strict",()=>{using(var f=new CausalFixture()){
            Check(f.Evaluate().Estado=="PENDIENTE_VERIFICACION","Automatic marker was released");var before=PerfilImportacionJson.Escribir(f.View.Lote);var result=(ConsolidacionImportacion)CausalCall("EvaluarIntegridadCierre",f.View);
            Check(result.Estado=="COMPLETADO"&&result.Raices.All(r=>r.Estado=="COMPLETADA"),"Explicit integrity did not close");Check(PerfilImportacionJson.Escribir(f.View.Lote)==before&&f.View.Raices[0].Estado=="INCIERTO","Pure evaluation mutated state");
        }});
        foreach(var kind in new[]{"pending","uncertain","claim","creation","duplicate","pause","missing-result","orphan","foreign-plan"})run("denies "+kind,()=>{using(var f=new CausalFixture(kind=="pending",kind=="duplicate")){
            var v=f.View;var file=v.Archivos[0];
            if(kind=="uncertain")file.EstadoEfecto="INCIERTO";
            if(kind=="claim")file.IntentoActivoId=v.Intentos.Last().IntentoId;
            if(kind=="creation")v.Intentos.Single(i=>i.Fase=="CREAR_EXPEDIENTE").Resultado.Expediente.ExpedienteId="99999";
            if(kind=="duplicate"){f.Source.FinishSecond();v=f.Source.View();v.Archivos[1].Resultado.InventarioId=v.Archivos[0].Resultado.InventarioId;}
            if(kind=="pause")v.Lote.DetencionSolicitada=true;
            if(kind=="missing-result")file.Resultado=null;
            if(kind=="orphan")v.Intentos.Add(new IntentoImportacionCarpetas{IntentoId="99998",LoteId=v.Lote.LoteId,RaizId=v.Raices[0].RaizId,Fase="CREAR_EXPEDIENTE",Estado="EN_CURSO"});
            if(kind=="foreign-plan")v.Lote.PlanId="99997";
            ClosureDenied(()=>CausalCall("EvaluarIntegridadCierre",v));
        }});
        run("confirmed creation and storage commands retain existing nonterminal guards",()=>{using(var f=new CausalFixture()){
            var v=f.View;var root=v.Raices[0];var creation=v.Intentos.Single(i=>i.Fase=="CREAR_EXPEDIENTE");
            root.ValoresPlan.Single(x=>x.DestinoRef=="NOMBRE").Valor="Ordenes";
            var method=typeof(ComandoCreacionExpedienteImportacion).GetMethod("PrepararCreacionConfirmada",BindingFlags.NonPublic|BindingFlags.Static);
            var c=(ComandoCreacionExpedienteImportacion)method.Invoke(null,new object[]{v.Lote.Contexto,v.Lote,root,creation});c.ValidarEntradasLegacy();
            ClosureDenied(()=>ComandoCreacionExpedienteImportacion.PrepararVerificacion(v.Lote.Contexto,v.Lote,root,creation));
            var m=typeof(ComandoAlmacenamientoCarpetas).GetMethod("PrepararCierreVerificado",BindingFlags.NonPublic|BindingFlags.Static);var attempt=v.Intentos.Single(i=>i.Fase=="ALMACENAR");
            Check(m.Invoke(null,new object[]{v.Lote.Contexto,root,v.Archivos[0],v.Lote.Snapshot,attempt})!=null,"Confirmed document command rejected");
            ClosureDenied(()=>ComandoAlmacenamientoCarpetas.PrepararVerificacion(v.Lote.Contexto,root,v.Archivos[0],v.Lote.Snapshot,attempt));
        }});
        run("CAS and new audit only, with final reauthorization",()=>{using(var f=new CausalFixture()){
            var commands=new List<string>();int authorities=0;var audit=ClosureAudit(f.View);
            var result=(CierreLoteImportacionResultado)RepositoryHelper("PersistirCierreLoteVerificado",f.View,audit,DateTime.UtcNow,new Func<string,object[],int>((sql,p)=>{commands.Add(sql);return 1;}),new Action(()=>authorities++));
            Check(result.cerrado&&result.estado=="COMPLETADO"&&commands.Count==3&&authorities==2,"Closure write sequence invalid");
            Check(commands.Take(2).All(s=>s.StartsWith("UPDATE ra_integracion_")&&s.Contains("revision=@revision")&&s.Contains("estado=@anterior"))&&commands[2].StartsWith("INSERT INTO ra_integracion_evento"),"Missing CAS/event");
            Check(!commands.Any(s=>s.Contains("UPDATE ra_integracion_archivo")||s.Contains("DELETE")||s.Contains("detencion_solicitada=")),"Closure modified a document or pause");
        }});
        foreach(var failAt in new[]{1,2,3})run("transaction caller rolls back failure at write "+failAt,()=>{using(var f=new CausalFixture()){
            var committed=new List<string>();var working=new List<string>();bool failed=false;
            try{RepositoryHelper("PersistirCierreLoteVerificado",f.View,ClosureAudit(f.View),DateTime.UtcNow,new Func<string,object[],int>((sql,p)=>{working.Add(sql);if(working.Count==failAt)throw new InvalidOperationException("INJECTED");return 1;}),new Action(()=>{}));committed.AddRange(working);}catch(InvalidOperationException){failed=true;working.Clear();}
            Check(failed&&committed.Count==0&&f.View.Lote.Estado=="PENDIENTE_VERIFICACION"&&f.View.Raices[0].Estado=="INCIERTO","Partial closure escaped transaction failure");
        }});
        run("stale CAS rejects before event",()=>{using(var f=new CausalFixture()){
            int writes=0;ClosureDenied(()=>RepositoryHelper("PersistirCierreLoteVerificado",f.View,ClosureAudit(f.View),DateTime.UtcNow,new Func<string,object[],int>((sql,p)=>{writes++;return 0;}),new Action(()=>{})));Check(writes==1,"Stale CAS wrote more rows");
        }});
        run("permission revoked after CAS does not emit a closure event",()=>{using(var f=new CausalFixture()){
            int writes=0,auth=0;ClosureDenied(()=>RepositoryHelper("PersistirCierreLoteVerificado",f.View,ClosureAudit(f.View),DateTime.UtcNow,new Func<string,object[],int>((sql,p)=>{writes++;return 1;}),new Action(()=>{if(++auth==2)throw new PerfilImportacionException("ACCESO_DENEGADO","fixture");})));Check(writes==2,"Event emitted after lost permission");
        }});
        run("history replay is SELECT only and rejects reused key or changed root",()=>{using(var f=new CausalFixture()){
            var audit=ClosureAudit(f.View);var body=PerfilImportacionJson.Escribir(audit);f.View.Lote.Estado="COMPLETADO";f.View.Lote.Revision++;f.View.Raices[0].Estado="COMPLETADA";f.View.Raices[0].Revision++;
            var events=new DataTable();foreach(var c in new[]{"codigo","detalle_doc","recurso_id","intento_id","actor_ref"})events.Columns.Add(c,typeof(string));events.Rows.Add("LOTE_CERRADO_VERIFICADO",body,f.View.Lote.LoteId,DBNull.Value,f.View.Lote.Contexto.UsuarioRef);
            var roots=new DataTable();roots.Columns.Add("raiz_id",typeof(string));roots.Columns.Add("revision",typeof(uint));roots.Columns.Add("estado",typeof(string));roots.Rows.Add(f.View.Raices[0].RaizId,f.View.Raices[0].Revision,"COMPLETADA");
            Func<string,object[],DataTable> read=(sql,p)=>{Check(sql.StartsWith("SELECT ")&&sql.Contains("LIMIT ")&&sql.Contains("FOR UPDATE"),"History mutated or unbounded");return sql.Contains("ra_integracion_evento")?events:roots;};
            var result=(CierreLoteImportacionResultado)RepositoryHelper("LeerHistorialCierreVerificado",f.View.Lote,new string('a',32),new string('b',64),read);Check(result.cerrado&&result.repeticion,"Replay not recognized");
            Rejected("OPERACION_REUTILIZADA",()=>RepositoryHelper("LeerHistorialCierreVerificado",f.View.Lote,new string('a',32),new string('d',64),read));
            roots.Rows[0]["revision"]=f.View.Raices[0].Revision+1;ClosureDenied(()=>RepositoryHelper("LeerHistorialCierreVerificado",f.View.Lote,new string('a',32),new string('b',64),read));
        }});
        run("closed codec rejects altered resource, revision, totals and extra fields",()=>{using(var f=new CausalFixture()){
            var original=JObject.Parse(PerfilImportacionJson.Escribir(ClosureAudit(f.View)));f.View.Lote.Estado="COMPLETADO";f.View.Lote.Revision++;
            var codec=typeof(PerfilImportacionJson).Assembly.GetType("CierreLoteImportacion").GetMethod("Leer",BindingFlags.NonPublic|BindingFlags.Static);
            foreach(var change in new Action<JObject>[] {j=>j["LoteId"]="99999",j=>j["RevisionNueva"]=1,j=>j["TotalArchivos"]=999,j=>j["SnapshotHash"]=new string('d',64),j=>j["Unexpected"]=true,j=>j["Raices"]=new JArray()}){
                var changed=(JObject)original.DeepClone();change(changed);ClosureDenied(()=>{try{codec.Invoke(null,new object[]{PerfilImportacionJson.Escribir(changed),f.View.Lote});}catch(TargetInvocationException e){throw e.InnerException;}});
            }
        }});
        run("history absence does not invoke another read or command",()=>{using(var f=new CausalFixture()){
            int reads=0;var result=RepositoryHelper("LeerHistorialCierreVerificado",f.View.Lote,new string('a',32),null,new Func<string,object[],DataTable>((sql,p)=>{reads++;return new DataTable();}));Check(result==null&&reads==1,"Missing history triggered work");
        }});
        run("authority binds owner company and destination for both operations",()=>{using(var f=new CausalFixture()){
            foreach(var kind in new[]{"owner","company","destination","permission"}){
                int work=0;var reference=ReceiptClone(f.View.Lote.Contexto);if(kind=="owner")reference.UsuarioRef="9999";if(kind=="company")reference.AmbitoRef="9999";
                var destination=ReceiptClone(f.View.Lote.Contexto);if(kind=="destination")destination.NivelRef="9999";if(kind=="permission")destination.PuedeImportar=false;
                var service=new ServicioCierreLoteImportacion(()=>ReceiptClone(f.View.Lote.Contexto),(c,id)=>reference,level=>destination,(c,s)=>{work++;return null;},(c,id,key)=>{work++;return null;});
                Rejected("ACCESO_DENEGADO",()=>service.VerificarCerrar(new VerificarCerrarLoteSolicitud{loteId=f.View.Lote.LoteId,revisionEsperada=f.View.Lote.Revision,claveOperacion=new string('a',32)}));
                Rejected("ACCESO_DENEGADO",()=>service.ConsultarResultado(new ConsultarResultadoCierreLoteSolicitud{loteId=f.View.Lote.LoteId,claveOperacion=new string('a',32)}));Check(work==0,"Unauthorized operation reached repository");
            }
        }});
        run("legacy route READ guard uses its own session and leaves control FOR UPDATE intact",()=>{
            var calls=new List<string>();string session="71";int closed=0;var type=typeof(PerfilImportacionJson).Assembly.GetType("GuardiaRutaCierreLoteImportacion",true);
            var guard=Activator.CreateInstance(type,BindingFlags.NonPublic|BindingFlags.Instance,null,new object[]{new Func<string,object>(sql=>{calls.Add(sql);return session;}),new Action<string>(sql=>calls.Add(sql)),new Action(()=>closed++)},System.Globalization.CultureInfo.InvariantCulture);
            var validate=type.GetMethod("Validar",BindingFlags.NonPublic|BindingFlags.Instance);var prepare=type.GetMethod("ProtegerConsulta",BindingFlags.NonPublic|BindingFlags.Instance);
            const string route="SELECT ruta_gabi FROM SYSTEM1RUT WHERE gabinete=@gabineteNombre AND tipo_rut=1 AND Est_rut=1 LIMIT 2 FOR UPDATE";
            Check((string)prepare.Invoke(guard,new object[]{route})==route.Replace(" FOR UPDATE",""),"MyISAM route requests conflicting lock");const string control="SELECT * FROM ra_integracion_lote WHERE lote_id=@lote FOR UPDATE";Check((string)prepare.Invoke(guard,new object[]{control})==control,"Control lock relaxed");
            session="72";ClosureDenied(()=>{try{validate.Invoke(guard,new object[0]);}catch(TargetInvocationException e){throw e.InnerException;}});((IDisposable)guard).Dispose();((IDisposable)guard).Dispose();
            Check(closed==1&&calls[0]=="SET SESSION wait_timeout=360"&&calls[1]=="LOCK TABLES `SYSTEM1RUT` READ"&&calls.Last()=="UNLOCK TABLES"&&!calls.Any(s=>s.Contains("START TRANSACTION")||s.Contains("ALTER TABLE")),"Route guard lifecycle invalid");
        });
        run("missing route lock permission closes its connection and denies before transaction",()=>{
            var type=typeof(PerfilImportacionJson).Assembly.GetType("GuardiaRutaCierreLoteImportacion",true);int closed=0;bool denied=false;
            try{Activator.CreateInstance(type,BindingFlags.NonPublic|BindingFlags.Instance,null,new object[]{new Func<string,object>(s=>"71"),new Action<string>(s=>{if(s.StartsWith("LOCK "))throw new InvalidOperationException("DENIED");}),new Action(()=>closed++)},System.Globalization.CultureInfo.InvariantCulture);}catch(TargetInvocationException e){denied=e.InnerException is PerfilImportacionException;}
            Check(denied&&closed==1,"Unprotected MyISAM route admitted or leaked connection");
        });
        run("native PDF is pinned, corrupt bytes denied and handles released",()=>{
            var dir=System.IO.Path.Combine(Environment.CurrentDirectory,".tmp","doc133-closure-pdf-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(dir);var path=System.IO.Path.Combine(dir,"documento.pdf");var bytes=System.Text.Encoding.ASCII.GetBytes("%PDF-closure");File.WriteAllBytes(path,bytes);string hash;using(var sha=System.Security.Cryptography.SHA256.Create())hash=BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
            using(var guard=(IDisposable)ExistingDocumentHelper("AbrirOriginalDocumental",path,bytes.Length.ToString(),hash)){bool pinned=false;try{File.WriteAllText(path,"replacement");}catch(IOException){pinned=true;}Check(pinned,"PDF can change before transaction finishes");}
            File.WriteAllText(path,"%PDF-changed");ClosureDenied(()=>ExistingDocumentHelper("AbrirOriginalDocumental",path,bytes.Length.ToString(),hash));File.Delete(path);Directory.Delete(dir);
        });
        Console.WriteLine("DOC133 lot closure: "+total+" cases passed");
    }
}
