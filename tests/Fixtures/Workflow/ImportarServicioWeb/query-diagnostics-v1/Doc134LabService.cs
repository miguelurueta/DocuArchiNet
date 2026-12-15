using System;
using System.Configuration;
using System.IO;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web;
using System.Web.Services;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using P = GestionDocumental_Docuarchi.net;

// Test-only composition. This source is never included in the application project.
namespace Doc134Lab {
    public sealed class ReadOnlyModule : IHttpModule {
        public void Init(HttpApplication app) {
            app.BeginRequest += (sender,args) => {
                var context=((HttpApplication)sender).Context;
                if(!context.Request.IsLocal) {
                    context.Response.StatusCode=403;
                    context.Response.TrySkipIisCustomErrors=true;
                    context.Response.Write("DOC134_LAB_LOCAL_ONLY");
                    context.ApplicationInstance.CompleteRequest();
                    return;
                }
                var path=context.Request.Url.AbsolutePath;
                if(path.IndexOf("WebServiceImportarServicioWebModern.asmx",StringComparison.OrdinalIgnoreCase)<0)return;
                var operation=path.Substring(path.LastIndexOf('/')+1);
                if(operation=="QueryItems" || operation=="ResolveCapabilities")return;
                context.Response.StatusCode=403;
                context.Response.TrySkipIisCustomErrors=true;
                context.Response.Write("DOC134_LAB_READ_ONLY");
                context.ApplicationInstance.CompleteRequest();
            };
        }
        public void Dispose() {}
    }

    [System.Web.Script.Services.ScriptService]
    [WebService(Namespace="http://tempuri.org/")]
    public sealed class QueryService : P.WebServiceImportarServicioWebModern {
        private static readonly object FileLock=new object();
        protected override P.ResultadoResolucionClienteProveedorImportacion ResolveQueryProvider(string providerId,P.IExternalServiceAttemptRecorder ignored) {
            var statePath=ConfigurationManager.AppSettings["Doc134LabStateFile"];
            if(string.IsNullOrWhiteSpace(statePath) || !Context.Request.ApplicationPath.StartsWith("/GestorIA/doc134-",StringComparison.OrdinalIgnoreCase))throw new InvalidOperationException("EXTERNAL_PROVIDER_UNAVAILABLE");
            var state=JObject.Parse(File.ReadAllText(statePath));
            if((string)state["runId"]!=ConfigurationManager.AppSettings["Doc134LabRunId"])throw new InvalidOperationException("EXTERNAL_PROVIDER_UNAVAILABLE");
            var login=Convert.ToString(Context.Session["Login_Usuario_Workfow"]).ToLowerInvariant();
            string loginHash;
            using(var sha=SHA256.Create())loginHash=BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(login))).Replace("-","").ToLowerInvariant();
            if(loginHash!=(string)state["accountSha256"])throw new InvalidOperationException("EXTERNAL_PROVIDER_UNAVAILABLE");
            var endpoint=new Uri((string)state["endpoint"]);
            if(endpoint.Scheme!="http" || endpoint.Host!="127.0.0.1" || endpoint.AbsolutePath!="/" || endpoint.UserInfo.Length!=0 || endpoint.Query.Length!=0 || endpoint.Fragment.Length!=0 || providerId!=P.SiiImportProvider.CanonicalProviderId)throw new InvalidOperationException("EXTERNAL_PROVIDER_UNAVAILABLE");
            var timeout=(int)state["timeoutMs"];
            if(timeout<100 || timeout>5000)throw new InvalidOperationException("EXTERNAL_PROVIDER_UNAVAILABLE");
            var file=Path.Combine(Path.GetDirectoryName(statePath),"observations.jsonl");
            var recorder=new Recorder(file,(string)state["caseId"],(bool?)state["throwRecorder"]==true);
            var sink=new Sink(file,(string)state["caseId"]);
            var transport=new P.ExternalImportHttpTransport(new P.ExternalImportHttpClientFactory(new HttpClientHandler {UseProxy=false}),new P.ExternalImportHttpResponseValidator(),new P.ExternalImportHttpErrorMapper());
            var client=new P.SiiExternalImportProviderClient(transport,endpoint,"01","fixture-user","fixture-password",TimeSpan.FromMilliseconds(timeout),1048576,new[]{"127.0.0.1"},recorder,sink);
            return new P.ResultadoResolucionClienteProveedorImportacion {Cliente=new P.SiiImportProvider(client,new P.SiiImportContractMapper())};
        }
        private static string Safe(string value) {return value!=null&&Regex.IsMatch(value,"^[A-Za-z0-9_-]{1,128}$")?value:null;}
        private static void Write(string file,object value) {lock(FileLock)File.AppendAllText(file,JsonConvert.SerializeObject(value)+Environment.NewLine,Encoding.UTF8);}
        private sealed class Recorder : P.IExternalServiceAttemptRecorder {
            private readonly string file,id; private readonly bool fail;
            public Recorder(string file,string id,bool fail){this.file=file;this.id=id;this.fail=fail;}
            public void Registrar(P.IntentoServicioExterno value) {
                Write(file,new {kind="attempt",caseId=Safe(id),operation=Safe(value.Operacion),correlation=Safe(value.CorrelationId),success=value.Exitoso,error=Safe(value.CodigoError),dependency=value.CodigoDependencia!=null&&Regex.IsMatch(value.CodigoDependencia,"^[0-9]{4}$")?value.CodigoDependencia:null,retry=value.Reintentable,httpStatus=value.EstadoHttp});
                if(fail)throw new InvalidOperationException("SYNTHETIC_RECORDER_FAILURE");
            }
        }
        private sealed class Sink : P.IExternalServiceTelemetryFallback {
            private readonly string file,id;
            public Sink(string file,string id){this.file=file;this.id=id;}
            public void Write(string operation,string correlation,string category,int databaseCode) {
                QueryService.Write(file,new {kind="fallback",caseId=Safe(id),operation=Safe(operation),correlation=Safe(correlation),category=Safe(category),databaseCode=databaseCode});
            }
        }
    }
}
