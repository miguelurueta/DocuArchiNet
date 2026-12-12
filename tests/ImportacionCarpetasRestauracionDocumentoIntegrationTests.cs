using System;
using System.Collections.Generic;
using System.Data;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using MySql.Data.MySqlClient;

// Native repository entry only. Never called by ordinary tests or a web endpoint.
// An authorized host must first provision and seal its own DOC120 fixture.
public static partial class ImportacionCarpetasBehaviorTests {
    public sealed class Doc133RestorationLabScope {
        public int Version {get;set;}
        public string WindowId {get;set;}
        public string RuntimeWindowId {get;set;}
        public string FixtureRunId {get;set;}
        public string EnvironmentHash {get;set;}
        public string RuntimeRoot {get;set;}
        public string CandidateDllSha256 {get;set;}
        public string PlanId {get;set;}
        public string LoteId {get;set;}
        public string RaizId {get;set;}
        public string ArchivoId {get;set;}
        public string IntentoId {get;set;}
        public string DocumentoId {get;set;}
        public string InventarioId {get;set;}
        public uint RevisionLote {get;set;}
        public uint RevisionArchivo {get;set;}
        public bool PreserveResources {get;set;}
    }
    static bool Doc133RepairId(string value){uint number;return value!=null&&Regex.IsMatch(value,@"\A[1-9][0-9]{0,9}\z")&&UInt32.TryParse(value,out number);}
    static string Doc133RepairHash(byte[] bytes){using(var hash=SHA256.Create())return Hex(hash.ComputeHash(bytes));}
    static Doc133RestorationLabScope Doc133RepairScope(bool authorized,string json,ContextoImportacionCarpetas context){
        if(!authorized)throw new Exception("DOC133_REPAIR_AUTHORIZATION_REQUIRED");
        Doc133RestorationLabScope scope;
        try{scope=PerfilImportacionJson.Leer<Doc133RestorationLabScope>(json);}catch{throw new Exception("DOC133_REPAIR_SCOPE_INVALID");}
        Func<string,bool> guid=value=>value!=null&&Regex.IsMatch(value,@"\A[a-f0-9]{32}\z");
        Func<string,bool> digest=value=>value!=null&&Regex.IsMatch(value,@"\A[a-f0-9]{64}\z");
        if(scope==null||!new[]{1,2}.Contains(scope.Version)||!guid(scope.WindowId)||!guid(scope.FixtureRunId)||scope.WindowId==scope.FixtureRunId||!digest(scope.EnvironmentHash)||!digest(scope.CandidateDllSha256)||!scope.PreserveResources||scope.RevisionLote>=UInt32.MaxValue-1||scope.RevisionArchivo>=UInt32.MaxValue-1||!new[]{scope.PlanId,scope.LoteId,scope.RaizId,scope.ArchivoId,scope.IntentoId,scope.DocumentoId,scope.InventarioId}.All(Doc133RepairId)||context==null||context.UsuarioRef!="141"||context.AmbitoRef!="2"||context.NivelRef!="7"||!context.PuedeImportar)throw new Exception("DOC133_REPAIR_SCOPE_INVALID");
        if(scope.Version==1?(scope.RuntimeWindowId!=null||scope.RevisionLote==0||scope.RevisionArchivo==0):(!Doc133ExistingRepairIdentity(scope)||scope.RevisionLote!=0||scope.RevisionArchivo!=0))throw new Exception("DOC133_REPAIR_SCOPE_INVALID");
        try{
            var workspace=Path.GetFullPath(Environment.CurrentDirectory);
            var expected=Path.Combine(workspace,".tmp","doc133-lab-"+(scope.Version==2?scope.RuntimeWindowId:scope.WindowId),"site");
            if(String.IsNullOrEmpty(scope.RuntimeRoot)||!String.Equals(Path.GetFullPath(scope.RuntimeRoot),expected,StringComparison.OrdinalIgnoreCase)||!File.Exists(Path.Combine(workspace,"GestionDocumental-Docuarchi.net.vbproj")))throw new Exception();
            for(var cursor=expected;!String.Equals(cursor,workspace,StringComparison.OrdinalIgnoreCase);cursor=Path.GetDirectoryName(cursor))if((File.GetAttributes(cursor)&FileAttributes.ReparsePoint)!=0)throw new Exception();
            var bin=Path.Combine(expected,"bin");var dll=Path.Combine(bin,"GestionDocumental-Docuarchi.net.dll");
            if((File.GetAttributes(bin)&FileAttributes.ReparsePoint)!=0||(File.GetAttributes(dll)&FileAttributes.ReparsePoint)!=0||Doc133RepairHash(File.ReadAllBytes(dll))!=scope.CandidateDllSha256)throw new Exception();
        }catch{throw new Exception("DOC133_REPAIR_RUNTIME_INVALID");}
        return scope;
    }
    static bool Doc133ExistingRepairIdentity(Doc133RestorationLabScope s){return s.RuntimeWindowId=="1e5f216fbaeeffda63c3e6381b2a3832"&&s.WindowId!=s.RuntimeWindowId&&s.FixtureRunId=="421a32ddb40f49cf535a0672d64f9361"&&s.PlanId=="143"&&s.LoteId=="83"&&s.RaizId=="106"&&s.ArchivoId=="14967"&&s.IntentoId=="27366"&&s.DocumentoId=="19281"&&s.InventarioId=="36990";}
    sealed class Doc133RepairOutcome {
        public RestauracionDocumentoOperacionResultado Result;
        public string Hash;
        public bool Blocked;
        public int Points;
    }
    sealed class Doc133RepairWindow {
        readonly string connection;
        readonly ContextoImportacionCarpetas context;
        readonly Doc133RestorationLabScope scope;
        readonly Stopwatch clock=Stopwatch.StartNew();
        int transactions,selects;
        public int Transactions {get{return transactions;}}
        public int ControlSelects {get{return selects;}}
        public Doc133RepairWindow(string cn,ContextoImportacionCarpetas actor,Doc133RestorationLabScope target){connection=cn;context=actor;scope=target;}
        public void Pause(Action action){Admit();if(Interlocked.Increment(ref transactions)>48)throw new Exception("DOC133_REPAIR_TRANSACTION_BUDGET");action();Admit();}
        void Admit(){if(clock.Elapsed>TimeSpan.FromMinutes(15))throw new Exception("DOC133_REPAIR_WINDOW_EXPIRED");}
        public T Transaction<T>(Func<MySqlConnection,MySqlTransaction,T> action){
            Admit();if(Interlocked.Increment(ref transactions)>48)throw new Exception("DOC133_REPAIR_TRANSACTION_BUDGET");
            using(var db=new MySqlConnection(connection)){db.Open();
                var metadata=typeof(MySqlImportacionCarpetasRepository).GetMethod("LeerMetadatos",BindingFlags.NonPublic|BindingFlags.Static);var defaults=metadata.GetParameters();
                RepositoryHelper("ValidarMetadatos",metadata.Invoke(null,new object[]{db,defaults[1].DefaultValue,defaults[2].DefaultValue,null}));
                using(var tx=db.BeginTransaction(IsolationLevel.ReadCommitted)){
                try{var result=action(db,tx);Admit();tx.Commit();return result;}catch{tx.Rollback();throw;}
            }}
        }
        public DataTable Select(MySqlConnection db,MySqlTransaction tx,string sql,object[] parameters){
            Admit();if(Interlocked.Increment(ref selects)>2048)throw new Exception("DOC133_REPAIR_CONTROL_SELECT_BUDGET");
            if(!sql.StartsWith("SELECT ",StringComparison.Ordinal)||sql.Contains(";"))throw new Exception("DOC133_REPAIR_SELECT_REQUIRED");
            using(var cmd=Command(db,tx,sql,parameters))using(var adapter=new MySqlDataAdapter(cmd)){var table=new DataTable();adapter.Fill(table);if(table.Rows.Count>100)throw new Exception("DOC133_REPAIR_CONTROL_ROWS_EXCEEDED");return table;}
        }
        MySqlCommand Command(MySqlConnection db,MySqlTransaction tx,string sql,object[] parameters){
            Admit();var cmd=new MySqlCommand(sql,db,tx);cmd.CommandTimeout=20;
            for(int i=0;i<parameters.Length;i+=2)cmd.Parameters.AddWithValue((string)parameters[i],parameters[i+1]);return cmd;
        }
        public PerfilImportacionCatalogAdapter Catalog(MySqlConnection db,MySqlTransaction tx){
            return new PerfilImportacionCatalogAdapter(connection,connection,(cn,sql,p)=>{
                if(cn!=connection)throw new Exception("DOC133_REPAIR_ORIGIN_CHANGED");
                return Select(db,tx,sql,p);
            });
        }
        public void Authorize(MySqlConnection db,MySqlTransaction tx,ConfiguracionPerfilImportacion config){
            var owners=Select(db,tx,"SELECT u.id_Remit_Dest_Int,u.Empresa_Gestion_Documental_id_empresa,u.Estado_Usuario,p.IMPORTAR_CARPETAS FROM remit_dest_interno u INNER JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=@actor LIMIT 2",new object[]{"@actor",141});
            if(owners.Rows.Count!=1||Convert.ToString(owners.Rows[0][0])!="141"||Convert.ToString(owners.Rows[0][1])!="2"||Convert.ToString(owners.Rows[0][2])!="1"||Convert.ToString(owners.Rows[0][3])!="1")throw new Exception("DOC133_REPAIR_ACCOUNT_CHANGED");
            var levels=Select(db,tx,"SELECT n.id_nivel FROM ra_pro_niveles n INNER JOIN remit_dest_interno u ON u.id_Remit_Dest_Int=n.remit_dest_interno_id_Remit_Dest_Int WHERE n.id_nivel=@nivel AND n.estado_nivel=1 AND u.Empresa_Gestion_Documental_id_empresa=@empresa AND (u.id_Remit_Dest_Int=@actor OR EXISTS(SELECT 1 FROM ra_pro_permisos_niveles p WHERE p.ra_pro_niveles_id_nivel=n.id_nivel AND p.remit_dest_interno_id_Remit_Dest_Int=@actor AND p.estado_permiso=1 AND p.agregar_expediente=1 AND p.carga_archivo=1)) LIMIT 2",new object[]{"@nivel",7,"@empresa",2,"@actor",141});
            if(levels.Rows.Count!=1)throw new Exception("DOC133_REPAIR_ACCOUNT_CHANGED");
            Catalog(db,tx).AutorizarGabineteImportacion(context,config);
        }
        public object Load(MySqlConnection db,MySqlTransaction tx){
            return RepositoryHelper("CargarRestauracionDocumento",db,tx,context,scope.LoteId,scope.IntentoId,connection,connection,new Action<ConfiguracionPerfilImportacion>(cfg=>Authorize(db,tx,cfg)));
        }
        public int Execute(MySqlConnection db,MySqlTransaction tx,string sql,object[] parameters){using(var cmd=Command(db,tx,sql,parameters))return cmd.ExecuteNonQuery();}
        public string Snapshot(string cabinet){
            if(!Regex.IsMatch(cabinet??"",@"\A[A-Za-z_][A-Za-z0-9_]{0,63}\z"))throw new Exception("DOC133_REPAIR_CABINET_INVALID");
            return Transaction((db,tx)=>{
                var hashes=new List<string>();var p=new object[]{"@lot",UInt32.Parse(scope.LoteId),"@document",UInt32.Parse(scope.DocumentoId),"@inventory",UInt32.Parse(scope.InventarioId)};
                foreach(var sql in new[]{"SELECT * FROM ra_integracion_lote WHERE lote_id=@lot LIMIT 2","SELECT * FROM ra_integracion_raiz WHERE lote_id=@lot ORDER BY raiz_id LIMIT 101","SELECT a.* FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE r.lote_id=@lot ORDER BY a.archivo_id LIMIT 101","SELECT * FROM ra_integracion_intento WHERE lote_id=@lot ORDER BY intento_id LIMIT 101","SELECT * FROM ra_integracion_evento WHERE lote_id=@lot ORDER BY evento_id LIMIT 101","SELECT * FROM registro_producion_documental WHERE ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventory LIMIT 2","SELECT * FROM `"+cabinet+"` WHERE ID=@document AND ID_INVENTARIO_DOCUMENTAL=@inventory LIMIT 2","SELECT * FROM ra_cert_indice_expediente WHERE registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=@inventory LIMIT 2"}){
                    var table=Select(db,tx,sql,p);var rows=table.Rows.Cast<DataRow>().Select(row=>row.ItemArray).ToArray();hashes.Add(Doc133RepairHash(Encoding.UTF8.GetBytes(Newtonsoft.Json.JsonConvert.SerializeObject(rows))));
                }return String.Join("|",hashes);
            });
        }
    }
    static IDisposable Doc133RepairGuard(object view,string runtimeRoot){
        var protocol=Get(view,"Protocolo");var op=Get(protocol,"Operacion");var lot=(LoteImportacionCarpetas)Get(op,"Lote");var file=(ArchivoImportacionCarpetas)Get(op,"Archivo");
        var document=RecoveryRepo("ClasificarRetornoInciertoRestauracion",protocol);
        var limits=new LimitesImportacionCarpetas(2,4,2097152UL,16777216UL,262144,TimeSpan.FromMinutes(1),TimeSpan.FromHours(1));
        var store=new AlmacenStagingImportacion(runtimeRoot,limits,lot,file,10,200);var exclusion=(IDisposable)StagingV2(store,"AbrirExclusionRestauracion",lot.Contexto,document);
        try{
            var type=typeof(PerfilImportacionJson).Assembly.GetType("GuardiaRestauracionDocumentoImportacion",true);var ctor=type.GetConstructors(BindingFlags.Instance|BindingFlags.NonPublic).Single();
            return (IDisposable)ctor.Invoke(new object[]{exclusion,V2Callback(ctor.GetParameters()[1].ParameterType,args=>ExistingDocumentHelper("AbrirOriginalDocumental",Get(view,"RutaDocumento"),file.BytesRecibidos,file.ContenidoHash))});
        }catch(TargetInvocationException error){exclusion.Dispose();throw error.InnerException;}catch{exclusion.Dispose();throw;}
    }
    // Does not seed or reset an attempt, create a document, alter a name as test
    // setup, call a writer, or clean resources. Only the product repair writes.
    public static Dictionary<string,object> RunDoc133RestorationRepositoryIntegration(bool authorized,string connection,ContextoImportacionCarpetas context,string scopeJson){
        var scope=Doc133RepairScope(authorized,scopeJson,context);MySqlConnectionStringBuilder builder;
        try{builder=new MySqlConnectionStringBuilder(connection);}catch{throw new Exception("DOC133_REPAIR_CONNECTION_INVALID");}
        if(Doc133TargetHash(builder)!=scope.EnvironmentHash)throw new Exception("DOC133_REPAIR_ENVIRONMENT_CHANGED");
        builder.Pooling=false;builder.ConnectionTimeout=5;connection=builder.ConnectionString;
        var window=new Doc133RepairWindow(connection,context,scope);var initial=window.Transaction((db,tx)=>window.Load(db,tx));
        var control=(VistaReconciliacionImportacion)Get(initial,"Control");var review=(RevisionDocumentoImportacion)Get(initial,"Revision");
        int pauseRequests=0;
        if(scope.Version==2){
            Check(control.Lote.PlanId==scope.PlanId&&control.Lote.LoteId==scope.LoteId&&control.Raiz.RaizId==scope.RaizId&&control.Archivo.ArchivoId==scope.ArchivoId&&control.Intento.IntentoId==scope.IntentoId&&control.Intento.Resultado.DocumentoId==scope.DocumentoId&&control.Intento.Resultado.InventarioId==scope.InventarioId&&control.Lote.TotalRaices==1&&control.Lote.TotalArchivos==2&&control.Raiz.NombreOriginal=="DOC120-"+scope.FixtureRunId+"-RES"&&control.Lote.Snapshot.PerfilId=="24"&&control.Lote.Snapshot.VersionId=="38"&&!control.Lote.DetencionSolicitada,"DOC133_REPAIR_EXISTING_FIXTURE_CHANGED");
            Check(review!=null&&review.Completa&&review.Diferencias.Count>=1&&(string)ExistingRestorationHelper("Motivo",initial)==null,"DOC133_REPAIR_TEXTUAL_FIXTURE_REQUIRED");
            using(var guard=Doc133RepairGuard(initial,scope.RuntimeRoot)){StagingV2(guard,"Validar");}
            var pauseRepo=new MySqlImportacionCarpetasRepository(connection);
            var coordinator=new CoordinadorImportacionCarpetas(()=>context,pauseRepo,level=>{Check(level=="7","DOC133_REPAIR_ACCOUNT_CHANGED");return context;},(actor,cfg)=>window.Transaction((db,tx)=>{window.Authorize(db,tx,cfg);return true;}));
            window.Pause(()=>{coordinator.SolicitarDetencion(new DetenerLoteImportacionSolicitud{loteId=scope.LoteId,revisionEsperada=control.Lote.Revision});pauseRequests++;});
            scope.RevisionArchivo=control.Archivo.Revision;
            initial=window.Transaction((db,tx)=>window.Load(db,tx));control=(VistaReconciliacionImportacion)Get(initial,"Control");review=(RevisionDocumentoImportacion)Get(initial,"Revision");scope.RevisionLote=control.Lote.Revision;
        }
        Check(control.Lote.LoteId==scope.LoteId&&control.Lote.PlanId==scope.PlanId&&control.Raiz.RaizId==scope.RaizId&&control.Archivo.ArchivoId==scope.ArchivoId&&control.Intento.IntentoId==scope.IntentoId&&control.Intento.Resultado.DocumentoId==scope.DocumentoId&&control.Intento.Resultado.InventarioId==scope.InventarioId&&control.Lote.Revision==scope.RevisionLote&&control.Archivo.Revision==scope.RevisionArchivo&&control.Lote.DetencionSolicitada&&control.Lote.TotalRaices==1&&control.Lote.TotalArchivos==2&&control.Plan.Manifiesto.Raices.Count==1&&control.Plan.Manifiesto.Raices[0].Nombre=="DOC120-"+scope.FixtureRunId+"-RES"&&control.Plan.Manifiesto.Archivos.Count==2&&control.Raiz.NombreOriginal=="DOC120-"+scope.FixtureRunId+"-RES"&&control.Lote.Snapshot.PerfilId=="24"&&control.Lote.Snapshot.VersionId=="38","DOC133_REPAIR_FIXTURE_CHANGED");
        Check(review!=null&&review.Completa&&review.Diferencias.Count>=1&&review.Diferencias.Count<=3&&(string)ExistingRestorationHelper("Motivo",initial)==null,"DOC133_REPAIR_TEXTUAL_FIXTURE_REQUIRED");
        var data=(DatosAlmacenamientoImportacion)Get(initial,"Datos");var before=window.Snapshot(data.GabineteNombre);var repository=new MySqlImportacionCarpetasRepository(connection);
        var siblings=repository.ConsultarArchivos(context,scope.LoteId,new FiltroConsultaImportacion{Pagina=1,TamanoPagina=10}).Elementos;
        Check(siblings.Count==2,"DOC133_REPAIR_FIXTURE_CHANGED");var sibling=siblings.Single(file=>file.ArchivoId!=scope.ArchivoId);var siblingBefore=PerfilImportacionJson.Escribir(sibling);
        string originalProof;
        using(var guard=Doc133RepairGuard(initial,scope.RuntimeRoot)){StagingV2(guard,"Validar");originalProof=(string)Get(guard,"PruebaHash");}
        var pointsObserved=0;
        Func<int,Doc133RepairOutcome> attempt=failAt=>{
            var outcome=new Doc133RepairOutcome();
            var request=new RestaurarMetadatosDocumentoSolicitud{loteId=scope.LoteId,intentoId=scope.IntentoId,revisionEsperada=scope.RevisionLote,claveOperacion=Guid.NewGuid().ToString("N")};
            outcome.Hash=CorreccionNombreImportacion.Huella(new {solicitud=request,contexto=context});
            using(var guard=Doc133RepairGuard(initial,scope.RuntimeRoot)){
                StagingV2(guard,"ConservarDurante",new Action(()=>{
                    window.Transaction((db,tx)=>{
                        var current=window.Load(db,tx);var c=(VistaReconciliacionImportacion)Get(current,"Control");var instant=DateTime.UtcNow;
                        Action point=()=>{outcome.Points++;if(failAt!=0)pointsObserved=Math.Max(pointsObserved,outcome.Points);if(outcome.Points==failAt)throw new InvalidOperationException("DOC133_REPAIR_EXPECTED_ROLLBACK");};
                        Func<string,object[],int> execute=(sql,p)=>{var count=window.Execute(db,tx,sql,p);point();return count;};
                        Action<ResultadoEfectoImportacion> confirm=normal=>RepositoryHelper("PersistirReconciliacion",c,c,normal,instant,execute,new Action<ResultadoEfectoImportacion>(result=>{Doc133RepairRepositoryCall(repository,"RegistrarEventoControl",db,tx,context,scope.LoteId,"ARCHIVO",scope.ArchivoId,scope.IntentoId,"RECONCILIAR_RESULTADO",result.Codigo,instant,result);point();}));
                        Action consolidate=()=>{var method=typeof(MySqlImportacionCarpetasRepository).GetMethod("ConsolidarEnTransaccion",BindingFlags.Instance|BindingFlags.NonPublic);try{method.Invoke(repository,new object[]{db,tx,context,scope.LoteId,instant});}catch(TargetInvocationException error){throw error.InnerException;}point();};
                        var catalog=window.Catalog(db,tx);
                        outcome.Result=(RestauracionDocumentoOperacionResultado)RecoveryRepo("PersistirRestauracionDocumento",initial,current,request,outcome.Hash,guard,instant,execute,new Func<RevisionDocumentoImportacion>(()=>catalog.RevisarAlmacenamiento((ComandoAlmacenamientoCarpetas)ExistingRestorationHelper("Comando",current),(DatosAlmacenamientoImportacion)Get(current,"Datos"),c.Intento.Resultado)),confirm,consolidate,new Action(()=>window.Authorize(db,tx,c.Lote.Snapshot.Configuracion)));
                        point();if(failAt==-1)throw new InvalidOperationException("DOC133_REPAIR_EXPECTED_ROLLBACK");if(failAt>0)throw new Exception("DOC133_REPAIR_POINT_NOT_REACHED");return true;
                    });
                }));
            }return outcome;
        };
        Action<int> rollback=point=>{bool rejected=false;try{attempt(point);}catch(InvalidOperationException error){if(error.Message!="DOC133_REPAIR_EXPECTED_ROLLBACK")throw;rejected=true;}Check(rejected&&before==window.Snapshot(data.GabineteNombre),"DOC133_REPAIR_ROLLBACK_NOT_ATOMIC");};
        rollback(-1);var pointCount=pointsObserved;Check(pointCount>=7&&pointCount<=12,"DOC133_REPAIR_POINTS_CHANGED");for(int point=1;point<pointCount;point++)rollback(point);
        Func<Doc133RepairOutcome> competitor=()=>{try{return attempt(0);}catch(PerfilImportacionException error){if(!new[]{"OPERACION_EN_CURSO","CONFLICTO_REVISION","OPERACION_NO_PERMITIDA"}.Contains(error.Codigo))throw;return new Doc133RepairOutcome{Blocked=true};}};
        var outcomes=Doc115Pair(competitor,competitor);Check(outcomes.Count(result=>!result.Blocked&&result.Result!=null)==1&&outcomes.Count(result=>result.Blocked)==1,"DOC133_REPAIR_RACE_NOT_UNIQUE");var winner=outcomes.Single(result=>!result.Blocked);
        Check(winner.Result.verificado&&winner.Result.documentoId==scope.DocumentoId&&winner.Result.inventarioId==scope.InventarioId,"DOC133_REPAIR_IDENTITY_CHANGED");
        var after=window.Snapshot(data.GabineteNombre);
        for(int lookup=0;lookup<2;lookup++){
            var result=window.Transaction((db,tx)=>{
                var lot=(LoteImportacionCarpetas)RepositoryHelper("BloquearLoteRecepcion",db,tx,context,scope.LoteId);
                window.Authorize(db,tx,lot.Snapshot.Configuracion);
                var audit=RepositoryHelper("LeerHistorialRestauracion",db,tx,lot,winner.Result.claveOperacion,winner.Hash);
                return audit==null?null:(RestauracionDocumentoOperacionResultado)ExistingRestorationHelper("Proyectar",audit,true);
            });
            Check(result!=null&&result.repeticion&&result.verificado&&result.documentoId==scope.DocumentoId&&result.inventarioId==scope.InventarioId,"DOC133_REPAIR_DURABLE_HISTORY_MISSING");
        }
        Check(after==window.Snapshot(data.GabineteNombre),"DOC133_REPAIR_LOOKUP_MUTATED");
        var finalLot=repository.ObtenerLote(context,scope.LoteId);var finalFile=repository.ObtenerArchivo(context,scope.LoteId,scope.ArchivoId);
        Check(finalLot.DetencionSolicitada&&finalFile.EstadoEfecto=="COMPLETADO"&&finalFile.IntentoActivoId==null&&siblingBefore==PerfilImportacionJson.Escribir(repository.ObtenerArchivo(context,scope.LoteId,sibling.ArchivoId)),"DOC133_REPAIR_PAUSE_OR_SIBLING_CHANGED");
        using(var guard=Doc133RepairGuard(initial,scope.RuntimeRoot)){StagingV2(guard,"Validar");Check(originalProof==(string)Get(guard,"PruebaHash"),"DOC133_REPAIR_ORIGINAL_CHANGED");}
        return new Dictionary<string,object>{{"status","PASS_REAL_RESTORATION_FIXTURE"},{"windowId",scope.WindowId},{"loteId",scope.LoteId},{"archivoId",scope.ArchivoId},{"intentoId",scope.IntentoId},{"pauseRequests",pauseRequests},{"rollbackPoints",pointCount},{"concurrentWinners",1},{"textualFields",review.Diferencias.Select(field=>field.Clave).ToArray()},{"writerCalls",0},{"newDocuments",0},{"newReceipts",0},{"controlSelects",window.ControlSelects},{"transactions",window.Transactions},{"pausePreserved",true},{"siblingPreserved",true},{"originalPreserved",true},{"durableResultLookups",2},{"fullCharsetMatrixVerified",false},{"sqlDoubles",false},{"authenticatedIis",false}};
    }
    static object ExistingRestorationHelper(string method,params object[] args){try{return typeof(PerfilImportacionJson).Assembly.GetType("RestauracionDocumentoImportacion",true).GetMethod(method,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,args);}catch(TargetInvocationException error){throw error.InnerException;}}
    static object Doc133RepairRepositoryCall(MySqlImportacionCarpetasRepository repository,string method,params object[] args){try{return typeof(MySqlImportacionCarpetasRepository).GetMethod(method,BindingFlags.Instance|BindingFlags.NonPublic).Invoke(repository,args);}catch(TargetInvocationException error){throw error.InnerException;}}
    public static void RunRestorationIntegrationGuards(){
        var repository=typeof(MySqlImportacionCarpetasRepository);
        foreach(var method in new[]{"CargarRestauracionDocumento","PersistirRestauracionDocumento","PersistirReconciliacion","BloquearLoteRecepcion","LeerHistorialRestauracion","LeerMetadatos","ValidarMetadatos"})Check(repository.GetMethod(method,BindingFlags.NonPublic|BindingFlags.Static)!=null,"DOC133 repair static binding missing");
        foreach(var method in new[]{"RegistrarEventoControl","ConsolidarEnTransaccion"})Check(repository.GetMethod(method,BindingFlags.NonPublic|BindingFlags.Instance)!=null,"DOC133 repair instance binding missing");
        Action<bool,ContextoImportacionCarpetas,string,string> denied=(authorized,context,json,code)=>{bool blocked=false;try{RunDoc133RestorationRepositoryIntegration(authorized,"PRIVATE_CONNECTION_SENTINEL",context,json);}catch(Exception error){blocked=error.Message==code;}Check(blocked,"DOC133 restoration integration guard failed");};
        denied(false,null,null,"DOC133_REPAIR_AUTHORIZATION_REQUIRED");
        foreach(var json in new[]{"{}","null","{\"Version\":1,\"password\":\"PRIVATE\"}"})denied(true,null,json,"DOC133_REPAIR_SCOPE_INVALID");
        var scope=new Doc133RestorationLabScope{Version=1,WindowId=Guid.NewGuid().ToString("N"),FixtureRunId=Guid.NewGuid().ToString("N"),EnvironmentHash=new string('a',64),CandidateDllSha256=new string('b',64),PlanId="900001",LoteId="900002",RaizId="900003",ArchivoId="900004",IntentoId="900005",DocumentoId="900006",InventarioId="900007",RevisionLote=1,RevisionArchivo=1,PreserveResources=true,RuntimeRoot=Environment.CurrentDirectory};
        var actor=new ContextoImportacionCarpetas{UsuarioRef="141",AmbitoRef="2",NivelRef="7",PuedeImportar=true};
        denied(true,actor,PerfilImportacionJson.Escribir(scope),"DOC133_REPAIR_RUNTIME_INVALID");scope.RevisionLote=0;denied(true,actor,PerfilImportacionJson.Escribir(scope),"DOC133_REPAIR_SCOPE_INVALID");scope.RevisionLote=1;actor.UsuarioRef="142";denied(true,actor,PerfilImportacionJson.Escribir(scope),"DOC133_REPAIR_SCOPE_INVALID");
        actor.UsuarioRef="141";scope.RuntimeRoot=Path.Combine(Environment.CurrentDirectory,".tmp","doc133-lab-"+scope.WindowId,"site");Directory.CreateDirectory(Path.Combine(scope.RuntimeRoot,"bin"));
        var marker=Path.Combine(scope.RuntimeRoot,"bin","GestionDocumental-Docuarchi.net.dll");File.WriteAllText(marker,"scope guard fixture; not a managed DLL");scope.CandidateDllSha256=Doc133RepairHash(File.ReadAllBytes(marker));
        denied(true,actor,PerfilImportacionJson.Escribir(scope),"DOC133_REPAIR_CONNECTION_INVALID");
        bool changed=false;try{RunDoc133RestorationRepositoryIntegration(true,"Server=127.0.0.1;Database=guard_only;User ID=fixture",actor,PerfilImportacionJson.Escribir(scope));}catch(Exception error){changed=error.Message=="DOC133_REPAIR_ENVIRONMENT_CHANGED";}Check(changed,"DOC133 repair must bind the environment before opening a connection");
        var existing=new Doc133RestorationLabScope{Version=2,WindowId=Guid.NewGuid().ToString("N"),RuntimeWindowId="1e5f216fbaeeffda63c3e6381b2a3832",FixtureRunId="421a32ddb40f49cf535a0672d64f9361",EnvironmentHash=new string('a',64),CandidateDllSha256=new string('b',64),PlanId="143",LoteId="83",RaizId="106",ArchivoId="14967",IntentoId="27366",DocumentoId="19281",InventarioId="36990",PreserveResources=true,RuntimeRoot=Environment.CurrentDirectory};
        denied(true,actor,PerfilImportacionJson.Escribir(existing),"DOC133_REPAIR_RUNTIME_INVALID");
        existing.LoteId="82";denied(true,actor,PerfilImportacionJson.Escribir(existing),"DOC133_REPAIR_SCOPE_INVALID");existing.LoteId="83";
        existing.RevisionLote=1;denied(true,actor,PerfilImportacionJson.Escribir(existing),"DOC133_REPAIR_SCOPE_INVALID");existing.RevisionLote=0;
        existing.WindowId=existing.RuntimeWindowId;denied(true,actor,PerfilImportacionJson.Escribir(existing),"DOC133_REPAIR_SCOPE_INVALID");
        Console.WriteLine("DOC133 restoration integration guards: passed; connections=0; real MySQL NOT_EXECUTED");
    }
}
