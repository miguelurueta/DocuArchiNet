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
using MySql.Data.MySqlClient;

public static partial class ImportacionCarpetasBehaviorTests {
    // Entrada explícita, no invocada por el runner ordinario. Requiere una
    // fixture nueva DOC120 del provisionador compartido y ventana DOC133 propia.
    public sealed class Doc133PreparedLabScope {
        public int Version {get;set;}
        public string WindowId {get;set;}
        public string FixtureRunId {get;set;}
        public string EnvironmentHash {get;set;}
        public string RuntimeRoot {get;set;}
        public string RuntimeWindowId {get;set;}
        public string LoteId {get;set;}
        public string RaizId {get;set;}
        public string ArchivoId {get;set;}
        public string IntentoId {get;set;}
        public uint RevisionLote {get;set;}
        public uint RevisionArchivo {get;set;}
        public bool Discardable {get;set;}
        public bool PreserveResources {get;set;}
    }
    static string Doc133TargetHash(MySqlConnectionStringBuilder b){using(var s=SHA256.Create())return Hex(s.ComputeHash(Encoding.UTF8.GetBytes(b.Server+"|"+b.Port+"|"+b.Database)));}
    static object Doc133Load(MySqlConnection db,MySqlTransaction tx,ContextoImportacionCarpetas c,Doc133PreparedLabScope s){return RepositoryHelper("CargarRecuperacionDocumentoV2",db,tx,c,s.LoteId,s.IntentoId);}
    static object Doc133Member(object x,string key){return x.GetType().GetProperty(key).GetValue(x,null);}
    static bool Doc133RuntimeRoot(Doc133PreparedLabScope scope){
      try{
        if(String.IsNullOrEmpty(scope.RuntimeRoot))return false;
        var workspace=Path.GetFullPath(Environment.CurrentDirectory);if(!File.Exists(Path.Combine(workspace,"GestionDocumental-Docuarchi.net.vbproj")))return false;
        if(scope.Version==1&&scope.RuntimeWindowId!=null)return false;
        if(scope.Version==2&&(!Regex.IsMatch(scope.RuntimeWindowId??"",@"\A[a-f0-9]{32}\z")||scope.RuntimeWindowId==scope.WindowId))return false;
        var runtime=Path.GetFullPath(scope.RuntimeRoot);var laboratory=Path.Combine(workspace,".tmp","doc133-lab-"+(scope.Version==2?scope.RuntimeWindowId:scope.WindowId),"site");
        if(runtime!=laboratory&&(scope.Version!=1||runtime!=workspace))return false;
        for(var cursor=runtime;cursor!=workspace;cursor=Path.GetDirectoryName(cursor))if(Directory.Exists(cursor)&&(File.GetAttributes(cursor)&FileAttributes.ReparsePoint)!=0)return false;
        return File.Exists(Path.Combine(runtime,"bin","GestionDocumental-Docuarchi.net.dll"));
      }catch{return false;}
    }
    sealed class Doc133LabResult {public int Writes;public bool Blocked;}
    // Sólo prepara el archivo nuevo de la fixture compartida; no autoriza ni
    // invoca al escritor. El conductor consume su ventana antes de llamarlo.
    public static Dictionary<string,object> PrepareDoc133Laboratory(bool authorized,string connection,string scopeJson){
      if(!authorized)throw new Exception("DOC133_MYSQL_AUTHORIZATION_REQUIRED");
      Doc133PreparedLabScope s;try{s=PerfilImportacionJson.Leer<Doc133PreparedLabScope>(scopeJson);}catch{throw new Exception("DOC133_MYSQL_SCOPE_INVALID");}
      if(s==null||(s.Version!=1&&s.Version!=2)||!s.Discardable||!s.PreserveResources||!Regex.IsMatch(s.WindowId??"",@"\A[a-f0-9]{32}\z")||!Regex.IsMatch(s.FixtureRunId??"",@"\A[a-f0-9]{32}\z")||!Doc133RuntimeRoot(s)||s.IntentoId!=null||s.RevisionLote!=0||s.RevisionArchivo!=0)throw new Exception("DOC133_MYSQL_SCOPE_INVALID");
      var builder=new MySqlConnectionStringBuilder(connection);builder.Pooling=false;builder.ConnectionTimeout=5;
      var repo=new MySqlImportacionCarpetasRepository(builder.ConnectionString);
      var context=repo.ObtenerContextoLote(new ContextoImportacionCarpetas{UsuarioRef="141",AmbitoRef="2",PuedeImportar=true},s.LoteId);
      Check(context.UsuarioRef=="141"&&context.AmbitoRef=="2"&&context.NivelRef=="7"&&context.PuedeImportar,"DOC133_MYSQL_ACCOUNT_CHANGED");
      var lot=repo.ObtenerLote(context,s.LoteId);var root=repo.ConsultarRaices(context,s.LoteId,new FiltroConsultaImportacion{Pagina=1,TamanoPagina=10}).Elementos.Single();
      var files=repo.ConsultarArchivos(context,s.LoteId,new FiltroConsultaImportacion{Pagina=1,TamanoPagina=10}).Elementos;
      var file=files.Single(f=>f.ArchivoId==s.ArchivoId);
      Check(lot.TotalRaices==1&&lot.TotalArchivos==2&&!lot.DetencionSolicitada&&root.RaizId==s.RaizId&&root.NombreOriginal=="DOC120-"+s.FixtureRunId+"-RES"&&lot.Snapshot.PerfilId=="24"&&lot.Snapshot.VersionId=="38"&&files.Count==2&&files.Single(f=>f.ArchivoId!=s.ArchivoId).EstadoEfecto=="COMPLETADO"&&file.EstadoRecepcion=="RECIBIDO"&&file.EstadoEfecto=="NO_INICIADO"&&file.IntentoActivoId==null&&file.BytesPrevistos=="677"&&file.NombreAlmacenamiento==null&&file.IndicesAlmacenamiento==null,"DOC133_MYSQL_FIXTURE_CHANGED");
      var request=new ReclamacionImportacionCarpetas{LoteId=s.LoteId,RecursoId=s.ArchivoId,RecursoTipo="ARCHIVO",Fase="ALMACENAR",RevisionEsperada=file.Revision,TokenReclamacion=Guid.NewGuid().ToString("N"),EjecutorRef="WEB_DOCUMENTO",SolicitudHash=Guid.NewGuid().ToString("N")+Guid.NewGuid().ToString("N")};
      if(file.ObjetivoNombreListado!=null){request.ObjetivoNombreListado=file.ObjetivoNombreListado;request.SolicitudNombreBaseHash=request.SolicitudHash;request.SolicitudHash=(string)typeof(PerfilImportacionJson).Assembly.GetType("NombreListadoDocumentalImportacion",true).GetMethod("HashReclamacion",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{file,request.SolicitudHash});}
      var attempt=repo.ReservarIntento(context,request);Check(attempt.EsNuevaReserva&&attempt.Estado=="RESERVADO","DOC133_MYSQL_RESERVATION_CHANGED");s.IntentoId=attempt.IntentoId;
      lot=repo.ObtenerLote(context,s.LoteId);root=repo.ObtenerBarreraDocumental(context,s.LoteId,s.RaizId).Raiz;file=repo.ObtenerArchivo(context,s.LoteId,s.ArchivoId);
      var command=ComandoAlmacenamientoCarpetas.Preparar(context,root,file,lot.Snapshot,attempt);
      var limits=new LimitesImportacionCarpetas(2,4,2097152UL,16777216UL,262144,TimeSpan.FromMinutes(1),TimeSpan.FromHours(1));
      var store=new AlmacenStagingImportacion(s.RuntimeRoot,limits,lot,file,10,200);
      using(var retained=(IDisposable)StagingV2(store,"ConservarOriginalV2",context)){
        var document=V2("Preparar",command,OriginalV2(retained),lot.Revision);
        try{typeof(MySqlImportacionCarpetasRepository).GetMethod("EjecutarPasoDocumentoV2",BindingFlags.Instance|BindingFlags.NonPublic).Invoke(repo,new object[]{command,document,"INICIO",null});}catch(TargetInvocationException e){throw e.InnerException;}
      }
      lot=repo.ObtenerLote(context,s.LoteId);lot=repo.SolicitarDetencion(context,s.LoteId,lot.Revision);file=repo.ObtenerArchivo(context,s.LoteId,s.ArchivoId);
      s.RevisionLote=lot.Revision;s.RevisionArchivo=file.Revision;s.EnvironmentHash=Doc133TargetHash(builder);
      return new Dictionary<string,object>{{"status","PREPARED_PAUSED"},{"scope",s},{"writerCalls",0}};
    }
    public static Dictionary<string,object> RunDoc133PreparedRepositoryIntegration(bool authorized,string connection,ContextoImportacionCarpetas context,string scopeJson){
        if(!authorized)throw new Exception("DOC133_MYSQL_AUTHORIZATION_REQUIRED");
        Doc133PreparedLabScope scope;
        try{scope=PerfilImportacionJson.Leer<Doc133PreparedLabScope>(scopeJson);}catch{throw new Exception("DOC133_MYSQL_SCOPE_INVALID");}
        Func<string,bool> id=v=>v!=null&&Regex.IsMatch(v,@"\A[1-9][0-9]{0,9}\z")&&UInt64.Parse(v)<=UInt32.MaxValue;
        if(scope==null||(scope.Version!=1&&scope.Version!=2)||!Regex.IsMatch(scope.WindowId??"",@"\A[a-f0-9]{32}\z")||!Regex.IsMatch(scope.FixtureRunId??"",@"\A[a-f0-9]{32}\z")||!Regex.IsMatch(scope.EnvironmentHash??"",@"\A[a-f0-9]{64}\z")||!scope.Discardable||!scope.PreserveResources||!new[]{scope.LoteId,scope.RaizId,scope.ArchivoId,scope.IntentoId}.All(id)||scope.RevisionLote==0||scope.RevisionArchivo==0||context==null||context.UsuarioRef!="141"||context.AmbitoRef!="2"||context.NivelRef!="7"||!context.PuedeImportar||!Doc133RuntimeRoot(scope))throw new Exception("DOC133_MYSQL_SCOPE_INVALID");
        MySqlConnectionStringBuilder builder;try{builder=new MySqlConnectionStringBuilder(connection);}catch{throw new Exception("DOC133_MYSQL_CONNECTION_INVALID");}
        if(Doc133TargetHash(builder)!=scope.EnvironmentHash)throw new Exception("DOC133_MYSQL_ENVIRONMENT_CHANGED");
        builder.Pooling=false;builder.ConnectionTimeout=5;connection=builder.ConnectionString;
        var clock=Stopwatch.StartNew();int transactions=0;
        Action admit=()=>{if(clock.Elapsed>TimeSpan.FromMinutes(15)||transactions>=16)throw new Exception("DOC133_MYSQL_WINDOW_EXCEEDED");};
        Func<object> read=()=>{admit();using(var db=new MySqlConnection(connection)){db.Open();using(var tx=db.BeginTransaction(IsolationLevel.ReadCommitted)){var v=Doc133Load(db,tx,context,scope);tx.Commit();return v;}}};
        try{
            var initial=read();var op=Doc133Member(initial,"Operacion");var lot=(LoteImportacionCarpetas)Doc133Member(op,"Lote");var root=(RaizImportacionCarpetas)Doc133Member(op,"Raiz");var file=(ArchivoImportacionCarpetas)Doc133Member(op,"Archivo");var attempt=(IntentoImportacionCarpetas)Doc133Member(op,"Intento");var plan=(PlanImportacionCarpetas)Doc133Member(initial,"Plan");
            Check(root.NombreOriginal=="DOC120-"+scope.FixtureRunId+"-RES"&&root.RaizId==scope.RaizId&&file.ArchivoId==scope.ArchivoId&&attempt.IntentoId==scope.IntentoId&&lot.Revision==scope.RevisionLote&&file.Revision==scope.RevisionArchivo&&lot.DetencionSolicitada&&lot.TotalRaices==1&&lot.TotalArchivos==2&&lot.Snapshot.PerfilId=="24"&&lot.Snapshot.VersionId=="38"&&plan.Manifiesto.Archivos.Count==2&&file.BytesPrevistos=="677","DOC133_MYSQL_FIXTURE_CHANGED");
            var repository=new MySqlImportacionCarpetasRepository(connection);
            var siblings=repository.ConsultarArchivos(context,scope.LoteId,new FiltroConsultaImportacion{Pagina=1,TamanoPagina=10}); // Inventario acotado de dos originales.
            Check(siblings.Elementos.Count==2&&siblings.Elementos.Any(f=>f.ArchivoId!=file.ArchivoId&&f.EstadoEfecto=="COMPLETADO"&&f.Resultado!=null&&f.Resultado.DocumentoId!=null&&f.Resultado.InventarioId!=null),"DOC133_MYSQL_POPULATED_EXPEDITION_REQUIRED");
            var protectedSibling=PerfilImportacionJson.Escribir(siblings.Elementos.Single(f=>f.ArchivoId!=file.ArchivoId));
            var document=RecoveryRepo("ClasificarPreparado",initial);var outcome=(ResultadoEfectoImportacion)CausalCall("ResultadoRecuperacionV2",initial,document);var expectedHash=(string)CausalCall("HuellaVistaRecuperacionV2",initial);
            var limits=new LimitesImportacionCarpetas(2,4,2097152UL,16777216UL,262144,TimeSpan.FromMinutes(1),TimeSpan.FromHours(1));
            var store=new AlmacenStagingImportacion(scope.RuntimeRoot,limits,lot,file,10,200);string originalProof;
            using(var retained=(IDisposable)StagingV2(store,"ConservarOriginalV2",context))originalProof=PerfilImportacionJson.Escribir(OriginalV2(retained));
            Func<int,Doc133LabResult> close=fail=>{
                var result=new Doc133LabResult();admit();System.Threading.Interlocked.Increment(ref transactions);
                using(var guard=(IDisposable)StagingV2(store,"AbrirGuardiaPreparado",context,document)){
                    StagingV2(guard,"ConservarDurante",new Action(()=>{using(var db=new MySqlConnection(connection)){db.Open();using(var tx=db.BeginTransaction(IsolationLevel.ReadCommitted)){
                        try{
                            var current=Doc133Load(db,tx,context,scope);
                            Func<string,object[],int> write=(sql,p)=>{admit();Check(sql.StartsWith("UPDATE ra_integracion_")||sql.StartsWith("INSERT INTO ra_integracion_evento"),"DOC133_MYSQL_NONCONTROL_WRITE");using(var cmd=new MySqlCommand(sql,db,tx)){cmd.CommandTimeout=20;for(int i=0;i<p.Length;i+=2)cmd.Parameters.AddWithValue((string)p[i],p[i+1]);var affected=cmd.ExecuteNonQuery();result.Writes++;if(result.Writes==fail)throw new InvalidOperationException("DOC133_EXPECTED_ROLLBACK");return affected;}};
                            Action consolidate=()=>{try{typeof(MySqlImportacionCarpetasRepository).GetMethod("ConsolidarEnTransaccion",BindingFlags.Instance|BindingFlags.NonPublic).Invoke(repository,new object[]{db,tx,context,scope.LoteId,DateTime.UtcNow});}catch(TargetInvocationException e){throw e.InnerException;}if(fail==5)throw new InvalidOperationException("DOC133_EXPECTED_ROLLBACK");};
                            RecoveryRepo("PersistirRecuperacionPreparado",initial,current,outcome,guard,DateTime.UtcNow,write,consolidate);tx.Commit();
                        }catch{tx.Rollback();throw;}
                    }}}));
                }
                return result;
            };
            for(int point=1;point<=5;point++){
                bool rollback=false;try{close(point);}catch(InvalidOperationException e){Check(e.Message=="DOC133_EXPECTED_ROLLBACK","DOC133_MYSQL_UNEXPECTED_FAILURE");rollback=true;}
                Check(rollback&&(string)CausalCall("HuellaVistaRecuperacionV2",read())==expectedHash,"DOC133_MYSQL_ROLLBACK_NOT_ATOMIC");
            }
            Func<Doc133LabResult> competitor=()=>{try{return close(0);}catch(PerfilImportacionException e){if(e.Codigo!="OPERACION_EN_CURSO"&&e.Codigo!="CONFLICTO_REVISION")throw;return new Doc133LabResult{Blocked=true};}};
            var results=Doc115Pair(competitor,competitor);Check(results.Count(r=>r.Writes==4)==1&&results.All(r=>r.Writes==0||r.Writes==4),"DOC133_MYSQL_CONCURRENT_DUPLICATION");
            var final=read();var closed=(ResultadoEfectoImportacion)RecoveryRepo("LeerHistorialPreparado",final);Check(closed!=null&&PerfilImportacionJson.Escribir(closed)==PerfilImportacionJson.Escribir(outcome),"DOC133_MYSQL_DURABLE_HISTORY_MISSING");
            var finalOp=Doc133Member(final,"Operacion");var finalLot=(LoteImportacionCarpetas)Doc133Member(finalOp,"Lote");var finalFile=(ArchivoImportacionCarpetas)Doc133Member(finalOp,"Archivo");
            Check(finalLot.DetencionSolicitada&&finalLot.Estado=="DETENIDO"&&finalFile.EstadoEfecto=="NO_INICIADO"&&finalFile.IntentoActivoId==null&&finalFile.Resultado==null,"DOC133_MYSQL_PAUSE_OR_CLAIM_CHANGED");
            Check(protectedSibling==PerfilImportacionJson.Escribir(repository.ConsultarArchivos(context,scope.LoteId,new FiltroConsultaImportacion{Pagina=1,TamanoPagina=10}).Elementos.Single(f=>f.ArchivoId!=file.ArchivoId)),"DOC133_MYSQL_SIBLING_CHANGED");
            using(var retained=(IDisposable)StagingV2(store,"ConservarOriginalV2",context))Check(originalProof==PerfilImportacionJson.Escribir(OriginalV2(retained)),"DOC133_MYSQL_ORIGINAL_CHANGED");
            return new Dictionary<string,object>{{"status","PASS"},{"windowId",scope.WindowId},{"loteId",scope.LoteId},{"archivoId",scope.ArchivoId},{"intentoId",scope.IntentoId},{"rollbackPoints",5},{"concurrentWriteWinners",1},{"writerCalls",0},{"newDocuments",0},{"newReceipts",0},{"pausePreserved",true},{"siblingPreserved",true},{"originalPreserved",true},{"durableHistoryVerified",true}};
        }catch(PerfilImportacionException){throw;}catch{throw new Exception("DOC133_MYSQL_REAL_FAILED_RESULT_UNCERTAIN");}
    }
    public static void RunPreparedIntegrationGuards(){
        var workspace=Path.GetFullPath(Environment.CurrentDirectory);Check(File.Exists(Path.Combine(workspace,"GestionDocumental-Docuarchi.net.vbproj")),"Integration guard tests require the workspace");
        var owner=Guid.NewGuid().ToString("N");var runtime=Path.Combine(workspace,".tmp","doc133-lab-"+owner,"site");Directory.CreateDirectory(Path.Combine(runtime,"bin"));File.WriteAllText(Path.Combine(runtime,"bin","GestionDocumental-Docuarchi.net.dll"),"guard path marker; not an assembly");
        var pathScope=new Doc133PreparedLabScope{Version=2,WindowId=Guid.NewGuid().ToString("N"),RuntimeWindowId=owner,RuntimeRoot=runtime};
        Check(Doc133RuntimeRoot(pathScope),"Continuation rejected its exact original staging root");pathScope.RuntimeWindowId=Guid.NewGuid().ToString("N");Check(!Doc133RuntimeRoot(pathScope),"Continuation accepted a foreign runtime owner");pathScope.RuntimeWindowId=owner;pathScope.RuntimeRoot=workspace;Check(!Doc133RuntimeRoot(pathScope),"Continuation accepted the main runtime");pathScope.RuntimeRoot=runtime;pathScope.Version=1;Check(!Doc133RuntimeRoot(pathScope),"Legacy scope accepted a foreign runtime owner");
        bool preparationDenied=false;try{PrepareDoc133Laboratory(false,"PRIVATE",null);}catch(Exception e){preparationDenied=e.Message=="DOC133_MYSQL_AUTHORIZATION_REQUIRED";}Check(preparationDenied,"Real laboratory preparation has no authorization guard");
        foreach(var input in new[]{"{}","null"}){preparationDenied=false;try{PrepareDoc133Laboratory(true,"PRIVATE",input);}catch(Exception e){preparationDenied=e.Message=="DOC133_MYSQL_SCOPE_INVALID";}Check(preparationDenied,"Real preparation accepted an unscoped input");}
        bool denied=false;try{RunDoc133PreparedRepositoryIntegration(false,"PRIVATE",null,null);}catch(Exception e){denied=e.Message=="DOC133_MYSQL_AUTHORIZATION_REQUIRED";}Check(denied,"Real integration has no authorization guard");
        foreach(var input in new[]{"{}","null","{\"Version\":1,\"password\":\"PRIVATE\"}"}){denied=false;try{RunDoc133PreparedRepositoryIntegration(true,"PRIVATE",null,input);}catch(Exception e){denied=e.Message=="DOC133_MYSQL_SCOPE_INVALID";}Check(denied,"Real integration accepted an unscoped input");}
        Console.WriteLine("DOC133 real integration entry guards: passed; no connection opened; real MySQL cases NOT_EXECUTED");
    }
}
