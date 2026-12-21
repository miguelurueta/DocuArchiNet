using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using MySql.Data.MySqlClient;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using P=GestionDocumental_Docuarchi.net;

internal static class ContainsMeasurement {
    sealed class Auth:P.GabineteQueryAuthorizationAdapter {
        public P.GabineteQueryContext Context;
        public override P.GabineteQueryContext Resolve(int id,string action){if(id!=1)throw new P.GabineteQueryException("GAB_QUERY_FORBIDDEN");return Context;}
    }
    sealed class Repo:P.GabineteQueryRepository {
        public List<object> Reads=new List<object>();public bool Extended,CaptureExplain;
        private readonly Func<MySqlConnection> factory;
        public Repo(Func<MySqlConnection> factory):base(factory){this.factory=factory;}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maxRows){
          if(Extended)plan.TimeoutSeconds=60;var watch=Stopwatch.StartNew();int? count=null;string error=null;
          try{var rows=base.Read(plan,maxRows);count=rows.Count;return rows;}
          catch(MySqlException ex){error="MYSQL_"+ex.Number;throw;}
          finally{
            var elapsed=watch.Elapsed.TotalMilliseconds;var explain=new List<Dictionary<string,object>>();
            if(CaptureExplain)using(var connection=factory())using(var cmd=P.GabineteQueryRepository.CreateCommand(plan,connection)){
              cmd.CommandText="EXPLAIN "+cmd.CommandText;
              using(var reader=cmd.ExecuteReader())while(reader.Read()){var row=new Dictionary<string,object>();for(int n=0;n<reader.FieldCount;n++)row[reader.GetName(n)]=reader.IsDBNull(n)?null:reader.GetValue(n);explain.Add(row);}
            }
            Reads.Add(new{sql=plan.CommandText,timeout=plan.TimeoutSeconds,maxRows,rows=count,elapsedMs=elapsed,error,explain});
          }
        }
    }
    sealed class Case {public string Id,Field,Term,Table="mercantil";public bool Suggest,Reference,Advanced,Pages;}
    static string BytesDigest(byte[] value){using(var hash=SHA256.Create())return BitConverter.ToString(hash.ComputeHash(value)).Replace("-","").ToLowerInvariant();}
    static string Digest(object value){return BytesDigest(System.Text.Encoding.UTF8.GetBytes(JsonConvert.SerializeObject(value)));}
    static bool Flag(P.GabineteQueryColumn c,string name){var p=typeof(P.GabineteQueryColumn).GetProperty(name);return p!=null&&(bool)p.GetValue(c);}
    static P.GabineteQueryContext Context(Repo repo,string table){
      var physical=repo.ReadPhysicalColumns(table);var list=new List<P.GabineteQueryColumn>();
      foreach(var field in new[]{"ID","DBT","MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA","DATE1"}){
        if(!physical.ContainsKey(field))continue;var c=physical[field];bool searchable=new[]{"MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA"}.Contains(field);
        var ctor=typeof(P.GabineteQueryColumn).GetConstructors().FirstOrDefault(x=>x.GetParameters().Length==11);
        var type=typeof(P.GabineteQueryColumn).GetProperty("PhysicalColumnType");var raw=type==null?null:(string)type.GetValue(c);
        list.Add(ctor!=null?(P.GabineteQueryColumn)ctor.Invoke(new object[]{field,c.DataType,searchable,c.Nullable,true,true,c.MaximumLength,false,raw,Flag(c,"HasFullLeadingIndex"),Flag(c,"TextOrderMatchesConnection")}):new P.GabineteQueryColumn(field,c.DataType,searchable,c.Nullable,true,true,c.MaximumLength,false,raw));
      }
      return new P.GabineteQueryContext(7,1,table,list,new List<P.class_campos_table_bostra_table>());
    }
    public static int Main(string[] args){
      try{
        if((args.Length!=3&&args.Length!=4)||(args[1]!="baseline"&&args[1]!="candidate")||(args.Length==4&&!new[]{"references-only","oracles","plans-only","numeric-only"}.Contains(args[3])))throw new Exception();
        var cfg=JObject.Parse(File.ReadAllText(args[0]));if((string)cfg["host"]!="127.0.0.1"||(int)cfg["port"]!=33135||(string)cfg["database"]!="doc135_lab")throw new Exception();
        var options=new MySqlConnectionStringBuilder{Server="127.0.0.1",Port=33135,Database="doc135_lab",UserID=(string)cfg["user"],Password=(string)cfg["password"],SslMode=MySqlSslMode.None,CharacterSet="utf8",ConnectionTimeout=10};
        Func<MySqlConnection> factory=()=>{var c=new MySqlConnection(options.ConnectionString);c.Open();return c;};
        var cases=new List<Case>{
          new Case{Id="contains-number-rare",Field="MATRICULA",Term="9913"},
          new Case{Id="contains-number-common",Field="MATRICULA",Term="5103"},
          new Case{Id="contains-text-common",Field="RAZONSOCIAL",Term="COMPAÑÍA"},
          new Case{Id="contains-text-rare",Field="RAZONSOCIAL",Term="1699993"},
          new Case{Id="contains-text-none",Field="RAZONSOCIAL",Term="INEXISTENTE_DOC135"},
          new Case{Id="contains-all",Field=null,Term="9913"},
          new Case{Id="suggest-number",Field="MATRICULA",Term="9913",Suggest=true},
          new Case{Id="suggest-text",Field="RAZONSOCIAL",Term="COMPAÑÍA",Suggest=true},
          new Case{Id="suggest-text-none",Field="RAZONSOCIAL",Term="INEXISTENTE_DOC135",Suggest=true},
          new Case{Id="suggest-nit-common",Field="NITCEDULA",Term="0000",Suggest=true},
          new Case{Id="suggest-all",Field=null,Term="9913",Suggest=true}
        };
        foreach(var table in new[]{"doc135_contains_ci","doc135_contains_bin"})foreach(var term in new[]{"needle","O'HARA","A %_!","NONE_DOC135"}){
          cases.Add(new Case{Id=table+"-query-"+term,Table=table,Field="RAZONSOCIAL",Term=term});
          cases.Add(new Case{Id=table+"-suggest-"+term,Table=table,Field="RAZONSOCIAL",Term=term,Suggest=true});
        }
        if(args[1]=="baseline")cases.AddRange(new[]{
          new Case{Id="suggest-number-reference",Field="MATRICULA",Term="9913",Suggest=true,Reference=true},
          new Case{Id="suggest-text-reference",Field="RAZONSOCIAL",Term="COMPAÑÍA",Suggest=true,Reference=true},
          new Case{Id="contains-number-rare-reference",Field="MATRICULA",Term="9913",Reference=true},
          new Case{Id="contains-text-rare-reference",Field="RAZONSOCIAL",Term="1699993",Reference=true},
          new Case{Id="contains-text-none-reference",Field="RAZONSOCIAL",Term="INEXISTENTE_DOC135",Reference=true}
        });
        if(args.Length==4&&args[3]=="references-only")cases=cases.Where(x=>x.Reference&&!x.Suggest).ToList();
        bool plansOnly=args.Length==4&&args[3]=="plans-only";
        if(plansOnly)cases=cases.Where(x=>new[]{"contains-number-rare","contains-text-rare","suggest-number","suggest-text"}.Contains(x.Id)).ToList();
        if(args.Length==4&&args[3]=="numeric-only")cases=cases.Where(x=>x.Id=="suggest-number").ToList();
        if(args.Length==4&&args[3]=="oracles"){
          cases.Clear();
          foreach(var table in new[]{"doc135_contains_ci","doc135_contains_bin"}){
            foreach(var field in new[]{"RAZONSOCIAL","MATRICULA",null})foreach(var term in new[]{"needle","NËED","NEEDLE","1234","0000","2147","%_!!","O'HARA","A %_!","NONE_DOC135"})foreach(var suggest in new[]{false,true})
              cases.Add(new Case{Id=table+"-"+(field??"ALL")+"-"+term+"-"+suggest,Table=table,Field=field,Term=term,Suggest=suggest});
            foreach(var term in new[]{"needle","NËED","NEEDLE","O'HARA","A %_!","NONE_DOC135"})
              cases.Add(new Case{Id=table+"-advanced-"+term,Table=table,Field="RAZONSOCIAL",Term=term,Advanced=true});
            cases.Add(new Case{Id=table+"-all-pages",Table=table,Field=null,Term="needle",Pages=true});
          }
        }
        var result=new List<object>();
        foreach(var item in cases){
          var repo=new Repo(factory){Extended=item.Reference,CaptureExplain=plansOnly};var context=Context(repo,item.Table);var auth=new Auth{Context=context};var service=new P.GabineteQueryService(auth,repo);
          for(int round=0;round<(args[1]=="candidate"&&item.Table=="mercantil"&&!plansOnly?3:1);round++){
            repo.Reads.Clear();var request=new P.GabineteQueryRequestDto{IdGabinete=1,Termino=item.Term,CampoTexto=item.Field};
            if(item.Advanced){request.TipoConsulta="Avanzada";request.Filtros.Add(new P.GabineteQueryFilterDto{Campo=item.Field,Desde=item.Term,Operador="Contiene"});}
            var watch=Stopwatch.StartNew();string state,code;object values;int count;
            if(item.Reference&&!item.Suggest){
              var plan=new P.GabineteQuerySqlBuilder().Build(request,context);
              // Independent equivalent ordering for known 32-bit IDs forces a sequential
              // reference scan instead of waiting minutes for the baseline PRIMARY walk.
              plan.CommandText=plan.CommandText.Replace("ORDER BY da.`ID` ASC","ORDER BY (da.`ID`+0) ASC");
              try{var rows=repo.Read(plan,51).Take(50).ToList();values=rows;count=rows.Count;code=null;state=count==0?"Empty":"Ready";}catch{values=new object[0];count=0;code="REFERENCE_FAILED";state="Error";}
            }
            else if(item.Suggest){var r=service.Suggestions(request);state=r.Estado;code=r.Error==null?null:r.Error.Codigo;values=r.Sugerencias;count=r.Sugerencias.Count;}
            else{
              var collected=new List<Dictionary<string,object>>();if(item.Pages)request.TamanoPagina=50;
              P.GabineteQueryResponseDto r;int pages=0;
              do{r=service.Query(request);collected.AddRange(r.Filas);request.Cursor=r.CursorSiguiente;if(++pages>20)throw new Exception("Oracle cursor did not end");}while(item.Pages&&r.TieneMas&&r.Error==null);
              state=r.Error!=null?"Error":collected.Count==0?"Empty":"Ready";code=r.Error==null?null:r.Error.Codigo;values=collected;count=collected.Count;
            }
            var line=new{role=args[1],id=item.Id,round,elapsedMs=watch.Elapsed.TotalMilliseconds,state,error=code,count,digest=code==null?Digest(values):null,reads=repo.Reads.ToArray()};
            result.Add(line);Console.WriteLine(JsonConvert.SerializeObject(new{line.role,line.id,line.round,line.elapsedMs,line.state,line.error,line.count,line.digest,sqlCalls=repo.Reads.Count}));
            File.WriteAllText(args[2],JsonConvert.SerializeObject(new{schemaVersion=1,scope="Real productive Service/Builder/Repository with pre-resolved fixture authorization, synthetic Docker; no HTTP/session/IIS timing; -reference cases use 60s and equivalent ID+0 ordering for parity only",assemblySha256=BytesDigest(File.ReadAllBytes(typeof(P.GabineteQueryService).Assembly.Location)),results=result},Formatting.Indented));
            if(code!=null)break;
          }
        }
        return 0;
      }catch(Exception ex){Console.Error.WriteLine("CONTAINS_MEASURE_FAILED "+ex.GetType().Name);return 1;}
    }
}
