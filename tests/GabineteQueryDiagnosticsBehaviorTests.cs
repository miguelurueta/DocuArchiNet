using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json.Linq;
using P = GestionDocumental_Docuarchi.net;

internal static class GabineteQueryDiagnosticsBehaviorTests {
    static int checks;
    static void Check(bool ok,string code){checks++;if(!ok)throw new Exception("GAB_DIAG_"+code);}
    sealed class Capture:P.IGabineteQueryDiagnosticSink {
        public string Json; public bool Fail,Reject;
        public bool TryWrite(string json){if(Fail)throw new IOException("PRIVATE_SENTINEL");Json=json;return !Reject;}
    }
    static string Dir(string root){return Path.Combine(root,"App_Data","GabineteQueryDiagnostics");}
    static string[] Logs(string root){return Directory.Exists(Dir(root))?Directory.GetFiles(Dir(root),"gab-errors-*.jsonl"):new string[0];}
    static string Name(int pid){return "gab-errors-"+DateTime.UtcNow.ToString("yyyyMMdd")+"-p"+pid+"-"+Guid.NewGuid().ToString("N")+".jsonl";}
    static bool Warm(P.GabineteQueryDiagnosticFileSink sink,string line){for(int i=0;i<5;i++){if(sink.TryWrite(line))return true;Thread.Sleep(20);}return false;}
    static void SafeRoot(string root){string full=Path.GetFullPath(root),temp=Path.GetFullPath(Path.GetTempPath());if(!full.StartsWith(temp,StringComparison.OrdinalIgnoreCase)||!Path.GetFileName(full).StartsWith("doc135-gab-diag-"))throw new Exception("GAB_DIAG_UNSAFE_FIXTURE_PATH");}
    public static bool Child(string[] args){
        if(args.Length!=2||args[0]!="gab-diag-child")return false;
        SafeRoot(args[1]);var sink=new P.GabineteQueryDiagnosticFileSink(args[1]);for(int i=0;i<20;i++)sink.TryWrite("{\"worker\":true}");return true;
    }
    static Exception Cause(){try{throw new TimeoutException("SELECT 'PRIVATE_SENTINEL' password=PRIVATE_SENTINEL");}catch(Exception ex){return new InvalidOperationException("C:\\customer\\PRIVATE_SENTINEL",ex);}}
    static void Privacy(){
        var sink=new Capture();var cause=Cause();
        P.GabineteQueryDiagnostics.Mark(cause,"READ");P.GabineteQueryDiagnostics.Mark(cause,"AUTHORIZE");
        Check(P.GabineteQueryDiagnostics.TryRecord("Query","diag-safe","PROJECT",12,cause,sink),"RECORD_ACCEPTED");
        var json=sink.Json;var record=JObject.Parse(json);
        Check((string)record["Stage"]=="READ"&&(string)record["Reference"]=="diag-safe"&&(long)record["ElapsedMs"]==12,"PRECISE_STAGE_AND_TRACE");
        Check(record["Utc"].Type==JTokenType.Date&&record["Utc"].ToObject<DateTime>().Kind==DateTimeKind.Utc,"UTC");
        Check(record["Exceptions"].Count()==2&&(string)record["Exceptions"][1]["Message"]=="TIMEOUT","CHAIN_CATEGORY");
        Check(record["Exceptions"][1]["Methods"].Any(x=>x.ToString().Contains("Cause")),"METHOD_WITHOUT_SOURCE_PATH");
        Check(!json.Contains("PRIVATE_SENTINEL")&&!json.Contains("SELECT")&&!json.Contains("password")&&!json.Contains("customer"),"NO_MESSAGES_OR_SQL");
        Check((string)record["Exceptions"][0]["Message"]=="DETAIL_REDACTED","UNKNOWN_MESSAGE_REDACTED");
        Check(record.Properties().Select(p=>p.Name).OrderBy(x=>x).SequenceEqual(new[]{"ElapsedMs","Exceptions","Operation","Reference","Stage","Truncated","Utc","Version"}),"NO_REQUEST_DATA_FIELDS");
        var original=cause;
        try{P.GabineteQueryDiagnostics.AtStage<int>("EXECUTE",()=>{throw original;});throw new Exception("Missing failure");}catch(InvalidOperationException ex){Check(Object.ReferenceEquals(ex,original),"AT_STAGE_PRESERVES_EXCEPTION");}
        sink.Fail=true;Check(!P.GabineteQueryDiagnostics.TryRecord("Query","diag-safe","READ",0,cause,sink)&&Object.ReferenceEquals(cause,original),"THROWING_SINK_INNOCUOUS");
        sink.Fail=false;sink.Reject=true;Check(!P.GabineteQueryDiagnostics.TryRecord("Query","diag-safe","READ",0,cause,sink),"REJECTING_SINK_INNOCUOUS");
        record=JObject.Parse(P.GabineteQueryDiagnostics.Serialize("PRIVATE_SENTINEL","bad\nPRIVATE_SENTINEL","PRIVATE_SENTINEL",-1,new Exception("PRIVATE_SENTINEL")));
        Check((string)record["Operation"]=="UNKNOWN"&&(string)record["Reference"]=="INVALID"&&(string)record["Stage"]=="UNKNOWN"&&(long)record["ElapsedMs"]==0,"CONTEXT_ALLOWLIST");
        Check(!record.ToString().Contains("PRIVATE_SENTINEL"),"CONTEXT_SECRET_REDACTED");
        foreach(string op in new[]{"Query","Suggestions","ReadRequest"})Check((string)JObject.Parse(P.GabineteQueryDiagnostics.Serialize(op,"safe","REQUEST",0,null))["Operation"]==op,"OPERATION_"+op);
        foreach(string stage in new[]{"REQUEST","AUTHORIZE","METADATA","CONNECTION","COMMAND","EXECUTE","READ","DISPOSE","BUILD","CURSOR","PROJECT","SERIALIZE"})Check(P.GabineteQueryDiagnostics.Stage(stage)==stage,"STAGE_"+stage);
        foreach(string code in new[]{"GAB_QUERY_INVALID","GAB_QUERY_FORBIDDEN","GAB_QUERY_SESSION_EXPIRED","GAB_QUERY_CURSOR_EXPIRED","GAB_QUERY_TIMEOUT","GAB_QUERY_INVALID_RESPONSE","GAB_QUERY_UNAVAILABLE","GAB_EXPORT_LIMIT","GAB_EXPORT_BUSY","GAB_EXPORT_EXPIRED","GAB_EXPORT_UNAVAILABLE"}){
            record=JObject.Parse(P.GabineteQueryDiagnostics.Serialize("Query","safe","REQUEST",0,new P.GabineteQueryException(code)));Check((string)record["Exceptions"][0]["Message"]==code,"KNOWN_CODE_"+code);
        }
        var ctor=typeof(MySql.Data.MySqlClient.MySqlException).GetConstructor(BindingFlags.NonPublic|BindingFlags.Public|BindingFlags.Instance,null,new[]{typeof(string),typeof(int)},null);
        foreach(int code in new[]{3024,-2,1146,1045,9999}){
            var sql=(Exception)ctor.Invoke(new object[]{"SELECT PRIVATE_SENTINEL",code});record=JObject.Parse(P.GabineteQueryDiagnostics.Serialize("Query","safe","READ",1,sql));Check((int)record["Exceptions"][0]["MySqlNumber"]==code&&(string)record["Exceptions"][0]["Message"]=="MYSQL_"+code,"MYSQL_NUMBER_"+code);
        }
        Exception chain=new Exception("PRIVATE_SENTINEL");for(int i=0;i<20;i++)chain=new Exception("PRIVATE_SENTINEL",chain);
        json=P.GabineteQueryDiagnostics.Serialize("Query","safe","BUILD",0,chain);record=JObject.Parse(json);Check(record["Exceptions"].Count()==8&&(bool)record["Truncated"],"CHAIN_BOUND");Check(Encoding.UTF8.GetByteCount(json)<=P.GabineteQueryDiagnostics.MaximumEventBytes,"EVENT_BYTE_BOUND");
        P.ImportExecutionDiagnostics.Mark(cause,"SNAPSHOT");Check((string)JObject.Parse(P.GabineteQueryDiagnostics.Serialize("Query","safe","PROJECT",0,cause))["Stage"]=="READ","SII_MARK_ISOLATED");
        Check((string)JObject.Parse(P.ImportExecutionDiagnostics.Serialize("GetImportIntent","safe",new string('a',32),1,"CONTEXT",0,cause))["Stage"]=="SNAPSHOT","GAB_MARK_DOES_NOT_CHANGE_SII");
    }
    static void Files(){
        string root=Path.Combine(Path.GetTempPath(),"doc135-gab-diag-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(root);SafeRoot(root);
        try {
            string concurrent=Path.Combine(root,"concurrent");Directory.CreateDirectory(concurrent);var sink=new P.GabineteQueryDiagnosticFileSink(concurrent);
            Check(Warm(sink,"{\"warm\":true}"),"CREATE_PRIVATE_FILE");int accepted=0;
            Parallel.For(0,60,i=>{if(new P.GabineteQueryDiagnosticFileSink(concurrent).TryWrite("{\"ordinal\":"+i+"}"))Interlocked.Increment(ref accepted);});
            var lines=Logs(concurrent).SelectMany(File.ReadAllLines).ToArray();foreach(string line in lines)JObject.Parse(line);
            Check(accepted>0&&lines.Length==accepted+1,"CONCURRENT_LINES_COMPLETE");
            var children=Enumerable.Range(0,2).Select(i=>Process.Start(new ProcessStartInfo{FileName=Assembly.GetExecutingAssembly().Location,Arguments="gab-diag-child \""+root+"\"",UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden})).ToArray();
            foreach(var child in children){Check(child.WaitForExit(20000)&&child.ExitCode==0,"MULTIPROCESS_WRITER");child.Dispose();}
            lines=Logs(root).SelectMany(File.ReadAllLines).ToArray();foreach(string line in lines)JObject.Parse(line);Check(lines.Length>0,"MULTIPROCESS_LINES_READABLE");
            Check(!sink.TryWrite("{}\n{}")&&!sink.TryWrite(new string('x',17000)),"MULTILINE_AND_SIZE_REJECTED");
            string old=Logs(concurrent)[0];File.SetLastWriteTimeUtc(old,DateTime.UtcNow.AddDays(-15));string unrelated=Path.Combine(Dir(concurrent),"operator.txt"),siiName=Path.Combine(Dir(concurrent),"sii-errors-keep.jsonl");File.WriteAllText(unrelated,"KEEP");File.WriteAllText(siiName,"KEEP");
            Check(Warm(sink,"{}")&&!File.Exists(old)&&File.ReadAllText(unrelated)=="KEEP"&&File.ReadAllText(siiName)=="KEEP","RETENTION_ONLY_OWN_FILES");
            string siiDir=Path.Combine(concurrent,"App_Data","SiiImportDiagnostics");Directory.CreateDirectory(siiDir);File.WriteAllText(Path.Combine(siiDir,"keep.jsonl"),"KEEP");Check(Warm(sink,"{}")&&File.ReadAllText(Path.Combine(siiDir,"keep.jsonl"))=="KEEP","SII_DIRECTORY_UNTOUCHED");
            string rotate=Path.Combine(root,"rotate");Directory.CreateDirectory(Dir(rotate));string full=Path.Combine(Dir(rotate),Name(Process.GetCurrentProcess().Id));File.WriteAllText(full,"{\"padding\":\""+new string('x',(int)P.GabineteQueryDiagnosticFileSink.MaximumFileBytes-20)+"\"}\n");long length=new FileInfo(full).Length;
            Check(Warm(new P.GabineteQueryDiagnosticFileSink(rotate),"{\"padding\":\""+new string('x',100)+"\"}")&&Logs(rotate).Length==2&&new FileInfo(full).Length==length,"SEGMENT_ROTATES_BEFORE_LIMIT");Check(Logs(rotate).All(f=>new FileInfo(f).Length<=P.GabineteQueryDiagnosticFileSink.MaximumFileBytes),"SEGMENT_SIZE_BOUND");
            string quota=Path.Combine(root,"quota");Directory.CreateDirectory(Dir(quota));for(int i=0;i<32;i++){using(var f=File.Create(Path.Combine(Dir(quota),Name(99999))))f.SetLength(524288);}
            Check(Warm(new P.GabineteQueryDiagnosticFileSink(quota),"{}"),"QUOTA_MAKES_ROOM");Check(Logs(quota).Length<=P.GabineteQueryDiagnosticFileSink.MaximumFiles&&Logs(quota).Sum(f=>new FileInfo(f).Length)<=P.GabineteQueryDiagnosticFileSink.MaximumTotalBytes,"TOTAL_FILE_AND_BYTE_BOUND");
            string partial=Path.Combine(root,"partial");Directory.CreateDirectory(Dir(partial));string unfinished=Path.Combine(Dir(partial),Name(Process.GetCurrentProcess().Id));File.WriteAllText(unfinished,"{\"partial\":");var partialSink=new P.GabineteQueryDiagnosticFileSink(partial);
            string json=P.GabineteQueryDiagnostics.Serialize("Query","diag-safe","READ",1,Cause());Check(Warm(partialSink,json)&&Logs(partial).Length==2&&File.ReadAllText(unfinished)=="{\"partial\":","INCOMPLETE_LINE_NOT_APPENDED");string written=Logs(partial).Single(f=>f!=unfinished);JObject.Parse(File.ReadAllText(written));Check(!File.ReadAllText(written).Contains("PRIVATE_SENTINEL"),"DISK_HAS_NO_SECRET");
            File.SetLastWriteTimeUtc(written,DateTime.UtcNow.AddDays(-15));File.SetAttributes(written,FileAttributes.ReadOnly);try{Check(!partialSink.TryWrite("{}")&&File.Exists(written),"FAILED_PURGE_INNOCUOUS");}finally{File.SetAttributes(written,FileAttributes.Normal);}
            string denied=Path.Combine(root,"denied");Directory.CreateDirectory(Dir(denied));var original=Directory.GetAccessControl(Dir(denied));var acl=Directory.GetAccessControl(Dir(denied));acl.AddAccessRule(new FileSystemAccessRule(WindowsIdentity.GetCurrent().User,FileSystemRights.Write,InheritanceFlags.ContainerInherit|InheritanceFlags.ObjectInherit,PropagationFlags.None,AccessControlType.Deny));Directory.SetAccessControl(Dir(denied),acl);
            try{Check(!new P.GabineteQueryDiagnosticFileSink(denied).TryWrite("{}")&&Logs(denied).Length==0,"ACL_DENIED_INNOCUOUS");}finally{Directory.SetAccessControl(Dir(denied),original);}
            string linkHost=Path.Combine(root,"linkhost"),linkTarget=Path.Combine(root,"linktarget");Directory.CreateDirectory(linkHost);Directory.CreateDirectory(linkTarget);string junction=Path.Combine(linkHost,"App_Data");
            using(var p=Process.Start(new ProcessStartInfo{FileName=Environment.GetEnvironmentVariable("ComSpec"),Arguments="/c mklink /J \""+junction+"\" \""+linkTarget+"\"",UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,RedirectStandardOutput=true,RedirectStandardError=true})){p.StandardOutput.ReadToEnd();p.StandardError.ReadToEnd();Check(p.WaitForExit(10000)&&p.ExitCode==0,"REPARSE_FIXTURE");}
            try{Check(!new P.GabineteQueryDiagnosticFileSink(linkHost).TryWrite("{}")&&Directory.GetFileSystemEntries(linkTarget).Length==0,"REPARSE_REJECTED");}finally{Directory.Delete(junction);}
            string blocked=Path.Combine(root,"blocked");Directory.CreateDirectory(blocked);File.WriteAllText(Path.Combine(blocked,"App_Data"),"KEEP");Check(!new P.GabineteQueryDiagnosticFileSink(blocked).TryWrite("{}")&&File.ReadAllText(Path.Combine(blocked,"App_Data"))=="KEEP","INVALID_DIRECTORY_INNOCUOUS");
            foreach(string invalid in new[]{@"C:relative",@"\\server\share"}){try{new P.GabineteQueryDiagnosticFileSink(invalid);throw new Exception("Root accepted");}catch(ArgumentException){Check(true,"ROOT_REJECTED");}}
            string key;using(var sha=System.Security.Cryptography.SHA256.Create())key=BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes((Path.GetFullPath(concurrent).TrimEnd(Path.DirectorySeparatorChar)+Path.DirectorySeparatorChar).ToUpperInvariant()))).Replace("-","");
            using(var gate=new Mutex(false,"Local\\Doc135GabDiag-"+key)){gate.WaitOne();try{var watch=Stopwatch.StartNew();bool ok=Task.Run(()=>sink.TryWrite("{}")).Result;Check(!ok&&watch.ElapsedMilliseconds<2000,"CONTENDED_MUTEX_BOUNDED");}finally{gate.ReleaseMutex();}}
        } finally {SafeRoot(root);Directory.Delete(root,true);}
    }
    public static int Run(){Privacy();Files();checks+=GabineteQueryDiagnosticPipelineTests.Run();Console.WriteLine("DOC135_GAB_DIAGNOSTIC_PASS assertions="+checks);return checks;}
}
