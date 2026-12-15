using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Reflection;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using P = GestionDocumental_Docuarchi.net;

internal static class ImportarServicioWebQueryDiagnosticsBehaviorTests
{
    private static int assertions;
    private static void Check(bool condition, string name) { assertions++; if (!condition) throw new Exception(name); }
    private static byte[] Bytes(string value) { return Encoding.UTF8.GetBytes(value); }
    private const string Empty = "{\"codigoerror\":\"9999\",\"mensajeerror\":\"No se encontraron resultados para el radicado solicitado\",\"inscripciones\":[]}";
    private const string Expired = "{\"codigoerror\":\"9998\",\"mensajeerror\":\"Token Expirado\",\"inscripciones\":[]}";
    private const string Success = "{\"codigoerror\":\"0000\",\"mensajeerror\":\"\",\"inscripciones\":[]}";
    private const string Token = "{\"codigoerror\":\"0000\",\"mensajeerror\":\"\",\"token\":\"synthetic-token\"}";
    private sealed class Handler : HttpMessageHandler {
        public int Tokens, Queries, Requests;
        public int Delay;
        public HttpStatusCode Status = HttpStatusCode.OK;
        public string MediaType = "application/json";
        public readonly List<string> Correlations = new List<string>();
        public Func<int,string> Query = n => Success;
        public Func<int,string> TokenResult = n => Token;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) {
            Requests++; Correlations.Add(string.Join("",request.Headers.GetValues("X-Correlation-Id")));
            if (Delay > 0) await Task.Delay(Delay, ct);
            var isToken = request.RequestUri.AbsolutePath.EndsWith("solicitarToken");
            var body = JObject.Parse(await request.Content.ReadAsStringAsync());
            if (!isToken) Check((string)body["radicado"] == "12345678", "query uses barcode");
            var payload = isToken ? TokenResult(++Tokens) : Query(++Queries);
            return new HttpResponseMessage(isToken ? HttpStatusCode.OK : Status) { Content = new StringContent(payload,Encoding.UTF8,isToken ? "application/json" : MediaType) };
        }
    }
    private sealed class Recorder : P.IExternalServiceAttemptRecorder {
        public readonly List<P.IntentoServicioExterno> Rows = new List<P.IntentoServicioExterno>();
        public bool Fail;
        public void Registrar(P.IntentoServicioExterno row) { Rows.Add(row); if (Fail) throw new Exception("password=sensitive-do-not-log"); }
    }
    private sealed class Sink : P.IExternalServiceTelemetryFallback {
        public int Count;
        public bool Fail;
        public void Write(string operation, string correlation, string category, int code) {
            Count++; Check(correlation == "fixture-correlation", "fallback correlation"); Check(category == "RECORDER_FAILURE" && code == 0,"safe recorder category");
            if (Fail) throw new Exception("sink failure");
        }
    }
    private static P.QueryItemsRequestDto Request() { return new P.QueryItemsRequestDto {TaskId=101,ProviderId="INTEGRACIONSII",CodigoBarras="12345678",OperationId="fixture-operation",CorrelationId="fixture-correlation"}; }
    private static P.SiiExternalImportProviderClient Client(Handler handler, Recorder recorder, Sink sink, int timeout=1000) {
        return new P.SiiExternalImportProviderClient(new P.ExternalImportHttpTransport(new P.ExternalImportHttpClientFactory(handler),new P.ExternalImportHttpResponseValidator(),new P.ExternalImportHttpErrorMapper()),new Uri("http://sii.invalid/"),"01","fixture-user","fixture-password",TimeSpan.FromMilliseconds(timeout),1048576,new[]{"sii.invalid"},recorder,sink);
    }
    private static void ExpectCode(Action action, string code) {
        try { action(); throw new Exception("expected "+code); }
        catch(P.SiiQueryProviderException ex) { Check(ex.Message==code,"code "+code); }
    }
    private static void Classifier(string fixturePath) {
        foreach(JObject fixture in JArray.Parse(System.IO.File.ReadAllText(fixturePath))) {
            var payload = Bytes((string)fixture["payload"]);
            var expected=(string)fixture["expected"];
            if (expected.StartsWith("SII_ITEMS_") || expected=="SII_INSCRIPTIONS_EMPTY") {
                var classified=P.SiiQueryResultClassifier.Classify(payload);
                Check(classified.ResultCode==expected,(string)fixture["id"]);
                var mapped=new P.SiiImportContractMapper().MapQuery(payload,Request());
                Check(mapped.ProviderResultCode==expected,"mapper agrees");
                Check(mapped.Items.Count==(int)fixture["items"],"505 filter count");
                Check(mapped.Error==null && !string.IsNullOrEmpty(mapped.MensajeVisible),"informational result");
            } else ExpectCode(()=>P.SiiQueryResultClassifier.Classify(payload),expected);
        }
    }
    private static void Renewal() {
        var h=new Handler { Query=n=>n==1?Expired:Success }; var r=new Recorder(); var s=new Sink();
        Client(h,r,s).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult();
        Check(h.Tokens==2 && h.Queries==2 && h.Requests==4,"one renewal");
        Check(h.Correlations.TrueForAll(c=>c=="fixture-correlation"),"same correlation");
        Check(r.Rows.Count==4 && r.Rows[1].CodigoDependencia=="9998" && !r.Rows[1].Exitoso && r.Rows[1].Reintentable,"intermediate expired attempt");
        Check(r.Rows[3].Exitoso && r.Rows[3].CodigoDependencia=="0000" && r.Rows[3].CodigoError==null,"final success telemetry");
        Check(r.Rows[0].CodigoDependencia=="0000" && !r.Rows[0].EstadoHttp.HasValue,"token dependency, no invented http");
        h=new Handler {Query=n=>Expired};r=new Recorder();
        ExpectCode(()=>Client(h,r,s).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult(),"SII_TOKEN_RENEWAL_FAILED");
        Check(h.Tokens==2 && h.Queries==2,"no third attempt");
        h=new Handler {Query=n=>Expired,TokenResult=n=>n==1?Token:"{\"codigoerror\":\"9999\",\"mensajeerror\":\"rejected\"}"};
        ExpectCode(()=>Client(h,new Recorder(),s).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult(),"SII_TOKEN_RENEWAL_FAILED");
        Check(h.Tokens==2 && h.Queries==1,"renewal rejected terminates");
        h=new Handler {TokenResult=n=>"{\"codigoerror\":\"9999\",\"mensajeerror\":\"rejected\"}"};
        ExpectCode(()=>Client(h,new Recorder(),s).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult(),"SII_TOKEN_INVALID_CREDENTIALS");
        Check(h.Tokens==1 && h.Queries==0,"initial failure no renewal");
    }
    private static void Diagnostics() {
        var h=new Handler {Query=n=>Empty};var r=new Recorder {Fail=true};var s=new Sink {Fail=true};
        var payload=Client(h,r,s).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult();
        Check(h.Requests==2 && s.Count==2,"recorder and sink failures no retry");
        Check(r.Rows[1].Exitoso && r.Rows[1].CodigoDependencia=="9999" && r.Rows[1].CodigoError==null,"empty availability success");
        Check(r.Rows[1].MensajeDiagnostico=="Consulta completada sin inscripciones.","canonical diagnostic");
        h=new Handler {Query=n=>"{\"codigoerror\":\"9999\",\"mensajeerror\":\"other rejection\",\"inscripciones\":[]}"};r=new Recorder();
        ExpectCode(()=>Client(h,r,new Sink()).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult(),"SII_QUERY_PROVIDER_ERROR");
        Check(h.Requests==2 && r.Rows[1].CodigoDependencia=="9999" && r.Rows[1].CodigoError=="SII_QUERY_PROVIDER_ERROR","separate dependency/internal code");
        h=new Handler {Query=n=>Expired};
        var key=P.SiiImportContractMapper.BuildExternalKey("12345678","RM01","900001","fixture-seal");
        try { Client(h,new Recorder(),new Sink()).DownloadAsync(key,"fixture-correlation",CancellationToken.None).GetAwaiter().GetResult();throw new Exception("download should fail"); }
        catch(InvalidOperationException ex) {Check(ex.Message=="SII_TOKEN_INVALID","download retains explicit error");}
        Check(h.Tokens==1 && h.Queries==1,"download never inherits list renewal");
    }
    private static void Deadlines() {
        var h=new Handler {Delay=45,Query=n=>Expired};
        var watch=System.Diagnostics.Stopwatch.StartNew();
        try {Client(h,new Recorder(),new Sink(),65).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult();throw new Exception("deadline expected");}
        catch(P.ExternalImportHttpException ex) {Check(ex.ErrorDetail.Code=="EXTERNAL_TIMEOUT","common deadline timeout");}
        Check(watch.ElapsedMilliseconds<450 && h.Requests<=3,"deadline not reset for renewal");
        h=new Handler {Delay=200};using(var ct=new CancellationTokenSource(25)) {
            try {Client(h,new Recorder(),new Sink()).QueryItemsAsync(Request(),ct.Token).GetAwaiter().GetResult();throw new Exception("cancel expected");}
            catch(P.ExternalImportHttpException ex) {Check(ex.ErrorDetail.Code=="EXTERNAL_CANCELLED","caller cancellation");}
        }
        Check(h.Requests==1,"cancellation no renewal");
    }
    private static void Contract() {
        var method=typeof(P.WebServiceImportarServicioWebModern).GetMethod("FailureQuery",BindingFlags.NonPublic|BindingFlags.Static);
        var dto=(P.QueryItemsResponseDto)method.Invoke(null,new object[]{Request(),"SII_TOKEN_RENEWAL_FAILED","S-FIXTURE"});
        Check(dto.Radicado=="S-FIXTURE" && dto.Items.Count==0 && dto.Error.EsReintentable,"ASMX safe failure shape");
        Check(dto.Error.ReferenciaTrazabilidad=="fixture-correlation" && dto.Error.MensajeVisible.Contains("renovar"),"ASMX message and correlation");
        var serialized=JObject.Parse(JsonConvert.SerializeObject(dto));
        Check(serialized["Items"].Type==JTokenType.Array && serialized["MensajeVisible"]!=null,"additive serialized contract");
        var invalid=new P.WebServiceImportarServicioWebModern().QueryItems(null);
        Check(invalid.Error.Codigo=="INVALID_REQUEST" && invalid.Items.Count==0,"ASMX invalid request remains guarded");
        Check(!P.ImportQueryPresentationCatalog.Failure("untrusted-body",null).MensajeVisible.Contains("untrusted-body"),"catalog rejects raw external text");
        var normalized=P.ExternalServiceAttemptNormalizer.Create("INTEGRACIONSII","QUERY","fixture-correlation",DateTime.UtcNow,DateTime.UtcNow,1,new Exception("SYNTHETIC_SECRET_VALUE"));
        Check(normalized.CodigoError=="EXTERNAL_INVALID_RESPONSE","unknown exception code never logged verbatim");
    }
    private static void HttpFailures() {
        foreach(var status in new[]{HttpStatusCode.Forbidden,HttpStatusCode.InternalServerError}) {
            var h=new Handler {Status=status};var r=new Recorder();
            try {Client(h,r,new Sink()).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult();throw new Exception("HTTP failure expected");}
            catch(P.ExternalImportHttpException ex) {Check(ex.ErrorDetail.Code==(status==HttpStatusCode.Forbidden?"EXTERNAL_ACCESS_DENIED":"EXTERNAL_UNAVAILABLE"),"HTTP normalized error");}
            Check(h.Requests==2 && h.Queries==1,"HTTP failure never renews token");
            Check(r.Rows[1].EstadoHttp==(int)status,"actual HTTP status preserved");
        }
        var invalid=new Handler {MediaType="text/html",Query=n=>"<html>synthetic</html>"};
        try {Client(invalid,new Recorder(),new Sink()).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult();throw new Exception("media type failure expected");}
        catch(P.ExternalImportHttpException ex) {Check(ex.ErrorDetail.Code=="EXTERNAL_INVALID_RESPONSE","media type rejected");}
        Check(invalid.Requests==2,"invalid media type no retry");
        var malformed=new Handler {Query=n=>"{"};
        ExpectCode(()=>Client(malformed,new Recorder(),new Sink()).QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult(),"SII_QUERY_INVALID_RESPONSE");
        Check(malformed.Requests==2,"malformed JSON no retry");
        var gone=new Handler {Query=n=>Empty};
        try {Client(gone,new Recorder(),new Sink()).DownloadAsync(P.SiiImportContractMapper.BuildExternalKey("12345678","RM01","900001","fixture-seal"),"fixture-correlation",CancellationToken.None).GetAwaiter().GetResult();throw new Exception("selected resource gone expected");}
        catch(InvalidOperationException ex) {Check(ex.Message=="SII_QUERY_PROVIDER_ERROR","selected resource disappearance remains explicit");}
        Check(gone.Tokens==1 && gone.Queries==1,"selected resource disappearance no retry");
    }
    public static int Main(string[] args) {
        try {
            if(args.Length>1) {
                var recorder=new Recorder();
                var client=new P.SiiExternalImportProviderClient(new P.ExternalImportHttpTransport(new P.ExternalImportHttpClientFactory(new HttpClientHandler {UseProxy=false}),new P.ExternalImportHttpResponseValidator(),new P.ExternalImportHttpErrorMapper()),new Uri(args[1]),"01","fixture-user","fixture-password",TimeSpan.FromSeconds(2),1048576,new[]{"127.0.0.1"},recorder,new Sink());
                var payload=client.QueryItemsAsync(Request(),CancellationToken.None).GetAwaiter().GetResult();
                var response=new P.SiiImportContractMapper().MapQuery(payload,Request());
                Check(response.Items.Count==1 && response.Error==null,"loopback real HTTP mapper");
                Check(recorder.Rows.Count==4 && recorder.Rows[1].CodigoDependencia=="9998" && recorder.Rows[3].Exitoso,"loopback renewed sequence");
                Console.WriteLine("DOC134_LOOPBACK_PASS");return 0;
            }
            Classifier(args[0]);Renewal();Diagnostics();Deadlines();Contract();HttpFailures();Console.WriteLine("DOC134_BEHAVIOR_PASS assertions="+assertions);return 0;
        }
        catch(Exception ex) {Console.Error.WriteLine(ex.GetType().Name+": "+ex.Message);return 1;}
    }
}
