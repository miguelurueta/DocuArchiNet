using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Reflection;
using System.Web;

public static partial class ImportacionCarpetasBehaviorTests {
    static RevisionDocumentoImportacion CompareDocumentFields(params CampoRevisionDocumentoImportacion[] fields) {
        try { return (RevisionDocumentoImportacion)typeof(RevisionDocumentoImportacion).GetMethod("Comparar",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{fields}); }
        catch(TargetInvocationException error) { throw error.InnerException; }
    }
    public static void RunRevisionDocumento() {
        int cases=0;
        foreach(var pair in new[]{
            new[]{"a\u2014b.pdf","a-b.pdf"},new[]{"a\u00e2b.pdf","a\u2014b.pdf"},
            new[]{"a  b.pdf","a b.pdf"},new[]{"A.pdf","a.pdf"},
            new[]{"e\u0301.pdf","\u00e9.pdf"},new[]{"a.pdf ","a.pdf"},
            new[]{"0007","7"},new[]{"",(string)null},new[]{(string)null,""}
        }) {
            var report=CompareDocumentFields(new CampoRevisionDocumentoImportacion("nombre_indice","DOCUMENTO:INCORPORACION",pair[0],pair[1]));
            Check(report.Completa&&!report.Coincide&&report.Diferencias.Count==1&&report.Diferencias[0].Actual==pair[0]&&report.Diferencias[0].Esperado==pair[1],"DOC133 documentary text was normalized");cases++;
        }
        foreach(var value in new[]{(string)null,"","a\u2014b.pdf","0007"}) {
            var report=CompareDocumentFields(new CampoRevisionDocumentoImportacion("segundo_nombre","DOCUMENTO:NOMBRE_LISTADO",value,value));
            Check(report.Completa&&report.Coincide&&report.Diferencias.Count==0,"DOC133 exact text or NULL differs");cases++;
        }
        var culture=CultureInfo.CurrentCulture;
        try {
            CultureInfo.CurrentCulture=CultureInfo.GetCultureInfo("es-CO");
            foreach(var pair in new[]{new[]{"1.20","1.2"},new[]{"+1.200","1.2"},new[]{"-0.00","0"}}) {
                Check(CompareDocumentFields(new CampoRevisionDocumentoImportacion("valor_0","INDICE_GABINETE:91",pair[0],pair[1],true)).Coincide,"DOC133 decimal scale not invariant");cases++;
            }
            foreach(var actual in new[]{"1,2","1.2 ","1e0","",null,"2.20"}) {
                Check(!CompareDocumentFields(new CampoRevisionDocumentoImportacion("valor_0","INDICE_GABINETE:91",actual,"1.2",true)).Coincide,"DOC133 invalid or different decimal accepted");cases++;
            }
        } finally { CultureInfo.CurrentCulture=culture; }
        var source=new List<CampoRevisionDocumentoImportacion>{
            new CampoRevisionDocumentoImportacion("segundo_nombre","DOCUMENTO:NOMBRE_LISTADO","list","expected list"),
            new CampoRevisionDocumentoImportacion("nombre_indice","DOCUMENTO:INCORPORACION","file\u00e2.pdf","file\u2014.pdf"),
            new CampoRevisionDocumentoImportacion("nombre","DOCUMENTO:NOMBRE_TECNICO",null,"file\u2014.pdf"),
            new CampoRevisionDocumentoImportacion("documento","DOCUMENTO:IDENTIDAD","90","90")};
        var complete=CompareDocumentFields(source.ToArray());source.Clear();
        Check(complete.Completa&&!complete.Coincide&&complete.Campos.Count==4&&complete.Diferencias.Count==3&&complete.Campo=="DOCUMENTO:NOMBRE_LISTADO","DOC133 review stopped at first mismatch or retained mutable input");cases++;
        try{((IList<CampoRevisionDocumentoImportacion>)complete.Campos).Clear();throw new Exception("DOC133 report mutable");}catch(NotSupportedException){}cases++;
        foreach(var fields in new[]{new CampoRevisionDocumentoImportacion[0],new CampoRevisionDocumentoImportacion[]{null},new[]{complete.Campos[0],complete.Campos[0]}}) {
            try{CompareDocumentFields(fields);throw new Exception("DOC133 empty or duplicate projection accepted");}catch(ArgumentException){}cases++;
        }
        DocumentVerificationCases();
        DocumentUnicodeProjectionCases();
        DocumentRevisionCapacityCases();
        DocumentRevisionServiceCases();
        Console.WriteLine("DOC-133 full documentary comparison: "+cases+" pure cases and native SELECT adapter matrix passed; no database or writer");
    }
    static void DocumentUnicodeProjectionCases() {
        var map=typeof(MySql.Data.MySqlClient.MySqlConnection).Assembly.GetType("MySql.Data.MySqlClient.CharSetMap",true);
        var getEncoding=map.GetMethod("GetEncoding",BindingFlags.Static|BindingFlags.Public|BindingFlags.NonPublic);
        var legacy=(System.Text.Encoding)getEncoding.Invoke(null,new object[]{null,"latin1"});
        Check(legacy.GetString(new byte[]{0x97})=="\u0097","DOC133 native driver latin1 fixture changed");
        foreach(var name in new[]{"Orden — 123.pdf","Orden € 123.pdf","Orden “œŸ” 123.pdf","Orden  niño 123.pdf","Orden 日本 123.pdf"})using(var f=new DocumentAdapterFixture(name)) {
            var command=f.Prepare();var c=f.Lot.Contexto;var cfg=f.Lot.Snapshot.Configuracion;
            var classification=DocumentRow(new Dictionary<string,object>{{"expediente","60"},{"relacion","70"},{"nivel",c.NivelRef},{"empresa",c.AmbitoRef},{"usuario",c.UsuarioRef},{"nivel_activo","1"},{"electronico","2"},{"empresa_nivel",c.AmbitoRef},{"autorizado","1"},{"fondo",cfg.FondoRef},{"instrumento",cfg.InstrumentoRef},{"area",cfg.AreaRef},{"serie",cfg.SerieRef},{"subserie",DBNull.Value},{"tipo",cfg.TipoExpedienteRef},{"unidad",cfg.UnidadDocumentalRef}});
            var result=(ResultadoEfectoImportacion)RepositoryHelper("EvidenciaInicialDocumento",command);result.DocumentoId="90";result.InventarioId="100";
            string changed=null;int reads=0;bool indexUtf8=false;
            Func<string,string,object[],System.Data.DataTable> query=(origin,sql,p)=>{
                reads++;Check(sql.StartsWith("SELECT ")&&sql.EndsWith("LIMIT 2")&&!sql.Contains("FOR UPDATE"),"DOC133 Unicode projection mutates/unbounds lookup");
                if(origin=="RA")return classification;
                if(sql.Contains("AS tabla_presente"))return DocumentRow(new Dictionary<string,object>{{"tabla_presente","1"},{"DATA_TYPE","varchar"},{"nombre_configuraciones","1"},{"nombre_visible","1"}});
                var row=new Dictionary<string,object>{{"documento","90"},{"inventario","100"},{"expediente","60"},{"usuario",c.UsuarioRef},{"gabinete","7"},{"documento_inventario","90"},{"expediente_inventario","60"},{"empresa",c.AmbitoRef},{"usuario_inventario",c.UsuarioRef},{"gabinete_nombre",f.Data.GabineteNombre},{"tipologia","9"},{"clase","3"},{"expediente_indice","60"},{"inventario_indice","100"},{"valor_0","0007"},{"tipo_archivo","6"},{"formato_inventario",".PDF"},{"formato_indice",".PDF"},{"nombre_configuraciones","1"},{"nombre_visible","1"}};
                foreach(var par in new Dictionary<string,string>{{"nombre","g.NOMBRE"},{"segundo_nombre","r.SEGUNDO_NOMBRE_DOCUMENTO"},{"nombre_indice","i.segundo_nombre"}}) {
                    // The real driver decodes latin1 bytes as ISO-8859-1. The SQL port
                    // models MySQL's cp1252 -> utf8 projection, without altering data.
                    var value=name+(changed==par.Key?" ":"");
                    row[par.Key]=sql.Contains("CONVERT("+par.Value+" USING utf8)")?System.Text.Encoding.UTF8.GetString(System.Text.Encoding.UTF8.GetBytes(value)):legacy.GetString(System.Text.Encoding.GetEncoding(1252).GetBytes(value));
                }
                indexUtf8=sql.Contains("CAST(g.`CODIGO_DOC` AS CHAR CHARACTER SET utf8) AS valor_0");
                return DocumentRow(row);
            };
            Func<RevisionDocumentoImportacion> review=()=>(RevisionDocumentoImportacion)DocumentCatalogHelper("LeerRevisionAlmacenamiento",command,f.Data,result,query,true);
            Check(review().Coincide&&reads==3,"DOC133 correct native text appears different because of latin1 driver");
            Check(indexUtf8,"DOC133 index projection depends on connection charset");
            foreach(var key in new[]{"nombre","segundo_nombre","nombre_indice"}){changed=key;var r=review();Check(!r.Coincide&&r.Diferencias.Count==1&&r.Diferencias[0].Clave==key,"DOC133 canonical projection hides actual space difference");}
        }
        Console.WriteLine("DOC-133 Unicode SQL projection: native latin1 codec, five names and fifteen real differences passed; SQL doubles, no database");
    }
    static void DocumentRevisionServiceCases() {
        using(var f=new ReconciliationFixture()) {
            int reads=0,checks=0,authorizations=0,protections=0;
            bool allowed=true,changeView=false,changePhysical=false;
            string protectedText=null;
            var original=PerfilImportacionJson.Escribir(f.View());var writers=f.Source.Phase.Source.Writers;
            var capability=(CapacidadRevisionDocumentoImportacion)Activator.CreateInstance(typeof(CapacidadRevisionDocumentoImportacion),BindingFlags.Instance|BindingFlags.NonPublic,null,new object[]{true,"CAPACIDAD_DOCUMENTAL_VERIFICADA",new string('a',64)},CultureInfo.InvariantCulture);
            var service=new ServicioRevisionDocumentoImportacion(
                ()=>ReceiptClone(f.View().Lote.Contexto),
                (c,id)=>ReceiptClone(f.View().Lote.Contexto),
                level=>ReceiptClone(f.View().Lote.Contexto),
                (c,cfg)=>{authorizations++;if(!allowed)throw new PerfilImportacionException("ACCESO_DENEGADO","fixture");},
                (c,lot,attempt)=>{reads++;var view=ReceiptClone(f.View());if(changeView&&reads%2==0)view.Lote.Revision++;return view;},
                command=>{Check(command.EsVerificacion,"DOC133 review has executable command");return f.Source.Phase.Source.Data;},
                (command,data,result)=>{checks++;return CompareDocumentFields(new CampoRevisionDocumentoImportacion("nombre_indice","DOCUMENTO:INCORPORACION",changePhysical&&checks%2==0?"changed":"PRIVATE_ACTUAL","PRIVATE_EXPECTED"));},
                (c,d,r)=>capability,
                text=>{protections++;protectedText=text;return "PROTECTED_OBSERVATION";},
                ()=>new DateTime(2026,12,9,20,0,0,DateTimeKind.Utc));
            var request=new ReconciliarRecursoImportacionSolicitud{loteId="20",intentoId="50",revisionEsperada=f.View().Lote.Revision};
            var result=service.Consultar(request);
            Check(result.completa&&!result.coincide&&result.capacidadMetadatos&&result.diferencias.Count==1&&result.diferencias[0].actual=="PRIVATE_ACTUAL"&&result.diferencias[0].esperado=="PRIVATE_EXPECTED"&&reads==2&&checks==2&&protections==1,"DOC133 read-only review omitted scope, values or recheck");
            Check(result.caducaUtc=="2026-12-09T20:05:00.0000000Z"&&!protectedText.Contains("PRIVATE_")&&protectedText.Contains("vistaHash")&&protectedText.Contains("revisionHash")&&protectedText.Contains("esquemaHash"),"DOC133 observation leaked values or omitted bindings/expiry");
            Check(original==PerfilImportacionJson.Escribir(f.View())&&f.Saves==0&&f.Source.Phase.Source.Writers==writers,"DOC133 review mutated control or called writer");
            allowed=false;Rejected("ACCESO_DENEGADO",()=>service.Consultar(request));Check(checks==2,"DOC133 unauthorized read reached private physical values");allowed=true;
            request.revisionEsperada++;Rejected("CONFLICTO_REVISION",()=>service.Consultar(request));request.revisionEsperada--;
            reads=0;changeView=true;Rejected("CONFLICTO_REVISION",()=>service.Consultar(request));changeView=false;
            checks=0;changePhysical=true;Rejected("CONFLICTO_REVISION",()=>service.Consultar(request));changePhysical=false;
            Check(protections==1,"DOC133 unstable review issued observation");
            var fixture=new ResourceFixture();var prior=HttpContext.Current;int captures=0;
            var ctor=typeof(WebServiceImportacionCarpetas).GetConstructors(BindingFlags.NonPublic|BindingFlags.Instance).Single(c=>c.GetParameters().Length==7);
            Func<HttpContext,string,object,DiagnosticoOperacionImportacion.Captura> capture=(h,o,s)=>{captures++;throw new Exception("DOC133 diagnosis must not persist read");};
            var endpoint=(WebServiceImportacionCarpetas)ctor.Invoke(new object[]{fixture.Adapter,(Func<LimitesImportacionCarpetas>)(()=>RequestLimits()),null,null,null,null,capture});
            typeof(WebServiceImportacionCarpetas).GetProperty("RevisionDocumentoOperativa",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(endpoint,new Func<HttpContext,ServicioRevisionDocumentoImportacion>(h=>service),null);
            Func<string,bool,RespuestaPerfilImportacion> call=(body,csrf)=>{
                var worker=new ImportRequest{Body=System.Text.Encoding.UTF8.GetBytes(body)};var http=SessionFixture(worker:worker);
                worker.Token=ImportacionCarpetasRequestGuard.Emitir(http,RequestContext());if(!csrf)worker.Token=null;HttpContext.Current=http;
                return endpoint.ConsultarRevisionDocumento(new ReconciliarRecursoImportacionSolicitud());
            };
            try {
                string body="{\"solicitud\":"+PerfilImportacionJson.Escribir(request)+"}";
                Check(call(body,true).ok&&captures==0,"DOC133 read endpoint persisted diagnostics or rejected valid scope");
                int before=checks;Check(!call(body,false).ok&&checks==before,"DOC133 invalid CSRF reached review");
                allowed=false;var denied=call(body,true);Check(!denied.ok&&denied.datos==null&&checks==before,"DOC133 endpoint disclosed values after revocation");allowed=true;
                Check(!call(body.Replace("\"loteId\":","\"sql\":\"SELECT PRIVATE\",\"loteId\":"),true).ok&&checks==before,"DOC133 review accepts client SQL");
                Check(captures==0&&f.Saves==0&&f.Source.Phase.Source.Writers==writers,"DOC133 read endpoint invoked mutation ports");
            } finally {HttpContext.Current=prior;}
            Console.WriteLine("DOC-133 read-only review service/ASMX: authority, CSRF, closed input, expiry, stable observations and zero diagnostic writes passed (synthetic HTTP/SELECT)");
        }
    }
    static void DocumentRevisionCapacityCases() {
        using(var f=new DocumentAdapterFixture()) {
            var command=f.Prepare();
            const string connection="Server=doc133.invalid;Database=doc133_fixture;Port=3306;User Id=fixture";
            string engine="InnoDB",tableType="BASE TABLE",charset="utf8",dataType="varchar",length="255",nullable="NO",otherDatabase="doc133_fixture",otherInstance="10";
            bool missingTable=false,duplicateTable=false,missingColumn=false,duplicateColumn=false,omitMetadata=false,metadataCase=false,observedSchema=false;
            int reads=0;
            Func<string,string,object[],System.Data.DataTable> query=(origin,sql,args)=> {
                reads++;Check(sql.StartsWith("SELECT ")&&!sql.Contains("FOR UPDATE")&&!sql.Contains("UPDATE "),"DOC133 capacity mutated data");
                if(sql.Contains("@@hostname"))return DocumentRow(new Dictionary<string,object>{{"base_nombre",origin=="DA"?otherDatabase:"doc133_fixture"},{"servidor","fixture"},{"puerto","3306"},{"instancia",origin=="DA"?otherInstance:"10"}});
                Check(origin=="RA"&&sql.Contains("TABLE_SCHEMA=DATABASE()")&&sql.EndsWith("LIMIT 2")&&sql.Contains("TABLE_NAME=@tabla"),"DOC133 capacity schema unbounded");
                if(sql.Contains("information_schema.TABLES")) {
                    var table=DocumentRow(new Dictionary<string,object>{{"TABLE_NAME",metadataCase?Convert.ToString(args[1]).ToUpperInvariant():args[1]},{"ENGINE",engine},{"TABLE_TYPE",tableType}});
                    if(missingTable)table.Clear();if(duplicateTable)table.ImportRow(table.Rows[0]);return table;
                }
                Check(sql.Contains("COLUMN_NAME=@columna"),"DOC133 column not parametrized");
                if(observedSchema)Check(Convert.ToString(args[3])!="NOMBRE","DOC133 recovery schema requested the absent optional cabinet name");
                bool physicalIndex=Convert.ToString(args[1])=="ra_cert_indice_expediente";
                var column=DocumentRow(new Dictionary<string,object>{{"COLUMN_NAME",metadataCase?Convert.ToString(args[3]).ToUpperInvariant():args[3]},{"DATA_TYPE",dataType},{"CHARACTER_MAXIMUM_LENGTH",observedSchema?(physicalIndex?"250":"255"):length},{"CHARACTER_SET_NAME",charset},{"IS_NULLABLE",observedSchema?(physicalIndex?"NO":"YES"):nullable}});
                if(missingColumn)column.Clear();if(duplicateColumn)column.ImportRow(column.Rows[0]);if(omitMetadata)column.Columns.Remove("CHARACTER_SET_NAME");return column;
            };
            Func<string,RevisionDocumentoImportacion> revision=value=>CompareDocumentFields(
                new CampoRevisionDocumentoImportacion("nombre_indice","DOCUMENTO:INCORPORACION","wrong.pdf",value),
                new CampoRevisionDocumentoImportacion("segundo_nombre","DOCUMENTO:NOMBRE_LISTADO","caption","caption"));
            Func<string,CapacidadRevisionDocumentoImportacion> capacity=value=>(CapacidadRevisionDocumentoImportacion)DocumentCatalogHelper("LeerCapacidadRevision",connection,connection,command,f.Data,revision(value),query);
            var valid=capacity("a\u2014b.pdf");Check(valid.Disponible&&valid.Huella!=null&&reads==12,"DOC133 complete same-origin capacity rejected or schema omitted");
            Check(capacity("a-b.pdf").Huella==valid.Huella,"DOC133 schema fingerprint depends on private values");
            metadataCase=true;Check(capacity("a.pdf").Disponible,"DOC133 physical metadata casing treated as a different textual value");metadataCase=false;
            foreach(var mutate in new Action[]{()=>engine="MyISAM",()=>tableType="VIEW",()=>missingTable=true,()=>duplicateTable=true,()=>missingColumn=true,()=>duplicateColumn=true,()=>omitMetadata=true,()=>otherDatabase="other",()=>otherInstance="11",()=>charset="unknown",()=>length="0",()=>dataType="blob",()=>nullable="unknown"}) {
                mutate();Check(!capacity("a.pdf").Disponible,"DOC133 unsafe capability accepted");
                engine="InnoDB";tableType="BASE TABLE";missingTable=duplicateTable=missingColumn=duplicateColumn=omitMetadata=false;otherDatabase="doc133_fixture";otherInstance="10";charset="utf8";length="255";dataType="varchar";nullable="NO";
            }
            charset="ascii";Check(!capacity("a\u2014b.pdf").Disponible&&capacity("a-b.pdf").Disponible,"DOC133 ASCII representability not enforced");
            charset="latin1";Check(capacity("a\u2014b.pdf").Disponible&&!capacity("a\u0416b.pdf").Disponible,"DOC133 MySQL latin1/CP1252 representability not enforced");
            charset="utf8";length="4";Check(!capacity("a.pdf").Disponible,"DOC133 capacity ignores length");length="255";
            dataType="char";Check(!capacity("a.pdf ").Disponible,"DOC133 CHAR trims unverified trailing space");dataType="varchar";
            Check(!capacity("a\ud83d\ude00.pdf").Disponible&&!capacity("a\nb.pdf").Disponible,"DOC133 unsupported scalar or control accepted");
            var foreign=(CapacidadRevisionDocumentoImportacion)DocumentCatalogHelper("LeerCapacidadRevision",connection,connection.Replace("doc133.invalid","other.invalid"),command,f.Data,revision("a.pdf"),query);
            Check(!foreign.Disponible,"DOC133 different connection origin accepted");
            var nonrepairable=CompareDocumentFields(new CampoRevisionDocumentoImportacion("expediente","DOCUMENTO:IDENTIDAD","wrong","60"));
            reads=0;var denied=(CapacidadRevisionDocumentoImportacion)DocumentCatalogHelper("LeerCapacidadRevision",connection,connection,command,f.Data,nonrepairable,query);
            Check(!denied.Disponible&&reads==0,"DOC133 relation mismatch grants textual repair capacity");
            // Shape observed by authorized read-only window66a1; synthetic
            // SELECTs here do not repeat that window or validate document data.
            observedSchema=true;charset="latin1";reads=0;
            Check(capacity("a\u2014b.pdf").Disponible&&reads==12,"DOC133 observed schema requires an absent cabinet NOMBRE");
            Check(capacity(new string('a',246)+".pdf").Disponible&&!capacity(new string('a',247)+".pdf").Disponible,"DOC133 observed index 250-character boundary not enforced");
            Check(!capacity("a\u0416b.pdf").Disponible,"DOC133 observed latin1 schema grants an unrepresentable value");
            Console.WriteLine("DOC-133 schema capability: same-origin, eight transactional tables, allowlist columns, charset and length passed (synthetic SELECT; no database)");
        }
    }
}
