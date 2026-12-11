using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Collections.Generic;

public static partial class ImportacionCarpetasBehaviorTests {
    static object TrabajoCall(object target,string method,params object[] args){
        try{return target.GetType().GetMethod(method,BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance).Invoke(target,args);}
        catch(TargetInvocationException e){throw e.InnerException;}
    }
    static object TrabajoStatic(string method,params object[] args){
        try{return typeof(AlmacenStagingImportacion).GetMethod(method,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,args);}
        catch(TargetInvocationException e){throw e.InnerException;}
    }
    static string TrabajoRuta(object lease){return (string)lease.GetType().GetProperty("Ruta").GetValue(lease,null);}
    static void ValidatePreparationName(ContextoImportacionCarpetas context,ConfiguracionPerfilImportacion config,string name,string list){
        // La ruta se calcula de verdad; la capacidad SQL se dobla en estos arneses.
        TrabajoStatic("ValidarNombrePreparacion",@"C:\DOC133Fixture",name);
    }
    static void SealPreparationProfile(SegmentedServiceFixture f){
        f.Profile.Value.Huella=Hex(PerfilImportacionJson.Huella(new VersionPerfilImportacion{Configuracion=f.Profile.Value.Configuracion,Reglas=f.Profile.Value.Reglas}));
    }
    static PrepararPlanImportacionSolicitud PreparationRequest(SegmentedServiceFixture f,string name){
        return new PrepararPlanImportacionSolicitud{nivelRef="3",versionId="5",raices=f.Root(1).raices,archivos=new List<ArchivoManifiestoImportacionSolicitud>{new ArchivoManifiestoImportacionSolicitud{idCliente="a0",raizIdCliente="r1",nombre=name,rutaRelativa="Egresos/"+name,bytes="677",ultimaModificacionLocal="0"}}};
    }
    static void PreparationNameCases(){
        int count=0;Action<string,Action> run=(name,body)=>{body();count++;Console.WriteLine("DOC133 initial names "+name+": passed");};
        run("full filename 160 and 161 without disk IO",()=>{
            string root=@"C:\d133-"+Guid.NewGuid().ToString("N").Substring(0,8);
            TrabajoStatic("ValidarNombrePreparacion",root,new string('n',156)+".pdf");
            try{TrabajoStatic("ValidarNombrePreparacion",root,new string('n',157)+".pdf");throw new Exception("161 name admitted");}catch(PerfilImportacionException e){Check(e.Codigo=="NOMBRE_ARCHIVO_INVALIDO"&&e.Message.Contains("161")&&e.Message.Contains("160"),"Initial length rejection loses actual and maximum");}
            foreach(var name in new[]{"CON.pdf","LPT1.pdf","a.pdf ","a|b.pdf"})Rejected("NOMBRE_ARCHIVO_INVALIDO",()=>TrabajoStatic("ValidarNombrePreparacion",root,name));
            Check(!Directory.Exists(root),"Preparation created its work directory");
        });
        run("actual installation path 259 and 260 with public lengths only",()=>{
            string root=@"C:\"+new string('r',47),name=new string('n',155)+".pdf";
            Check(((string)TrabajoStatic("ValidarLongitudTrabajo",Path.Combine(root,"App_Data","ICWork"),name)).Length==259,"Wrong initial path boundary");
            TrabajoStatic("ValidarNombrePreparacion",root,name);
            try{TrabajoStatic("ValidarNombrePreparacion",root,"n"+name);throw new Exception("260 path admitted");}catch(PerfilImportacionException e){Check(e.Codigo=="RUTA_TRABAJO_NO_ADMITIDA"&&e.Message.Contains("160")&&e.Message.Contains("159")&&!e.Message.Contains(root)&&!e.Message.Contains("ICWork"),"Initial path exposes private path or loses effective maximum");}
        });
        run("directory 247 accepted and 248 rejected",()=>{
            TrabajoStatic("ValidarNombrePreparacion",@"C:\"+new string('r',195),"a.pdf");
            Rejected("RUTA_TRABAJO_NO_ADMITIDA",()=>TrabajoStatic("ValidarNombrePreparacion",@"C:\"+new string('r',196),"a.pdf"));
        });
        foreach(ushort schema in new ushort[]{1,2})run("schema "+schema+" preserves long original despite short listing",()=>{
            var f=new SegmentedServiceFixture();f.Profile.Value.Configuracion.NombreListadoDocumental=new ConfiguracionNombreListadoDocumental{Modo="SEGMENTOS",Separador="-",Posiciones=new List<int>{1},QuitarExtension=true};SealPreparationProfile(f);
            var request=PreparationRequest(f,new string('p',154)+"-7.pdf");string before=PerfilImportacionJson.Escribir(request);
            var good=f.Calculation.CalcularPlan(request,schema);Check(good.Resultado.PuedeConfirmar&&good.Resultado.Elementos.Single(e=>e.Ambito=="ARCHIVO").NombreListadoDocumental=="7"&&PerfilImportacionJson.Escribir(request)==before,"Valid original changed or short target failed");
            request.archivos[0].nombre="p"+request.archivos[0].nombre;request.archivos[0].rutaRelativa="Egresos/"+request.archivos[0].nombre;before=PerfilImportacionJson.Escribir(request);
            var bad=f.Calculation.CalcularPlan(request,schema);var issue=bad.Resultado.Incidencias.Single();
            Check(!bad.Resultado.PuedeConfirmar&&issue.ArchivoIdCliente=="a0"&&issue.RaizIdCliente=="r1"&&issue.Campo=="nombre"&&issue.BloqueaUnidad&&issue.Mensaje.Contains("161")&&issue.Mensaje.Contains("160")&&PerfilImportacionJson.Escribir(request)==before,"Long original escaped through segment extraction or lost its identity");
            Check(f.Repo.Writes==0&&f.Repo.Starts==0&&f.Repo.Seals==0,"Calculation persisted work");
        });
        foreach(var policy in new[]{"PARCIAL","EXPEDIENTE","LOTE"})run("integrity "+policy+" preserves rejected inventory",()=>{
            var f=new SegmentedServiceFixture();f.Profile.Value.Configuracion.ModoIntegridad=policy=="PARCIAL"?"PARCIAL_PERMITIDO":"COMPLETO_OBLIGATORIO";f.Profile.Value.Configuracion.AmbitoIntegridad=policy=="PARCIAL"?"NO_APLICA":policy;SealPreparationProfile(f);
            var request=PreparationRequest(f,new string('n',157)+".pdf");request.raices.Add(new RaizManifiestoImportacionSolicitud{seleccionId="s2",idCliente="r2",nombre="Otra"});
            request.archivos.Add(new ArchivoManifiestoImportacionSolicitud{idCliente="a1",raizIdCliente="r1",nombre="ok.pdf",rutaRelativa="Egresos/ok.pdf",bytes="7",ultimaModificacionLocal="0"});
            request.archivos.Add(new ArchivoManifiestoImportacionSolicitud{idCliente="a2",raizIdCliente="r2",nombre="ok.pdf",rutaRelativa="Otra/ok.pdf",bytes="7",ultimaModificacionLocal="0"});
            var plan=f.Calculation.CalcularPlan(request);var eligibility=typeof(ServicioPreparacionImportacion).GetMethod("EsArchivoElegible",BindingFlags.NonPublic|BindingFlags.Static);
            Check(plan.Manifiesto.Archivos.Count==3&&!(bool)eligibility.Invoke(null,new object[]{plan,plan.Manifiesto.Archivos[0]}),"Rejected original discarded or remains importable");
            Check(plan.Resultado.UnidadesElegibles.SequenceEqual(policy=="PARCIAL"?new[]{"r1","r2"}:policy=="EXPEDIENTE"?new[]{"r2"}:new string[0]),"Initial rejection ignores integrity policy");
        });
        run("physical index listing and optional cabinet use bounded SELECT",()=>{
            string limited=null,charset="latin1";bool absent=false;int reads=0;
            Func<string,string,object[],System.Data.DataTable> query=(origin,sql,p)=>{
                reads++;Check(sql.StartsWith("SELECT ")&&sql.Contains("LIMIT 2")&&!sql.Contains("FOR UPDATE"),"Initial capacity writes or takes mutation locks");
                if(sql.Contains("AS tabla_presente"))return DocumentRow(new Dictionary<string,object>{{"tabla_presente","1"},{"DATA_TYPE",absent?(object)DBNull.Value:"varchar"},{"nombre_configuraciones","0"},{"nombre_visible","-1"}});
                return DocumentRow(new Dictionary<string,object>{{"COLUMN_NAME",p[3]},{"DATA_TYPE","varchar"},{"CHARACTER_MAXIMUM_LENGTH",Convert.ToString(p[1])==limited?"6":"160"},{"CHARACTER_SET_NAME",charset},{"IS_NULLABLE","YES"}});
            };
            Action<ContextoImportacionCarpetas,ConfiguracionPerfilImportacion,string,string> validate=(c,config,name,list)=>{ValidatePreparationName(c,config,name,list);DocumentCatalogHelper("LeerRepresentacionDocumental",name,list,(uint)7,"gab_fixture",query);};
            var f=new SegmentedServiceFixture(validateFile:validate);f.Profile.Value.Configuracion.NombreListadoDocumental=new ConfiguracionNombreListadoDocumental{Modo="SEGMENTOS",Separador="-",Posiciones=new List<int>{1},QuitarExtension=true};SealPreparationProfile(f);
            var request=PreparationRequest(f,"prefijo-FACTURA.pdf");Check(f.Calculation.CalcularPlan(request).Resultado.PuedeConfirmar,"Representable target rejected");
            foreach(var table in new[]{"ra_cert_indice_expediente","registro_producion_documental","gab_fixture"}){limited=table;var blocked=f.Calculation.CalcularPlan(request);Check(!blocked.Resultado.PuedeConfirmar&&blocked.Resultado.Incidencias.Single().Mensaje.Contains("Máximo permitido: 6."),"Smaller physical destination escaped initial review: "+table);}
            absent=true;Check(f.Calculation.CalcularPlan(request).Resultado.PuedeConfirmar,"Absent optional cabinet column was required");limited=null;charset="ascii";request.archivos[0].nombre="prefijo-ÓRDENES.pdf";request.archivos[0].rutaRelativa="Egresos/"+request.archivos[0].nombre;
            Check(!f.Calculation.CalcularPlan(request).Resultado.PuedeConfirmar,"Initial ASCII destination accepts unrepresentable name");Check(reads>0&&f.Repo.Writes==0,"Capacity check did not use metadata only");
        });
        run("production validator scopes metadata cache to one preparation",()=>{
            var source=new CreationCatalogFixture();source.Names["GABINETE"]="gab_fixture";int metadataReads=0;
            Func<string,string,object[],System.Data.DataTable> query=(origin,sql,p)=>{
                Check(sql.StartsWith("SELECT ")&&!sql.Contains("FOR UPDATE"),"Production preparation performs writes");
                if(sql.Contains("AS tabla_presente")){metadataReads++;return DocumentRow(new Dictionary<string,object>{{"tabla_presente","1"},{"DATA_TYPE","varchar"},{"nombre_configuraciones","0"},{"nombre_visible","-1"}});}
                if(sql.Contains("information_schema.COLUMNS")&&sql.Contains("COLUMN_NAME=@columna")){metadataReads++;return DocumentRow(new Dictionary<string,object>{{"COLUMN_NAME",p[3]},{"DATA_TYPE","varchar"},{"CHARACTER_MAXIMUM_LENGTH","160"},{"CHARACTER_SET_NAME","latin1"},{"IS_NULLABLE","YES"}});}
                return source.Query(origin,sql,p);
            };
            var catalog=new PerfilImportacionCatalogAdapter("RA","DA",query);var context=source.Source.Lot.Contexto;var snapshot=source.Source.Lot.Snapshot;
            catalog.IniciarLecturasPreparacion(context,snapshot);var validate=catalog.CrearValidadorArchivoPreparacion(@"C:\DOC133Fixture");
            for(int i=0;i<1000;i++)validate(context,snapshot.Configuracion,i+".pdf","FACTURA");
            Check(metadataReads==4,"Repeated initial names issue per-file metadata queries");
            source.Allowed=false;catalog.IniciarLecturasPreparacion(context,snapshot);Rejected("ACCESO_DENEGADO",()=>validate(context,snapshot.Configuracion,"ok.pdf","FACTURA"));
        });
        run("segmented seal retains initial rejection and never starts import",()=>{
            var f=new SegmentedServiceFixture();f.FirstFileName=new string('n',157)+".pdf";var result=f.Run();
            Check(!result.puedeConfirmar&&result.totalIncidencias==1&&f.Repo.Plan.Manifiesto.Archivos.Count==1000&&f.Repo.Plan.Resultado.Incidencias.Single().ArchivoIdCliente=="a0","Segmented seal lost full-inventory rejection");
            Check(f.Repo.Plan.Estado=="BLOQUEADO"&&f.Repo.Seals==1,"Blocked segmented plan advertised as importable");
        });
        run("invalid filename remains an incidence instead of aborting review",()=>{
            var f=new SegmentedServiceFixture();foreach(var name in new[]{"CON.pdf","a|b.pdf","a\"b.pdf","a.pdf "}){
                var request=PreparationRequest(f,name);var plan=f.Calculation.CalcularPlan(request);
                Check(!plan.Resultado.PuedeConfirmar&&plan.Resultado.Incidencias.Any(i=>i.Codigo=="NOMBRE_ARCHIVO_INVALIDO"&&i.ArchivoIdCliente=="a0")&&plan.Manifiesto.Archivos.Single().Nombre==name,"Invalid filename aborted or changed inventory");
            }
        });
        run("missing validator produces blocking incidence",()=>{
            var f=new SegmentedServiceFixture();var service=new ServicioPreparacionImportacion(level=>PlanFixture().Contexto,new AdaptadorPerfilImportacionOperativa(f.Profile,new OperativeCatalogPort(),null),new LimitesImportacionCarpetas(10,2000,1000,1000000,786432,TimeSpan.FromMinutes(10),TimeSpan.FromHours(1)),()=>{},new OperativeCatalogPort(),new CoordinadorProveedorIndices(new OperativeProviderPort(),new MySqlProveedorDatosIndices(alias=>{throw new Exception("Unexpected IO");})),(c,p,m,r)=>new List<IncidenciaImportacionCarpetas>());
            var plan=service.CalcularPlan(PreparationRequest(f,"ok.pdf"));Check(!plan.Resultado.PuedeConfirmar&&plan.Resultado.Incidencias.Single().Codigo=="CAPACIDAD_NO_DISPONIBLE","Absent composition advertised a verified file");
        });
        Check(count==13,"Initial name matrix changed");Console.WriteLine("DOC133 initial name review: 13 passed; metadata doubles, real path calculation, no business IO");
    }
    public static void RunTrabajoPrivado(){
        PreparationNameCases();
        PreparationCharacterCases();
        int count=0;Action<string,Action> run=(name,action)=>{action();count++;Console.WriteLine("DOC133 work: "+name+": passed");};
        run("259 accepted 260 rejected without IO",()=>{
            var root=@"C:\"+new string('r',70);var name=new string('n',148)+".pdf";
            var path=(string)TrabajoStatic("ValidarLongitudTrabajo",root,name);Check(path.Length==259,"Wrong boundary fixture");
            Rejected("RUTA_TRABAJO_NO_ADMITIDA",()=>TrabajoStatic("ValidarLongitudTrabajo",root,"n"+name));
            Check(((string)TrabajoStatic("ValidarLongitudTrabajo",@"C:\r",new string('n',156)+".pdf")).EndsWith(".pdf"),"Maximum valid name shortened");
            Rejected("RUTA_TRABAJO_NO_ADMITIDA",()=>TrabajoStatic("ValidarLongitudTrabajo",@"C:\"+new string('r',212),"a.pdf"));
        });
        run("private named copies preserve original and isolate leases",()=>{using(var f=new StagingV2Fixture()){
            var original=File.ReadAllBytes(f.Path);var name=f.Source.FileRecord.NombreOriginal;
            var a=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,name);
            var b=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,name);
            try{
                var pa=TrabajoRuta(a);var pb=TrabajoRuta(b);Check(pa!=pb&&pa.Contains(Path.Combine("App_Data","ICWork")),"Work isolation/root");
                Check(Path.GetFileName(pa)==name&&File.ReadAllBytes(pa).SequenceEqual(original),"Work name or bytes changed");
                Check(new DirectoryInfo(Path.GetDirectoryName(pa)).Name.Length==32,"GUID is not fixed 32");
                SharingV2(()=>Directory.Move(Path.GetDirectoryName(pa),Path.GetDirectoryName(pa)+"-moved"),true);
                ((IDisposable)a).Dispose();Check(!Directory.Exists(Path.GetDirectoryName(pa))&&File.Exists(pb)&&File.ReadAllBytes(f.Path).SequenceEqual(original),"Lease removed sibling/original or leaked own work");
                TrabajoCall(b,"Validar");
            }finally{((IDisposable)a).Dispose();((IDisposable)b).Dispose();}
        }});
        run("writer may consume copy without recreating it",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            var p=TrabajoRuta(w);File.Delete(p);TrabajoCall(w,"Validar");((IDisposable)w).Dispose();
            Check(!Directory.Exists(Path.GetDirectoryName(p))&&File.Exists(f.Path),"Consumed copy recreated or original removed");
        }});
        run("live owner blocks old orphan retirement",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            try{var p=TrabajoRuta(w);SharingV2(()=>TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,Path.GetFileName(Path.GetDirectoryName(p)),DateTime.UtcNow.AddDays(2)));Check(File.Exists(p),"Live work retired");}
            finally{((IDisposable)w).Dispose();}
        }});
        run("abandoned own work needs age and exact identity",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            var p=TrabajoRuta(w);var dir=Path.GetDirectoryName(p);var guid=Path.GetFileName(dir);
            // Simulate process handle release on this disposable fixture only.
            ((IDisposable)w.GetType().GetField("_marcador",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w)).Dispose();
            foreach(var h in (System.Collections.IEnumerable)w.GetType().GetField("_handles",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w))((IDisposable)h).Dispose();
            Check(!(bool)TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,guid,DateTime.UtcNow),"Young work retired");
            Check((bool)TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,guid,DateTime.UtcNow.AddDays(2)),"Own old orphan not retired");
            Check(!Directory.Exists(dir)&&File.Exists(f.Path),"Orphan retirement touches original");
        }});
        run("preflight denial happens before reservation",()=>{using(var f=new DocumentPhaseFixture()){
            var property=typeof(CoordinadorImportacionCarpetas).GetProperty("ValidarCapacidadTrabajo",BindingFlags.Instance|BindingFlags.NonPublic);
            property.SetValue(f.Coordinator,new Action<LoteImportacionCarpetas,ArchivoImportacionCarpetas>((l,a)=>{throw new PerfilImportacionException("RUTA_TRABAJO_NO_ADMITIDA","Bounded failure");}),null);
            Rejected("RUTA_TRABAJO_NO_ADMITIDA",()=>f.Run());Check(f.Reservations==0&&f.Source.Writers==0,"Preflight claimed or invoked writer");
        }});
        run("orphan with changed identity is retained",()=>{using(var f=new StagingV2Fixture()){
            var w=TrabajoCall(f.Store,"AbrirCopiaTrabajo",f.Source.Lot.Contexto,f.Source.FileRecord.StagingRef,f.Source.FileRecord.NombreOriginal);
            var p=TrabajoRuta(w);var dir=Path.GetDirectoryName(p);var marker=Path.Combine(dir,"owner.lock");
            ((IDisposable)w.GetType().GetField("_marcador",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w)).Dispose();
            foreach(var h in (System.Collections.IEnumerable)w.GetType().GetField("_handles",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(w))((IDisposable)h).Dispose();
            var meta=File.ReadAllText(marker).Split('\n');meta[3]="another-object";File.WriteAllText(marker,string.Join("\n",meta),new System.Text.UTF8Encoding(false));
            Rejected("RESULTADO_INCIERTO",()=>TrabajoStatic("RetirarTrabajoHuerfano",f.Source.Stage.Receipt.Root,Path.GetFileName(dir),DateTime.UtcNow.AddDays(2)));
            Check(File.Exists(p)&&File.Exists(f.Path),"Changed identity retired work/original");
        }});
        run("V2 pipeline releases work after failed writer",()=>{using(var f=new AdapterV2Fixture()){
            f.Mode="writer_fail";var result=f.Run();Check(result.Estado=="INCIERTO"&&f.Writers==1,"Writer failure hidden");
            var root=Path.Combine(f.Disk.Source.Stage.Receipt.Root,"App_Data","ICWork");
            Check(Directory.Exists(root)&&Directory.GetDirectories(root).Length==0&&File.Exists(f.Disk.Path),"V2 leaked copy/removed original");
        }});
        Check(count==8,"Work case count changed");Console.WriteLine("DOC133 private work cases: 8 passed; local NTFS and writer doubles; zero real SQL or HTTP");
    }
}
