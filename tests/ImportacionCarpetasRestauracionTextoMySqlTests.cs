using System;
using System.Collections.Generic;
using System.Data;
using System.Diagnostics;
using System.Globalization;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using MySql.Data.MySqlClient;

public static partial class ImportacionCarpetasBehaviorTests {
    static readonly string[] TextMatrixIdentityColumns=new[]{"ID","ID_INVENTARIO_DOCUMENTAL","ID_EXPEDIENTE","ID_USUARIO_GESTION","ID_REGISTRO_PRODUCION_DOCUMENTAL","ID_DOCUMENTO_DOCUARCHI_ALMACEN","ID_EMPRESA_DOCUMENTO","EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE","registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL"};
    public sealed class Doc133TextMatrixScope {
        public int Version {get;set;}
        public string WindowId {get;set;}
        public string TargetSha256 {get;set;}
        public bool TemporaryTablesOnly {get;set;}
        public bool PreserveBusinessResources {get;set;}
    }
    public sealed class Doc133TextMatrixFailure:Exception {
        public Dictionary<string,object> Diagnostics {get;private set;}
        public Doc133TextMatrixFailure(string code,Dictionary<string,object> diagnostics):base(code){Diagnostics=diagnostics;}
    }
    static Doc133TextMatrixScope TextMatrixScope(bool authorized,string text){
        if(!authorized)throw new Exception("DOC133_TEXT_AUTHORIZATION_REQUIRED");
        Doc133TextMatrixScope s;try{s=PerfilImportacionJson.Leer<Doc133TextMatrixScope>(text);}catch{throw new Exception("DOC133_TEXT_SCOPE_INVALID");}
        if(s==null||s.Version!=1||!Regex.IsMatch(s.WindowId??"",@"\A[a-f0-9]{32}\z")||s.TargetSha256!="24cce9f4ae03e1b92b7f0cba1e89f395e9b4434f4c108f5ee571ae9515387b91"||!s.TemporaryTablesOnly||!s.PreserveBusinessResources)throw new Exception("DOC133_TEXT_SCOPE_INVALID");return s;
    }
    sealed class TextMatrixDb {
        public readonly MySqlConnection Connection;
        readonly Stopwatch clock=Stopwatch.StartNew();
        readonly HashSet<string> tables=new HashSet<string>(StringComparer.Ordinal);
        public int Commands,Transactions;
        public int RegisteredTables {get{return tables.Count;}}
        public TextMatrixDb(MySqlConnection connection){Connection=connection;}
        public void Admit(){if(clock.Elapsed>TimeSpan.FromMinutes(10)||Commands>=1024||Transactions>=128)throw new Exception("DOC133_TEXT_BUDGET");}
        public void Register(string table){if(tables.Count>=3||!Regex.IsMatch(table,@"\Adoc133_text_[a-f0-9]{32}_(ascii|latin1|utf8)\z")||!tables.Add(table))throw new Exception("DOC133_TEXT_TABLE_SCOPE");}
        public MySqlCommand Command(string sql,MySqlTransaction tx,params object[] parameters){
            Admit();Commands++;var cmd=new MySqlCommand(sql,Connection,tx);cmd.CommandTimeout=15;
            for(int i=0;i<parameters.Length;i+=2)cmd.Parameters.AddWithValue((string)parameters[i],parameters[i+1]??DBNull.Value);return cmd;
        }
        public int Write(string table,string sql,MySqlTransaction tx,params object[] parameters){
            if(!tables.Contains(table)||!(sql.StartsWith("CREATE TEMPORARY TABLE `"+table+"` ",StringComparison.Ordinal)||sql.StartsWith("INSERT INTO `"+table+"` ",StringComparison.Ordinal)||sql.StartsWith("UPDATE `"+table+"` SET ",StringComparison.Ordinal))||sql.Contains(";"))throw new Exception("DOC133_TEXT_WRITE_SCOPE");
            using(var cmd=Command(sql,tx,parameters))return cmd.ExecuteNonQuery();
        }
        public DataTable Read(string sql,MySqlTransaction tx,params object[] parameters){
            if(!sql.StartsWith("SELECT ",StringComparison.Ordinal)||sql.Contains(";"))throw new Exception("DOC133_TEXT_SELECT_REQUIRED");
            using(var cmd=Command(sql,tx,parameters))using(var adapter=new MySqlDataAdapter(cmd)){var result=new DataTable();adapter.Fill(result);if(result.Rows.Count>2)throw new Exception("DOC133_TEXT_ROWS_LIMIT");return result;}
        }
        public MySqlTransaction Begin(){Admit();Transactions++;return Connection.BeginTransaction(IsolationLevel.ReadCommitted);}
    }
    static string TextMatrixSql(string original,string sourceTable,string table){
        // Substitute only the table token of the SQL emitted by the production
        // primitive. Keep every column, owner/identity filter and binary CAS.
        var prefix="UPDATE "+sourceTable+" SET ";
        if(!original.StartsWith(prefix,StringComparison.Ordinal)||original.Contains(";")||!original.EndsWith(" AND (CAST(CONVERT("+(sourceTable=="ra_cert_indice_expediente"?"segundo_nombre":sourceTable=="registro_producion_documental"?"SEGUNDO_NOMBRE_DOCUMENTO":"NOMBRE")+" USING utf8) AS BINARY) <=> CAST(CONVERT(@anterior USING utf8) AS BINARY))",StringComparison.Ordinal))throw new Exception("DOC133_TEXT_PRODUCTION_SQL_CHANGED");
        return "UPDATE `"+table+"` SET "+original.Substring(prefix.Length);
    }
    static void TextMatrixPreflight(string charset,string value){
        Func<string,object[],DataTable> read=(sql,p)=>DocumentRow(new Dictionary<string,object>{{"COLUMN_NAME","NOMBRE"},{"DATA_TYPE","varchar"},{"CHARACTER_MAXIMUM_LENGTH","250"},{"CHARACTER_SET_NAME",charset},{"IS_NULLABLE","YES"}});
        DocumentCatalogHelper("ValidarCampoPrevio","private_fixture","NOMBRE",value,read);
    }
    static string[] TextMatrixReadValues(string table,Func<string,DataTable> select){
        // Match the product's explicit Unicode projection. The historical driver
        // maps MySQL latin1/cp1252 to ISO-8859-1 even on a UTF-8 connection.
        var row=select("SELECT CONVERT(NOMBRE USING utf8) AS nombre,CONVERT(segundo_nombre USING utf8) AS nombre_indice,CONVERT(SEGUNDO_NOMBRE_DOCUMENTO USING utf8) AS nombre_listado FROM `"+table+"` LIMIT 2").Rows[0];
        return row.ItemArray.Select(value=>value==DBNull.Value?null:Convert.ToString(value,CultureInfo.InvariantCulture)).ToArray();
    }
    static Doc133TextMatrixFailure TextMatrixFailure(Exception error,TextMatrixDb run,string phase,string charset,string field,int positives,int stale,int rollbacks,int rejected){
        var cause=error.GetBaseException();var code=Regex.IsMatch(cause.Message??"",@"\ADOC133_TEXT_[A-Z0-9_]+\z")?cause.Message:"DOC133_TEXT_NATIVE_STOPPED";
        var diagnostics=new Dictionary<string,object>{{"phase",phase},{"charset",charset},{"field",field},{"commands",run==null?0:run.Commands},{"transactions",run==null?0:run.Transactions},{"registeredTemporaryTables",run==null?0:run.RegisteredTables},{"roundTrips",positives},{"staleCasRejected",stale},{"rollbackPoints",rollbacks},{"preflightRejectedWithoutUpdate",rejected},{"businessTableWrites",0},{"http",0},{"applicationSessions",0},{"writerCalls",0}};
        var sqlError=cause as MySqlException;if(sqlError!=null)diagnostics.Add("sqlErrorNumber",sqlError.Number);
        return new Doc133TextMatrixFailure(code,diagnostics);
    }
    // Explicit, isolated MySQL text primitive probe. No product fixture, claims,
    // business tables, native storage writer, IIS or full-repair certification.
    public static Dictionary<string,object> RunDoc133RestorationTextMatrix(bool authorized,string connection,string scopeJson){
        var scope=TextMatrixScope(authorized,scopeJson);MySqlConnectionStringBuilder builder;
        try{builder=new MySqlConnectionStringBuilder(connection);}catch{throw new Exception("DOC133_TEXT_CONNECTION_INVALID");}
        if(Doc133RepairHash(Encoding.UTF8.GetBytes(builder.Server+"|"+builder.Database))!=scope.TargetSha256||builder.Port!=3306)throw new Exception("DOC133_TEXT_TARGET_CHANGED");
        builder.Pooling=false;builder.ConnectionTimeout=5;builder.CharacterSet="utf8";
        int positives=0,stale=0,rollbacks=0,rejected=0,commands=0,transactions=0;string version=null;
        TextMatrixDb run=null;string phase="CONNECT",currentCharset="NONE",currentField="NONE";
        try{
        using(var db=new MySqlConnection(builder.ConnectionString))using(var f=new RestorationFixture()){
            db.Open();run=new TextMatrixDb(db);phase="SESSION";var origin=run.Read("SELECT VERSION() AS version,@@port AS port,@@character_set_connection AS charset LIMIT 1",null).Rows[0];
            if(Convert.ToString(origin["port"])!="3306"||Convert.ToString(origin["charset"])!="utf8")throw new Exception("DOC133_TEXT_SESSION_CHANGED");
            version=Convert.ToString(origin["version"]);if(!Regex.IsMatch(version??"",@"\A[0-9]+\.[0-9]+\.[0-9]+(?:[-.A-Za-z0-9_]*)\z"))throw new Exception("DOC133_TEXT_VERSION_INVALID");
            var view=f.View();var control=(VistaReconciliacionImportacion)Get(view,"Control");var data=(DatosAlmacenamientoImportacion)Get(view,"Datos");var result=control.Intento.Resultado;
            var fields=new[]{new[]{"nombre_indice","segundo_nombre","ra_cert_indice_expediente"},new[]{"segundo_nombre","SEGUNDO_NOMBRE_DOCUMENTO","registro_producion_documental"},new[]{"nombre","NOMBRE","`"+data.GabineteNombre+"`"}};
            foreach(var charset in new[]{"ascii","latin1","utf8"}){
                currentCharset=charset;currentField="NONE";phase="SCHEMA";
                var table="doc133_text_"+scope.WindowId+"_"+charset;run.Register(table);
                var collation=charset=="ascii"?"ascii_general_ci":charset=="latin1"?"latin1_swedish_ci":"utf8_general_ci";
                var ids=TextMatrixIdentityColumns;
                run.Write(table,"CREATE TEMPORARY TABLE `"+table+"` ("+String.Join(",",ids.Select(id=>"`"+id+"` INT UNSIGNED NOT NULL"))+",NOMBRE_GABINETE VARCHAR(64) CHARACTER SET ascii NOT NULL,"+String.Join(",",fields.Select(field=>"`"+field[1]+"` VARCHAR(250) CHARACTER SET "+charset+" COLLATE "+collation+" NULL"))+") ENGINE=InnoDB",null);
                run.Write(table,"INSERT INTO `"+table+"` ("+String.Join(",",ids)+",NOMBRE_GABINETE,NOMBRE,segundo_nombre,SEGUNDO_NOMBRE_DOCUMENTO) VALUES (@d,@i,@e,@u,@i,@d,@a,@e,@i,@g,'seed.pdf','seed.pdf','seed.pdf')",null,"@d",result.DocumentoId,"@i",result.InventarioId,"@e",control.Raiz.IdentidadExpediente.ExpedienteId,"@u",control.Lote.Contexto.UsuarioRef,"@a",control.Lote.Contexto.AmbitoRef,"@g",data.GabineteNombre);
                var observed=run.Read("SELECT CHARSET(NOMBRE) AS charset,COLLATION(NOMBRE) AS collation FROM `"+table+"` LIMIT 2",null).Rows[0];Check(Convert.ToString(observed["charset"])==charset&&Convert.ToString(observed["collation"])==collation,"DOC133_TEXT_SCHEMA_CHANGED");
                Action<string,string,MySqlTransaction> seed=(column,value,tx)=>run.Write(table,"UPDATE `"+table+"` SET `"+column+"`=@value",tx,"@value",value);
                Func<MySqlTransaction,string[]> read=tx=>TextMatrixReadValues(table,sql=>run.Read(sql,tx));
                Action<string[],string,string,MySqlTransaction> apply=(field,actual,expected,tx)=>{
                    var change=new DiferenciaRevisionDocumentoImportacion{clave=field[0],campo="DOCUMENTO:FIXTURE",actual=actual,esperado=expected};
                    Func<string,object[],int> execute=(sql,p)=>run.Write(table,TextMatrixSql(sql,field[2],table),tx,p);
                    RepositoryHelper("AplicarTextoRestauracion",view,change,execute);
                };
                foreach(var field in fields){
                    currentField=field[0];phase="ROUNDTRIP";
                    foreach(var current in new string[]{null,"","original.pdf"}){
                        var target=charset=="ascii"?"O'Brien.pdf":charset=="latin1"?"Órdenes—café.pdf":"Ж漢字—café.pdf";TextMatrixPreflight(charset,target);seed(field[1],current,null);
                        using(var tx=run.Begin()){apply(field,current,target,tx);tx.Commit();}Check(read(null)[Array.IndexOf(new[]{"NOMBRE","segundo_nombre","SEGUNDO_NOMBRE_DOCUMENTO"},field[1])]==target,"DOC133_TEXT_ROUNDTRIP_FAILED");positives++;
                    }
                    phase="STALE_CAS";
                    foreach(var pair in new[]{new[]{"Case.pdf","case.pdf"},new[]{"name.pdf ","name.pdf"},new string[]{"",null},new string[]{null,""}}){
                        seed(field[1],pair[0],null);var before=read(null);bool blocked=false;
                        using(var tx=run.Begin()){try{apply(field,pair[1],"changed.pdf",tx);}catch(PerfilImportacionException error){if(error.Codigo!="CONFLICTO_REVISION")throw;blocked=true;}finally{tx.Rollback();}}
                        Check(blocked&&before.SequenceEqual(read(null)),"DOC133_TEXT_STALE_CAS_ACCEPTED");stale++;
                    }
                }
                currentField="NONE";phase="PREFLIGHT";
                foreach(var invalid in new[]{new string('x',251)+".pdf","control\u0001.pdf","emoji\ud83d\ude00.pdf",charset=="ascii"?"café.pdf":charset=="latin1"?"Ж.pdf":"x\u0000.pdf"}){
                    var before=run.Commands;bool blocked=false;try{TextMatrixPreflight(charset,invalid);}catch(PerfilImportacionException error){if(error.Codigo!="NOMBRE_ARCHIVO_INVALIDO")throw;blocked=true;}Check(blocked&&run.Commands==before,"DOC133_TEXT_PREFLIGHT_NOT_EARLY");rejected++;
                }
                phase="ROLLBACK";
                for(int point=1;point<=3;point++){
                    foreach(var field in fields)seed(field[1],"before.pdf",null);var before=read(null);bool failed=false;
                    using(var tx=run.Begin()){try{for(int field=0;field<fields.Length;field++){apply(fields[field],"before.pdf","after.pdf",tx);if(field+1==point)throw new InvalidOperationException("DOC133_TEXT_EXPECTED_ROLLBACK");}}catch(InvalidOperationException error){if(error.Message!="DOC133_TEXT_EXPECTED_ROLLBACK")throw;failed=true;}finally{tx.Rollback();}}
                    Check(failed&&before.SequenceEqual(read(null)),"DOC133_TEXT_ROLLBACK_NOT_ATOMIC");rollbacks++;
                }
            }commands=run.Commands;transactions=run.Transactions;
        }
        }catch(Exception error){throw TextMatrixFailure(error,run,phase,currentCharset,currentField,positives,stale,rollbacks,rejected);}
        return new Dictionary<string,object>{{"status","PASS_REAL_MYSQL_TEXT_MATRIX"},{"windowId",scope.WindowId},{"serverVersion",version},{"temporaryTables",3},{"charsets",new[]{"ascii","latin1","utf8"}},{"roundTrips",positives},{"staleCasRejected",stale},{"rollbackPoints",rollbacks},{"preflightRejectedWithoutUpdate",rejected},{"commands",commands},{"transactions",transactions},{"businessTableWrites",0},{"applicationSessions",0},{"http",0},{"writerCalls",0},{"fullRestorationFixtureVerified",false},{"concurrentRepairVerified",false},{"controlAuditRollbackVerified",false},{"tableIdentifiersAdapted",true},{"controlModel","SYNTHETIC"},{"sqlTransport","REAL_MYSQL"}};
    }
    public static void RunDoc133TextMatrixGuards(){
        Check(TextMatrixIdentityColumns.Length==9&&TextMatrixIdentityColumns.Distinct(StringComparer.OrdinalIgnoreCase).Count()==TextMatrixIdentityColumns.Length,"DOC133_TEXT_DUPLICATE_COLUMN");
        Action<bool,string,string> denied=(authorized,connection,scope)=>{bool blocked=false;try{RunDoc133RestorationTextMatrix(authorized,connection,scope);}catch(Exception error){blocked=error.Message.StartsWith("DOC133_TEXT_",StringComparison.Ordinal);}Check(blocked,"DOC133_TEXT_GUARD_FAILED");};
        denied(false,"PRIVATE",null);denied(true,"PRIVATE","{}");
        var scope=new Doc133TextMatrixScope{Version=1,WindowId=Guid.NewGuid().ToString("N"),TargetSha256="24cce9f4ae03e1b92b7f0cba1e89f395e9b4434f4c108f5ee571ae9515387b91",TemporaryTablesOnly=true,PreserveBusinessResources=true};
        denied(true,"PRIVATE",PerfilImportacionJson.Escribir(scope));denied(true,"Server=guard.invalid;Database=guard;User ID=fixture",PerfilImportacionJson.Escribir(scope));
        foreach(var charset in new[]{"ascii","latin1","utf8"})TextMatrixPreflight(charset,"O'Brien.pdf");
        var sql="UPDATE ra_cert_indice_expediente SET segundo_nombre=@nuevo WHERE owner=@usuario AND (CAST(CONVERT(segundo_nombre USING utf8) AS BINARY) <=> CAST(CONVERT(@anterior USING utf8) AS BINARY))";
        Check(TextMatrixSql(sql,"ra_cert_indice_expediente","doc133_text_"+scope.WindowId+"_ascii").Contains("WHERE owner=@usuario"),"DOC133_TEXT_FILTER_CHANGED");
        bool rejected=false;try{TextMatrixSql(sql+"; DELETE FROM x","ra_cert_indice_expediente","private");}catch{rejected=true;}Check(rejected,"DOC133_TEXT_SQL_GATE_FAILED");
        TextMatrixReadGuards();
        using(var fixture=new RestorationFixture()){
            var view=fixture.View();var data=(DatosAlmacenamientoImportacion)Get(view,"Datos");
            var fields=new[]{new[]{"nombre_indice","segundo_nombre","ra_cert_indice_expediente"},new[]{"segundo_nombre","SEGUNDO_NOMBRE_DOCUMENTO","registro_producion_documental"},new[]{"nombre","NOMBRE","`"+data.GabineteNombre+"`"}};
            foreach(var field in fields){
                int calls=0;var change=new DiferenciaRevisionDocumentoImportacion{clave=field[0],campo="DOCUMENTO:FIXTURE",actual=null,esperado="O'Brien.pdf"};
                Func<string,object[],int> execute=(statement,parameters)=>{
                    calls++;var adapted=TextMatrixSql(statement,field[2],"doc133_text_"+scope.WindowId+"_ascii");
                    Check(adapted==statement.Replace("UPDATE "+field[2]+" SET ","UPDATE `doc133_text_"+scope.WindowId+"_ascii` SET "),"DOC133_TEXT_FILTER_CHANGED");
                    var values=new Dictionary<string,object>();for(int i=0;i<parameters.Length;i+=2)values.Add((string)parameters[i],parameters[i+1]);
                    Check(values["@anterior"]==DBNull.Value&&(string)values["@nuevo"]==change.esperado&&!statement.Contains(change.esperado),"DOC133_TEXT_PARAMETERS_CHANGED");
                    var clause=statement.Substring(statement.IndexOf(" WHERE ",StringComparison.Ordinal)+7);
                    foreach(Match match in Regex.Matches(clause,@"\b([A-Za-z_][A-Za-z0-9_]*)=@"))Check(TextMatrixIdentityColumns.Contains(match.Groups[1].Value,StringComparer.OrdinalIgnoreCase)||match.Groups[1].Value=="NOMBRE_GABINETE","DOC133_TEXT_IDENTITY_COLUMN_MISSING");
                    return 1;
                };
                RepositoryHelper("AplicarTextoRestauracion",view,change,execute);Check(calls==1,"DOC133_TEXT_PRIMITIVE_NOT_CALLED");
            }
        }
        Console.WriteLine("DOC133 text matrix guards: PASS; connections=0; MySQL matrix NOT_EXECUTED");
    }
    static void TextMatrixReadGuards(){
        var map=typeof(MySqlConnection).Assembly.GetType("MySql.Data.MySqlClient.CharSetMap",true);
        var legacy=(Encoding)map.GetMethod("GetEncoding",BindingFlags.Static|BindingFlags.Public|BindingFlags.NonPublic).Invoke(null,new object[]{null,"latin1"});
        Check(legacy.GetString(Encoding.GetEncoding(1252).GetBytes("Órdenes—café.pdf"))!="Órdenes—café.pdf","DOC133_TEXT_CODEC_FIXTURE_CHANGED");
        foreach(var value in new string[]{null,"","Órdenes—café.pdf","name.pdf ","Case.pdf"}){
            Func<string,DataTable> read=sql=>{
                var row=new Dictionary<string,object>();
                foreach(var field in new[]{new[]{"NOMBRE","nombre"},new[]{"segundo_nombre","nombre_indice"},new[]{"SEGUNDO_NOMBRE_DOCUMENTO","nombre_listado"}})
                    row.Add(field[1],value==null?(object)DBNull.Value:sql.Contains("CONVERT("+field[0]+" USING utf8)")?value:legacy.GetString(Encoding.GetEncoding(1252).GetBytes(value)));
                return DocumentRow(row);
            };
            Check(TextMatrixReadValues("doc133_text_"+new string('a',32)+"_latin1",read).All(actual=>actual==value),"DOC133_TEXT_ROUNDTRIP_FAILED");
        }
        var failure=TextMatrixFailure(new InvalidOperationException("PRIVATE_CONNECTION_AND_VALUES"),null,"ROUNDTRIP","latin1","nombre_indice",9,12,3,4);
        var serialized=PerfilImportacionJson.Escribir(failure.Diagnostics);
        Check(failure.Message=="DOC133_TEXT_NATIVE_STOPPED"&&!serialized.Contains("PRIVATE")&&(int)failure.Diagnostics["roundTrips"]==9&&failure.InnerException==null,"DOC133_TEXT_UNSAFE_FAILURE");
        Console.WriteLine("DOC133 text matrix Unicode read and safe failure diagnostics: PASS; SQL doubles; connections=0");
    }
}
