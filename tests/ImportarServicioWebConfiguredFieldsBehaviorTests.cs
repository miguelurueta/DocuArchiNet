using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using MySql.Data.MySqlClient;
using Newtonsoft.Json;
using P = GestionDocumental_Docuarchi.net;

internal static partial class ImportarServicioWebConfiguredFieldsBehaviorTests {
    static int assertions;
    static void Check(bool value,string name){assertions++;if(!value)throw new Exception(name);}
    static P.ContextoImportacionServicio Context(){return new P.ContextoImportacionServicio(1,1,"fixture",220611,1,82,"INTEGRACIONSII",true);}
    static P.CampoIdentidadExpedienteImportacion Field(string name,bool unique,bool required,string value){return new P.CampoIdentidadExpedienteImportacion{NombreCampo=name,Unico=unique,Obligatorio=required,Valor=value};}
    static P.ConfiguracionExpedienteImportacion Config(params P.CampoIdentidadExpedienteImportacion[] fields){return new P.ConfiguracionExpedienteImportacion{NombreGabinete="MERCANTIL",IdAutoRegistro=1,CreacionAutomaticaHabilitada=true,Modo=P.ModoExpedienteImportacion.GestionarExpediente,CamposConfigurados=fields.ToList(),CamposIdentidad=P.ImportExpedientFieldPolicy.Unicos(fields)};}
    static void Code(P.ConfiguracionExpedienteImportacion c,string expected){var invalid=P.ImportExpedientFieldPolicy.ValidarValores(c);Check((invalid==null?null:invalid.Codigo)==expected,"validation "+expected);}
    sealed class Connections:P.IModuleConnectionFactory {
        public int Count;
        public IDbConnection CreateOpenConnection(P.ContextoModulo c){Count++;return new MySqlConnection("Database=fixture");}
    }
    sealed class Executor:P.IDataExecutor {
        public string Sql;public List<IDataParameter> Parameters;public DataTable Fields;
        public object ExecuteScalar(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps){Sql=sql;Parameters=ps.ToList();return 1;}
        public int ExecuteNonQuery(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps){throw new Exception("NO_WRITES_EXPECTED");}
        public T ExecuteReader<T>(IDbConnection c,IDbTransaction t,string sql,IEnumerable<IDataParameter> ps,Func<IDataReader,T> projector){
            Sql=sql;Parameters=ps.ToList();var table=new DataTable();
            if(sql.Contains("FROM tipo_doc_entrante")){
                table.Columns.Add("nombre_gabinete_workflow");table.Columns.Add("ra_auto_registro_expediente_id_auto_registro",typeof(int));table.Columns.Add("util_Estado_Crea_ExpedienteSII",typeof(int));table.Columns.Add("util_Estado_Multiple_expedienteSII",typeof(int));table.Rows.Add("MERCANTIL",1,1,0);
            }else if(sql.Contains("FROM ra_auto_campo_unico_expediente")){
                Check(!sql.Contains("estado_unico=1"),"metadata includes non unique fields");table=Fields;
            }else if(sql.Contains("FROM ra_dig_tipos_docum_lista_chequeo")){table.Columns.Add("tipo_doc_series_Id_Tipo_Doc_Series",typeof(int));}
            else {table.Columns.Add("ID_EXPEDIENTE",typeof(long));table.Rows.Add(91L);}
            using(var reader=table.CreateDataReader())return projector(reader);
        }
    }
    static void MatrixAndSql(){
        foreach(var name in new[]{"IDENTIFICACION_PERSONA_EXPEDIENTE","NOMBRE_PERSONA_EXPEDIENTE","CODIGO_SERIE_TRD","OTRO_CAMPO"})
        foreach(bool unique in new[]{false,true})foreach(bool required in new[]{false,true})foreach(var value in new[]{"","present"}){
            var c=Config(Field("CODIGO_UNICO",true,true,"510323"),Field(name,unique,required,value));
            Code(c,required&&value==""?"EXPEDIENT_REQUIRED_FIELDS_MISSING":null);
            if(!required||value!="")Check(P.ImportExpedientFieldPolicy.Criterios(c).Count==(unique&&value!=""?2:1),"matrix criteria "+name);
        }
        Code(Config(Field("NOMBRE",false,false,"x")),"EXPEDIENT_IDENTITY_CONFIGURATION_INVALID");
        Code(Config(Field("IDENTIFICACION",true,false,"")),"EXPEDIENT_IDENTITY_VALUES_MISSING");
        Code(Config(Field("Name",true,false,"x"),Field("NAME",false,false,"y")),"EXPEDIENT_IDENTITY_CONFIGURATION_INVALID");
        Code(Config(Field("bad` OR 1=1",true,false,"x")),"EXPEDIENT_IDENTITY_CONFIGURATION_INVALID");
        var connections=new Connections();var executor=new Executor();var lookup=new P.MySqlPhysicalExpedientIdentityLookup(connections,executor);
        var config=Config(Field("OTRO_CAMPO",true,false,"x' OR 1=1 --"),Field("EMPTY_OPTIONAL",true,false,""),Field("REQUIRED_NOT_UNIQUE",false,true,"y"));
        Check(lookup.Buscar(Context(),config).Single()==91,"actual SQL projector");
        Check(executor.Sql.Contains("`OTRO_CAMPO`=@identity0")&&!executor.Sql.Contains("CODIGO_UNICO=")&&!executor.Sql.Contains("EMPTY_OPTIONAL")&&!executor.Sql.Contains("REQUIRED_NOT_UNIQUE"),"SQL uses configured effective identity only");
        Check(executor.Sql.Contains("GABINETE_PRODUCION=@cabinet")&&executor.Sql.Contains("LIMIT 2")&&!executor.Sql.Contains("1=1"),"cabinet scope ambiguity bound and parameters");
        Check((string)executor.Parameters[1].Value=="x' OR 1=1 --","parameter value preserved");
        int calls=connections.Count;
        try{lookup.Buscar(Context(),Config(Field("EMPTY",true,false,"")));throw new Exception("expected invalid identity");}catch(InvalidOperationException ex){Check(ex.Message=="EXPEDIENT_IDENTITY_VALUES_MISSING","invalid identity code");}
        Check(connections.Count==calls,"no empty predicate database query");
        var build=typeof(P.MySqlPhysicalExpedientIdentityLookup).GetMethod("BuildLockName",BindingFlags.NonPublic|BindingFlags.Static);
        var lock1=(string)build.Invoke(null,new object[]{config,"fixture"});
        config.CamposConfigurados[0].Valor="different";
        Check(lock1==(string)build.Invoke(null,new object[]{config,"fixture"}),"partial identity values share cabinet creation lock");
        Check(lock1!=(string)build.Invoke(null,new object[]{config,"other_database"}),"lock database scoped");
        var copy=P.ImportExpedientFieldPolicy.Copiar(config);copy.CamposConfigurados[0].Valor="next inscription";
        Check(config.CamposConfigurados[0].Valor=="different"&&copy.CamposIdentidad[0].Valor=="next inscription","deep copy and identity subset share only local field");
        var fingerprint=P.ImportExpedientFieldPolicy.Describir(config);config.CamposConfigurados[2].Obligatorio=false;
        Check(fingerprint!=P.ImportExpedientFieldPolicy.Describir(config),"non unique required flag changes preflight fingerprint");
        var table=new DataTable();table.Columns.Add("campo_expediente");table.Columns.Add("estado_obligatorio",typeof(int));table.Columns.Add("estado_unico",typeof(int));
        table.Rows.Add("CODIGO_UNICO",1,1);table.Rows.Add("NOMBRE_PERSONA_EXPEDIENTE",1,0);table.Rows.Add("IDENTIFICACION_PERSONA_EXPEDIENTE",0,0);executor.Fields=table;
        var loaded=new P.MySqlImportExpedientConfigurationRepository(connections,executor).Obtener(Context());
        Check(loaded.CamposConfigurados.Count==3&&loaded.CamposIdentidad.Count==1,"repository projects full fields and unique subset");
        Check(loaded.CamposConfigurados[1].Obligatorio&&!loaded.CamposConfigurados[1].Unico,"non unique mandatory retained");
        table.Rows[2]["estado_unico"]=1;loaded=new P.MySqlImportExpedientConfigurationRepository(connections,executor).Obtener(Context());
        Check(loaded.CamposIdentidad.Count==2,"repository reflects changed metadata");
    }
    sealed class Handler:HttpMessageHandler {
        public string Name="CELESTE EXPEDITIONS S.A.S";
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,CancellationToken token){
            var body=request.RequestUri.AbsolutePath.EndsWith("solicitarToken")?"{\"codigoerror\":\"0000\",\"token\":\"fixture-only\"}":JsonConvert.SerializeObject(new{codigoerror="0000",matricula="510323",nit="",identificacion="",nombre=Name});
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK){Content=new StringContent(body,Encoding.UTF8,"application/json")});
        }
    }
    static void Subject(){
        var handler=new Handler();var transport=new P.ExternalImportHttpTransport(new P.ExternalImportHttpClientFactory(handler),new P.ExternalImportHttpResponseValidator(),new P.ExternalImportHttpErrorMapper());
        var client=new P.SiiExternalImportProviderClient(transport,new Uri("http://fixture.invalid/"),"01","fixture","fixture-only",TimeSpan.FromSeconds(2),1048576,new[]{"fixture.invalid"});
        var provider=new P.SiiImportProvider(client,new P.SiiImportContractMapper());
        Func<P.InscripcionImportacion,P.ConfiguracionExpedienteImportacion,P.ResultadoEfectoExpedienteImportacion> materialize=(inscription,configuration)=>{
            var fields=configuration.CamposConfigurados.Select(f=>new P.stru_campos_expediente{campo_expediente=f.NombreCampo,valor_campo_expediente="0"}).ToArray();
            var args=new object[]{inscription,fields};typeof(P.LegacySiiExpedientSubjectResolver).GetMethod("AssignSiiValues",BindingFlags.NonPublic|BindingFlags.Static).Invoke(null,args);
            fields=(P.stru_campos_expediente[])args[1];for(int i=0;i<fields.Length;i++)configuration.CamposConfigurados[i].Valor=fields[i].valor_campo_expediente;
            return P.ImportExpedientFieldPolicy.ValidarValores(configuration);
        };
        var resolver=new P.ModernSiiExpedientSubjectResolver(provider,new P.ImportExpedientIdentityNormalizer(),null,false,materialize);
        var c=Config(Field("CODIGO_UNICO",true,true,""),Field("IDENTIFICACION_PERSONA_EXPEDIENTE",true,false,""),Field("NOMBRE_PERSONA_EXPEDIENTE",false,true,""));
        var result=resolver.Resolver(Context(),new P.InscripcionImportacion{Matricula="510323"},c);
        Check(result.Estado==P.EstadoEfectoExpedienteImportacion.Confirmado,"same SII missing identification accepted when optional");
        Check(c.CamposConfigurados[1].Valor=="","absent identification does not become zero");
        c.CamposConfigurados[1].Obligatorio=true;result=resolver.Resolver(Context(),new P.InscripcionImportacion{Matricula="510323"},c);
        Check(result.Codigo=="EXPEDIENT_REQUIRED_FIELDS_MISSING"&&result.MensajeVisible.Contains("IDENTIFICACION_PERSONA_EXPEDIENTE"),"required identification rejects with field detail");
        handler.Name="";c.CamposConfigurados[1].Obligatorio=false;c.CamposConfigurados[2].Obligatorio=false;
        Check(resolver.Resolver(Context(),new P.InscripcionImportacion{Matricula="510323"},c).Estado==P.EstadoEfectoExpedienteImportacion.Confirmado,"no hardcoded required subject name");
        c.CamposConfigurados[2].Obligatorio=true;result=resolver.Resolver(Context(),new P.InscripcionImportacion{Matricula="510323"},c);
        Check(result.Codigo=="EXPEDIENT_REQUIRED_FIELDS_MISSING"&&result.MensajeVisible.Contains("NOMBRE_PERSONA_EXPEDIENTE"),"non unique required name rejects");
    }
    sealed class Gateway:P.IPhysicalExpedientGateway,P.IConfiguredPhysicalExpedientGateway {
        public List<P.ExpedienteFisicoImportacion> Rows=new List<P.ExpedienteFisicoImportacion>();
        public IList<P.ExpedienteFisicoImportacion> LocalizarConfigurado(P.ContextoImportacionServicio c,P.ConfiguracionExpedienteImportacion cfg){return Rows;}
        public IList<P.ExpedienteFisicoImportacion> Localizar(P.ContextoImportacionServicio c,string cabinet,string key){throw new Exception("PRIMARY_LOOKUP_NOT_EXPECTED");}
        public P.ExpedienteFisicoImportacion Obtener(P.ContextoImportacionServicio c,long id){throw new Exception("UNSCOPED_LOOKUP_NOT_EXPECTED");}
        public P.ResultadoCreacionExpedienteFisico Crear(P.ContextoImportacionServicio c,P.InscripcionImportacion i,P.ConfiguracionExpedienteImportacion cfg,P.IdentidadExpedienteNormalizada identity){throw new Exception("NO_PHYSICAL_WRITES_EXPECTED");}
    }
    static void Physical(){
        var g=new Gateway();var repository=new P.PhysicalImportExpedientRepository(new P.ImportExpedientIdentityNormalizer(),g);
        var c=Config(Field("OTRO_CAMPO",true,true,"key"));var inscription=new P.InscripcionImportacion{Matricula="510323"};
        g.Rows.Add(new P.ExpedienteFisicoImportacion{IdExpediente=91,NombreGabinete="MERCANTIL",ValorIdentidad="other legacy primary",IdentidadConfiguradaVerificada=true});
        Check(repository.Buscar(Context(),inscription,c).IdExpediente==91,"configured SQL proof supports other unique fields");
        Check(repository.Verificar(Context(),92,c).Estado==P.EstadoEfectoExpedienteImportacion.Conflicto,"cache id must match configured identity");
        g.Rows.Add(null);Check(repository.Buscar(Context(),inscription,c).Codigo=="EXPEDIENT_IDENTITY_CONFLICT","ambiguity never hidden by unavailable snapshot");
        g.Rows.Clear();g.Rows.Add(null);Check(repository.Buscar(Context(),inscription,c).Estado!=P.EstadoEfectoExpedienteImportacion.Confirmado,"absent XML snapshot cannot confirm");
    }
    static void Errors(){
        string message="Faltan valores: "+new string('x',1500);
        var dto=P.ImportExecutionErrorCatalog.Crear("EXPEDIENT_REQUIRED_FIELDS_MISSING",message,"ui-fixture",false);
        Check(dto.MensajeVisible==message&&dto.Significado.Contains("obligatorios")&&dto.ReferenciaTrazabilidad=="ui-fixture"&&!dto.EsReintentable,"public error contract full detail and meaning");
        var response=new P.ExecuteImportIntentResponseDto{IntentId="intent-fixture",VersionToken="v1",OperationId="op-fixture",CorrelationId="ui-fixture"};
        typeof(P.ImportServiceOrchestrator).GetMethod("ErrorExecute",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{response,dto.Codigo,message,false});
        var json=JsonConvert.SerializeObject(response);
        Check(!response.Accepted&&response.IntentId=="intent-fixture"&&response.VersionToken=="v1"&&response.Error.MensajeVisible==message,"orchestrator failure preserves full context");
        Check(json.Contains("Significado")&&json.Contains("ui-fixture"),"serialized explanation trace");
        Check(P.ImportExecutionErrorCatalog.Crear("IMPORT_UNAVAILABLE",null,"bad\ntrace").ReferenciaTrazabilidad.Length==32,"invalid trace replaced by safe reference");
        Check(P.ImportExecutionErrorCatalog.CodigoExcepcion("SELECT password FROM credentials")=="IMPORT_UNAVAILABLE","raw exception never public code");
        Check(P.ImportExecutionErrorCatalog.CodigoExcepcion("EXPEDIENT_CONFIGURATION_IDENTITY_FIELDS_QUERY_FAILED")=="EXPEDIENT_CONFIGURATION_IDENTITY_FIELDS_QUERY_FAILED","known configuration failure remains actionable");
    }
    sealed class Ports:P.IImportExpedientConfigurationRepository,P.ISiiExpedientSubjectResolver,P.IImportExpedientRepository,P.IImportExpedientCacheRepository {
        public bool Missing;public int Lookups;
        public P.ConfiguracionExpedienteImportacion Obtener(P.ContextoImportacionServicio c){return Config(Field("OTRO_CAMPO",true,true,""));}
        public P.ResultadoEfectoExpedienteImportacion Resolver(P.ContextoImportacionServicio c,P.InscripcionImportacion i,P.ConfiguracionExpedienteImportacion config){config.CamposConfigurados[0].Valor=Missing?"":i.Matricula;return P.ImportExpedientFieldPolicy.ValidarValores(config)??new P.ResultadoEfectoExpedienteImportacion{Estado=P.EstadoEfectoExpedienteImportacion.Confirmado};}
        public P.InscripcionImportacion Obtener(P.ContextoImportacionServicio c,P.InscripcionImportacion i){return null;}
        public P.ResultadoEfectoExpedienteImportacion RegistrarVerificado(P.ContextoImportacionServicio c,P.InscripcionImportacion i){return new P.ResultadoEfectoExpedienteImportacion{Estado=P.EstadoEfectoExpedienteImportacion.Confirmado};}
        public P.ResultadoEfectoExpedienteImportacion Buscar(P.ContextoImportacionServicio c,P.InscripcionImportacion i,P.ConfiguracionExpedienteImportacion config){Lookups++;Check(config.CamposConfigurados[0].Valor==i.Matricula,"coordinator values isolated for inscription "+i.Matricula);return new P.ResultadoEfectoExpedienteImportacion{Estado=P.EstadoEfectoExpedienteImportacion.Confirmado,IdExpediente=Lookups};}
        public P.ResultadoEfectoExpedienteImportacion Crear(P.ContextoImportacionServicio c,P.InscripcionImportacion i,P.ConfiguracionExpedienteImportacion config){throw new Exception("NO_CREATION_EXPECTED");}
        public P.ResultadoEfectoExpedienteImportacion Verificar(P.ContextoImportacionServicio c,long id,P.ConfiguracionExpedienteImportacion config){throw new Exception("NO_CACHED_ID_EXPECTED");}
    }
    sealed class Runtime:P.IImportIntentRepository,P.IAutorizacionImportacionRepository,P.IImportacionServicioClock,P.IImportIntentTransitionAudit {
        public P.IntencionImportacionServicio Intent;
        public P.IntencionImportacionServicio Obtener(P.ContextoImportacionServicio c,string id){return Intent;}
        public P.IntencionImportacionServicio ObtenerPorIdempotencia(P.ContextoImportacionServicio c,string id){throw new Exception("NO_CREATE_EXPECTED");}
        public P.ResultadoPersistenciaIntencionImportacion CrearOReutilizar(P.ContextoImportacionServicio c,P.IntencionImportacionServicio i){throw new Exception("NO_CREATE_EXPECTED");}
        public bool PersistirPlanExpedientes(P.ContextoImportacionServicio c,P.IntencionImportacionServicio i,P.PlanExpedienteImportacion p){throw new Exception("FAILED_PLAN_MUST_NOT_PERSIST");}
        public bool ActualizarTransicion(P.ContextoImportacionServicio c,P.TransicionImportacion t,P.ResultadoElementoImportacion r){throw new Exception("FAILED_PLAN_MUST_NOT_TRANSITION");}
        public bool UsuarioAutenticado(P.ContextoImportacionServicio c){return true;}public bool PermisoVigente(P.ContextoImportacionServicio c){return true;}public bool TareaOperable(P.ContextoImportacionServicio c){return true;}public bool RutaCoincide(P.ContextoImportacionServicio c){return true;}public bool TramiteCoincide(P.ContextoImportacionServicio c){return true;}public bool ProveedorHabilitado(P.ContextoImportacionServicio c){return true;}
        public DateTime UtcNow(){return DateTime.UtcNow;}
        public void Registrar(P.TransicionImportacion t,bool accepted,string code){throw new Exception("FAILED_PLAN_MUST_NOT_AUDIT_TRANSITION");}
    }
    static void Coordinator(){
        var ports=new Ports();var coordinator=new P.ImportExpedientCoordinator(ports,ports,ports,ports,new P.ImportExpedientPlan());
        var intent=new P.IntencionImportacionServicio{Id="fixture-intent",VersionToken="fixture-version",ContextoOriginal=new P.ContextoIntencionImportacion{IdUsuario=1,IdGrupo=1,LoginUsuario="fixture",IdTarea=220611,IdRuta=1,IdTramite=82,ProviderId="INTEGRACIONSII",Capability=""}};
        intent.Inscripciones.Add(new P.InscripcionImportacion{ClaveInscripcion="one",Matricula="100"});intent.Inscripciones.Add(new P.InscripcionImportacion{ClaveInscripcion="two",Matricula="200"});
        Check(coordinator.Resolver(Context(),intent).Estado==P.EstadoEfectoExpedienteImportacion.Confirmado&&ports.Lookups==2,"coordinator handles independent configured identities");
        ports.Missing=true;var runtime=new Runtime{Intent=intent};var orchestrator=new P.ImportServiceOrchestrator(new P.ValidadorContextoImportacion(runtime),runtime,new P.ImportIntentStateMachine(runtime,runtime),new List<P.IImportExecutionStep>(),coordinator,null);
        var response=orchestrator.Execute(Context(),new P.ExecuteImportIntentRequestDto{IntentId=intent.Id,VersionToken=intent.VersionToken,Capability="",OperationId="fixture-operation",CorrelationId="ui-fixture"});
        Check(!response.Accepted&&response.Error.Codigo=="EXPEDIENT_REQUIRED_FIELDS_MISSING"&&response.Error.MensajeVisible.Contains("OTRO_CAMPO"),"real orchestrator conveys typed failed plan");
        Check(response.IntentId==intent.Id&&response.VersionToken==intent.VersionToken&&response.Error.ReferenciaTrazabilidad=="ui-fixture"&&!string.IsNullOrEmpty(response.Error.Significado),"pre transition failure retains authorized intention trace and meaning");
        Check(ports.Lookups==2,"failed subject does not query physical repository");
    }
    public static int Main(string[] args){try{if(args.Length==2&&args[0]=="diagnostic-child")return DiagnosticChild(args[1]);Diagnostics();MatrixAndSql();Subject();Physical();Errors();Coordinator();Console.WriteLine("DOC135_SII_BEHAVIOR_PASS assertions="+assertions);return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
}
