using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using MySql.Data.MySqlClient;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using P=GestionDocumental_Docuarchi.net;

internal static class DumpQueryPlans {
    static P.GabineteQueryColumn Column(string name,string type,bool searchable,string physical,bool projected=true) {
        var constructor=typeof(P.GabineteQueryColumn).GetConstructors().FirstOrDefault(c=>c.GetParameters().Length==9);
        if(constructor!=null) return (P.GabineteQueryColumn)constructor.Invoke(new object[]{name,type,searchable,true,true,projected,0L,false,physical});
        return new P.GabineteQueryColumn(name,type,searchable,true,true,projected,0,false);
    }
    static object Plan(string id,string term,string mode,P.GabineteQueryContext context,bool suggestions=false,string field="MATRICULA") {
        var request=new P.GabineteQueryRequestDto{IdGabinete=1,Termino=term,ModoTexto=mode,CampoTexto=field};
        var builder=new P.GabineteQuerySqlBuilder();
        var p=suggestions?builder.BuildSuggestions(request,context):builder.Build(request,context);
        return new {id,sql=p.CommandText,parameters=p.Parameters.Select(v=>new {name=v.ParameterName,value=v.Value,type=v.MySqlDbType.ToString()}).ToArray(),timeoutSeconds=p.TimeoutSeconds};
    }
    public static int Main(string[] args) {
      try {
        if(args.Length!=3 || (args[1]!="baseline"&&args[1]!="candidate"))throw new Exception();
        var config=JObject.Parse(File.ReadAllText(args[0]));
        if((string)config["host"]!="127.0.0.1"||(int)config["port"]!=33135||(string)config["database"]!="doc135_lab")throw new Exception();
        var options=new MySqlConnectionStringBuilder{Server="127.0.0.1",Port=33135,Database="doc135_lab",UserID=(string)config["user"],Password=(string)config["password"],SslMode=MySqlSslMode.None,CharacterSet="utf8",ConnectionTimeout=10};
        var repository=new P.GabineteQueryRepository(()=>{var c=new MySqlConnection(options.ConnectionString);c.Open();return c;});
        var physical=repository.ReadPhysicalColumns("mercantil");
        var fields=new[]{"ID","DBT","MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA","DATE1"};
        var columns=fields.Select(f=>{
          var c=physical[f];var property=typeof(P.GabineteQueryColumn).GetProperty("PhysicalColumnType");
          return Column(f,c.DataType,new[]{"MATRICULA","RAZONSOCIAL","NITCEDULA","RECIBOCAJA"}.Contains(f),property==null?null:(string)property.GetValue(c));
        }).ToArray();
        var context=new P.GabineteQueryContext(1,1,"mercantil",columns,new List<P.class_campos_table_bostra_table>());
        var plans=new List<object>();
        foreach(var term in new[]{"9913","9999","5103","1","-12","0","00"}) plans.Add(Plan("prefix-"+term,term,"Prefijo",context));
        plans.Add(Plan("exact-hot","510324","Exacto",context));
        plans.Add(Plan("exact-rare","991337","Exacto",context));
        plans.Add(Plan("contains-number","9913","Contiene",context));
        plans.Add(Plan("contains-text-none","INEXISTENTE_DOC135","Contiene",context,false,"RAZONSOCIAL"));
        plans.Add(Plan("suggest-text","COMPAÑÍA","Contiene",context,true,"RAZONSOCIAL"));
        var oracles=new List<object>();
        var definitions=new[]{
          Tuple.Create("tinyint","tinyint(4)",-128L,127L),Tuple.Create("tinyint","tinyint(3) unsigned",0L,255L),
          Tuple.Create("smallint","smallint(6)",-32768L,32767L),Tuple.Create("smallint","smallint(5) unsigned",0L,65535L),
          Tuple.Create("mediumint","mediumint(9)",-8388608L,8388607L),Tuple.Create("mediumint","mediumint(8) unsigned",0L,16777215L),
          Tuple.Create("int","int(11)",-2147483648L,2147483647L),Tuple.Create("int","int(10) unsigned",0L,4294967295L)
        };
        foreach(var d in definitions) {
          var values=new[]{d.Item3,d.Item4,0L,1L,-1L,2L,-2L,12L,-12L,123L,1234L,9913L,99130L,99139L,991337L,991399L,991400L,9999L,99999L,100000L,2147483647L,2147483648L,4294967295L}.Where(v=>v>=d.Item3&&v<=d.Item4).Distinct().OrderBy(v=>v).ToArray();
          var fixture=new P.GabineteQueryContext(1,1,"prefix_fixture",new[]{Column("ID","int",false,"int(11)"),Column("DBT","int",false,"int(11)"),Column("MATRICULA",d.Item1,true,d.Item2)},new List<P.class_campos_table_bostra_table>());
          var source="("+string.Join(" UNION ALL ",values.Select((v,i)=>"SELECT "+(i+1).ToString(CultureInfo.InvariantCulture)+" AS ID,0 AS DBT,"+v.ToString(CultureInfo.InvariantCulture)+" AS MATRICULA"))+" UNION ALL SELECT 1000,0,NULL UNION ALL SELECT 1001,2,12 UNION ALL SELECT 1002,-2,12)";
          foreach(var term in new[]{"1","2","4","12","9913","0","00","-","-0","-1","-2","-2147483648","2147483648","4294967295","999999999999999999999"}) {
            var request=new P.GabineteQueryRequestDto{IdGabinete=1,Termino=term,ModoTexto="Prefijo",CampoTexto="MATRICULA",TamanoPagina=100};
            var p=new P.GabineteQuerySqlBuilder().Build(request,fixture);
            var expected=values.Select((v,i)=>new{v,id=i+1}).Where(v=>v.v.ToString(CultureInfo.InvariantCulture).StartsWith(term,StringComparison.Ordinal)).Select(v=>v.id).ToList();
            if("12".StartsWith(term,StringComparison.Ordinal))expected.Add(1002);
            oracles.Add(new{id=d.Item2+":"+term,sql=p.CommandText.Replace("`prefix_fixture`",source),parameters=p.Parameters.Select(v=>new{name=v.ParameterName,value=v.Value}).ToArray(),expected=expected.OrderBy(i=>i).ToArray()});
          }
        }
        var assembly=typeof(P.GabineteQuerySqlBuilder).Assembly.Location;
        string sha;using(var hash=SHA256.Create())sha=BitConverter.ToString(hash.ComputeHash(File.ReadAllBytes(assembly))).Replace("-","").ToLowerInvariant();
        File.WriteAllText(args[2],JsonConvert.SerializeObject(new{schemaVersion=1,role=args[1],assemblySha256=sha,scope="SQL builder and actual repository metadata; synthetic fixture projection/searchable fields; not application authorization or IIS",plans,oracles},Formatting.Indented));
        Console.WriteLine("QUERY_PLANS_CAPTURED "+args[1]+" plans="+plans.Count+" oracleCases="+oracles.Count);
        return 0;
      }catch{Console.Error.WriteLine("QUERY_PLAN_CAPTURE_FAILED");return 1;}
    }
}
