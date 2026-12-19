using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Threading;
using System.Web;
using System.Web.SessionState;
using System.Xml.Linq;
using ExcelDataReader;
using MySql.Data.MySqlClient;
using P = GestionDocumental_Docuarchi.net;

internal static class DocuarchiConsultaGabineteBehaviorTests
{
    private static int assertions;
    private static void Check(bool condition, string name) { assertions++; if (!condition) throw new Exception(name); }
    private static void Invalid(Action action, string code = "GAB_QUERY_INVALID") {
        try { action(); throw new Exception("Expected rejection: " + code); }
        catch (P.GabineteQueryException ex) { Check(ex.Code == code, "rejection " + code); }
    }
    private static P.GabineteQueryContext Context(int user = 7, int cabinet = 1) {
        var columns = new[] {
            new P.GabineteQueryColumn("ID","int",false,false,true,true),
            new P.GabineteQueryColumn("DBT","int",false,false,false,true),
            new P.GabineteQueryColumn("RAZONSOCIAL","varchar",true,true,true,true,0,true),
            new P.GabineteQueryColumn("MATRICULA","int",true,false,true,true),
            new P.GabineteQueryColumn("FECHA","datetime",true,true,true,true),
            new P.GabineteQueryColumn("DATE1","date",false,true,true,false)
        };
        var metadata=columns.Where(c=>c.Projected).Select(c=>new P.class_campos_table_bostra_table {field=c.Name,title=c.Name,visible=c.Searchable,viisble_sql=1}).ToList();
        return new P.GabineteQueryContext(user,cabinet,"fixture_gabinete",columns,metadata);
    }
    private static P.GabineteQueryRequestDto General(string term="PUNTO") { return new P.GabineteQueryRequestDto { IdGabinete=1, Termino=term }; }
    private static P.GabineteQueryRequestDto Advanced(string field, string lower, string upper) {
        var r = new P.GabineteQueryRequestDto {IdGabinete=1,TipoConsulta="Avanzada"};
        r.Filtros.Add(new P.GabineteQueryFilterDto {Campo=field,Operador="Rango",Desde=lower,Hasta=upper});
        return r;
    }
    private static void Queries() {
        var builder = new P.GabineteQuerySqlBuilder(); var context = Context();
        foreach (var term in new[]{"O'BRIEN","%' OR 1=1 --","100%_!","CONSTITUCIÓN"}) {
            var p=builder.Build(General(term),context,null,0);
            Check(!p.CommandText.Contains(term),"term never interpolated");
            Check(p.CommandText.Contains("WHERE da.`DBT` <= 1 AND ("),"DBT scopes entire predicate group");
            Check(p.CommandText.Contains(" OR ") && p.CommandText.Contains("ESCAPE '!'"),"explicit OR/literal pattern");
            Check(p.Parameters.Any(x=>Convert.ToString(x.Value).Contains(term.Replace("!","!!").Replace("%","!%").Replace("_","!_"))),"value bound as data");
            Check(Convert.ToInt32(p.Parameters.Last().Value)==51,"server applies N plus one");
            using(var command=P.GabineteQueryRepository.CreateCommand(p,null)) Check(command.Parameters.Count==p.Parameters.Count && command.CommandTimeout==10,"actual MySqlCommand receives parameters and timeout");
        }
        foreach(var term in new[]{"", "   ",new string('x',257)}) Invalid(()=>builder.Build(General(term),context,null,0));
        var injected=General(); injected.Orden.Campo="ID; DROP TABLE x"; Invalid(()=>builder.Build(injected,context,null,0));
        injected=General(); injected.Orden.Direccion="ASC LIMIT 999"; Invalid(()=>builder.Build(injected,context,null,0));
        injected=General(); injected.TamanoPagina=5000; Invalid(()=>builder.Build(injected,context,null,0));
        injected=General(); injected.IdGabinete=2; Invalid(()=>builder.Build(injected,context,null,0));
        Invalid(()=>P.GabineteQueryContext.QuoteIdentifier("a.b"));
        Invalid(()=>P.GabineteQueryContext.QuoteIdentifier("x` OR 1=1"));
        var exact=General("123"); exact.ModoTexto="Exacto";exact.CampoTexto="MATRICULA";
        var plan=builder.Build(exact,context,null,0);
        Check(plan.Parameters.First().MySqlDbType==MySqlDbType.Int64 && (long)plan.Parameters.First().Value==123,"numeric exact typed");
        exact.Termino="invalid";Invalid(()=>builder.Build(exact,context,null,0));
        exact=General("000123");exact.ModoTexto="Exacto";exact.CampoTexto="RAZONSOCIAL";
        plan=builder.Build(exact,context,null,0);
        Check(plan.Parameters.First().MySqlDbType==MySqlDbType.VarChar && plan.Parameters.First().Value.Equals("000123"),"text metadata preserves leading zeros in exact search");
        Invalid(()=>builder.Build(Advanced("MATRICULA","1.5",null),context,null,0));
        Invalid(()=>builder.Build(Advanced("MATRICULA","9223372036854775808",null),context,null,0));
        var prefix=General("AB%_");prefix.ModoTexto="Prefijo";prefix.CampoTexto="RAZONSOCIAL";
        Check(builder.Build(prefix,context,null,0).Parameters.First().Value.Equals("AB!%!_%"),"prefix literal wildcards");
        plan=builder.Build(Advanced("MATRICULA","10",null),context,null,0);
        Check(plan.CommandText.Contains(" >= ") && !plan.CommandText.Contains(" <= @"),"lower only");
        plan=builder.Build(Advanced("MATRICULA",null,"20"),context,null,0);
        Check(plan.CommandText.Contains(" <= ") && plan.Parameters.First().Value.Equals(20L),"upper only not ignored");
        Invalid(()=>builder.Build(Advanced("MATRICULA","21","20"),context,null,0));
        Invalid(()=>builder.Build(Advanced("MATRICULA","1 OR 1=1","20"),context,null,0));
        Invalid(()=>builder.Build(Advanced("FECHA","2026-02-30",null),context,null,0));
        plan=builder.Build(Advanced("FECHA","2026-07-01","2026-07-23"),context,null,0);
        Check(plan.CommandText.Contains(" < ") && plan.Parameters[1].Value.Equals(new DateTime(2026,7,24)),"datetime upper day includes complete last day");
        plan=builder.Build(Advanced("FECHA","2026-07-23T12:30:00","2026-07-23"),context,null,0);
        Check(plan.Parameters[0].Value.Equals(new DateTime(2026,7,23,12,30,0)) && plan.Parameters[1].Value.Equals(new DateTime(2026,7,24)),"datetime lower time can belong to inclusive upper day");
        Invalid(()=>builder.Build(Advanced("FECHA","2026-07-24T00:00:00","2026-07-23"),context,null,0));
        Invalid(()=>builder.Build(Advanced("FECHA","2026-07-24T00:00:01","2026-07-23"),context,null,0));
        Invalid(()=>builder.Build(Advanced("FECHA","2026-07-23T13:00:00","2026-07-23T12:00:00"),context,null,0));
        plan=builder.Build(Advanced("DATE1",null,"2026-07-23"),context,null,0);
        Check(plan.CommandText.Contains(" <= ") && !plan.CommandText.Contains("SELECT da.`DATE1`"),"filterable field does not become projected");
        Invalid(()=>builder.Build(Advanced("DBT","0","9"),context,null,0));
        var repeated=Advanced("MATRICULA","1","2");repeated.Filtros.Add(new P.GabineteQueryFilterDto {Campo="matricula",Desde="2"});
        Invalid(()=>builder.Build(repeated,context,null,0));
        Check(builder.Build(General(),context,null,5000).Parameters.Last().Value.Equals(5000),"legacy batch isolated from public page size");
        Invalid(()=>builder.Build(General(),context,null,5001));
        plan=builder.BuildSuggestions(General(),context);
        Check(plan.CommandText.Contains("UNION ALL") && plan.CommandText.EndsWith("LIMIT 15") && plan.Parameters.Count==3,"suggestions bounded by SQL across configured fields");
        Check(plan.CommandText.Contains("AND DATE_FORMAT(`FECHA`,'%Y-%m-%d') LIKE "),"date suggestions match returned date text rather than discarded time");
        Invalid(()=>builder.BuildSuggestions(General("abc"),context));
        foreach(var hidden in new[]{"DATE1","DBT"}) {
            var suggestions=General();suggestions.CampoTexto=hidden;
            Invalid(()=>builder.BuildSuggestions(suggestions,context));
        }
        foreach(var visible in new[]{"RAZONSOCIAL","MATRICULA","FECHA"}) {
            var suggestions=General();suggestions.CampoTexto=visible;
            Check(builder.BuildSuggestions(suggestions,context).Parameters.Count==1,"field suggestions stay in searchable allowlist "+visible);
        }
        foreach(var dayField in new[]{"DATE1","FECHA"}) {
            var single=Advanced(dayField,"2026-07-23","2026-07-23");
            var sameDay=builder.Build(single,context,null,0);
            Check(sameDay.Parameters[0].Value.Equals(new DateTime(2026,7,23)),"same day lower is typed "+dayField);
            Check(sameDay.Parameters[1].Value.Equals(new DateTime(2026,7,dayField=="FECHA"?24:23)),"same day upper preserves date semantics "+dayField);
        }
        var literal=Advanced("RAZONSOCIAL","000123",null);literal.Filtros[0].Operador="Igual";
        Check(builder.Build(literal,context,null,0).Parameters.First().Value.Equals("000123"),"advanced equality preserves zero-padded text");
        var contains=Advanced("RAZONSOCIAL","NIÑO O'BRIEN%_!",null);contains.Filtros[0].Operador="Contiene";
        var containsPlan=builder.Build(contains,context,null,0);
        Check(containsPlan.CommandText.Contains("da.`RAZONSOCIAL` LIKE @") && !containsPlan.CommandText.Contains("BRIEN"),"advanced contains uses parameterized SQL");
        Check(containsPlan.Parameters[0].MySqlDbType==MySqlDbType.VarChar && containsPlan.Parameters[0].Value.Equals("%NIÑO O'BRIEN!%!_!!%"),"advanced contains preserves Unicode apostrophe and literal wildcards");
        Check(containsPlan.CommandText.Contains("da.`DBT` <= 1 AND ("),"advanced contains preserves global DBT");
        contains.Filtros.Add(new P.GabineteQueryFilterDto {Campo="MATRICULA",Operador="Rango",Desde="10",Hasta="20"});
        var mixedContains=builder.Build(contains,context,null,0);
        Check(mixedContains.Parameters.Count==4 && mixedContains.Parameters.Count(parameter=>parameter.MySqlDbType==MySqlDbType.Int64)==2,"advanced contains combines two typed range parameters plus text and page limit");
        foreach(var field in new[]{"MATRICULA","FECHA","DATE1"}) {var invalidContains=Advanced(field,"2026",null);invalidContains.Filtros[0].Operador="Contiene";Invalid(()=>builder.Build(invalidContains,context,null,0));}
        var upperContains=Advanced("RAZONSOCIAL","A","Z");upperContains.Filtros[0].Operador="Contiene";Invalid(()=>builder.Build(upperContains,context,null,0));
        var unknownOperator=Advanced("RAZONSOCIAL","A",null);unknownOperator.Filtros[0].Operador="DROP";Invalid(()=>builder.Build(unknownOperator,context,null,0));
        var oldSignature=typeof(P.ClassDaGabinete).GetMethod("SolicitasqlConsultaGabinete");
        Check(oldSignature.GetParameters()[1].ParameterType==typeof(int),"obsolete SQL builder preserves its original public signature");
    }
    private static void IntegerPrefixPlans() {
        // Evaluate emitted SQL against an independent canonical-string oracle.
        // DataTable evaluates the SQL Boolean operators; it does not generate ranges.
        var definitions=new[]{
            Tuple.Create("tinyint","tinyint(4)",-128L,127L),Tuple.Create("tinyint","tinyint(3) unsigned",0L,255L),
            Tuple.Create("smallint","smallint(6)",-32768L,32767L),Tuple.Create("smallint","smallint(5) unsigned",0L,65535L),
            Tuple.Create("mediumint","mediumint(9)",-8388608L,8388607L),Tuple.Create("mediumint","mediumint(8) unsigned",0L,16777215L),
            Tuple.Create("int","int(11)",-2147483648L,2147483647L),Tuple.Create("int","int(10) unsigned",0L,4294967295L)
        };
        var terms=new[]{"1","12","9913","9999","0","00","01","-","-0","-1","-12","214748364","2147483647","2147483648","429496729","4294967295","4294967296","9999999999999999999999999999"};
        using(var evaluator=new System.Data.DataTable()) foreach(var definition in definitions) {
            var column=new P.GabineteQueryColumn("MATRICULA",definition.Item1,true,true,true,true,0,false,definition.Item2);
            var columns=new[]{new P.GabineteQueryColumn("ID","int",false),new P.GabineteQueryColumn("DBT","int",false),column};
            var context=new P.GabineteQueryContext(7,1,"fixture_prefix",columns,new List<P.class_campos_table_bostra_table>());
            var values=new List<long>{definition.Item3,definition.Item4,0,1,-1,12,-12,123,1234,9913,99130,99139,991337,991399,991400,9999,99999,100000,2147483647,2147483648,4294967295};
            var random=new Random(135);
            for(int i=0;i<64;i++) values.Add(definition.Item3+(long)(random.NextDouble()*(definition.Item4-definition.Item3)));
            var samples=values.Where(v=>v>=definition.Item3&&v<=definition.Item4).Distinct().OrderBy(v=>v).ToArray();
            foreach(var term in terms) {
                var request=General(term);request.ModoTexto="Prefijo";request.CampoTexto="MATRICULA";
                var plan=new P.GabineteQuerySqlBuilder().Build(request,context);
                Check(!plan.CommandText.Contains(" LIKE ")&&plan.CommandText.Contains("da.`DBT` <= 1 AND ("),"known integer prefix keeps DBT and uses native ranges "+definition.Item2+"/"+term);
                var condition=plan.CommandText.Split(new[]{" WHERE "},StringSplitOptions.None)[1].Split(new[]{" ORDER BY "},StringSplitOptions.None)[0].Replace("da.`DBT` <= 1","True");
                var matched=samples.Where(value=>{
                    var expression=System.Text.RegularExpressions.Regex.Replace(condition,@"da\.`MATRICULA` (>=|<=|=) (@q\d+)",m=>{
                        var bound=Convert.ToInt64(plan.Parameters.Single(p=>p.ParameterName==m.Groups[2].Value).Value,CultureInfo.InvariantCulture);
                        return (m.Groups[1].Value==">="?value>=bound:m.Groups[1].Value=="<="?value<=bound:value==bound)?"True":"False";
                    });
                    return Convert.ToBoolean(evaluator.Compute(expression,""),CultureInfo.InvariantCulture);
                }).ToArray();
                Check(matched.SequenceEqual(samples.Where(v=>v.ToString(CultureInfo.InvariantCulture).StartsWith(term,StringComparison.Ordinal))),"prefix SQL equals canonical string oracle "+definition.Item2+"/"+term);
                Check(plan.Parameters.Take(plan.Parameters.Count-1).All(p=>p.MySqlDbType==MySqlDbType.Int64),"prefix bounds are typed Int64 "+definition.Item2);
            }
        }
        foreach(var physical in new[]{"","int(11) unsigned zerofill","int(11) ZEROFILL","unexpected"}) {
            var columns=new[]{new P.GabineteQueryColumn("ID","int",false),new P.GabineteQueryColumn("DBT","int",false),new P.GabineteQueryColumn("MATRICULA","int",true,true,true,true,0,false,physical)};
            var context=new P.GabineteQueryContext(7,1,"fixture_prefix",columns,new List<P.class_campos_table_bostra_table>());
            var r=General("0012");r.ModoTexto="Prefijo";r.CampoTexto="MATRICULA";
            Check(new P.GabineteQuerySqlBuilder().Build(r,context).CommandText.Contains(" LIKE "),"unknown or ZEROFILL metadata retains LIKE "+physical);
        }
        var narrow=new[]{new P.GabineteQueryColumn("ID","int",false),new P.GabineteQueryColumn("DBT","int",false),new P.GabineteQueryColumn("MATRICULA","int",true,true,true,true,0,false,"int(11)")};
        var known=new P.GabineteQueryContext(7,1,"fixture_prefix",narrow,new List<P.class_campos_table_bostra_table>());
        foreach(var term in new[]{"１","١","+1","1%_!","O'BRIEN"}) {
            var r=General(term);r.ModoTexto="Prefijo";r.CampoTexto="MATRICULA";
            Check(new P.GabineteQuerySqlBuilder().Build(r,known).CommandText.Contains(" LIKE "),"collation-specific or literal noncanonical terms retain LIKE");
        }
        foreach(var mode in new[]{"Contiene","Exacto"}) {
            var r=General("9913");r.ModoTexto=mode;r.CampoTexto="MATRICULA";
            var p=new P.GabineteQuerySqlBuilder().Build(r,known);
            Check(mode=="Contiene"?p.CommandText.Contains(" LIKE ")&&p.Parameters[0].Value.Equals("%9913%"):p.CommandText.Contains(" = ")&&p.Parameters[0].Value.Equals(9913L),"prefix optimization does not change "+mode);
        }
        Check(typeof(P.GabineteQueryColumn).GetConstructors().Any(c=>c.GetParameters().Length==8),"original metadata constructor remains binary compatible");
        var formatted=narrow.Select(c=>c.Name=="MATRICULA"?new P.GabineteQueryColumn("MATRICULA","int",true,true,true,true,0,false,"int(11) unsigned zerofill"):c).ToArray();
        var changedFormat=new P.GabineteQueryContext(7,1,"fixture_prefix",formatted,new List<P.class_campos_table_bostra_table>());
        var cursorRequest=General("9913");cursorRequest.ModoTexto="Prefijo";cursorRequest.CampoTexto="MATRICULA";
        var protector=new P.GabineteQueryCursorProtector();
        Check(protector.Fingerprint(cursorRequest,known)!=protector.Fingerprint(cursorRequest,changedFormat),"cursor binds physical formatting metadata instead of reusing a different numeric representation");
    }

    private static P.GabineteQueryContext CoverContext(bool indexed=true,bool sameCollation=true) {
        var columns=new[]{
          new P.GabineteQueryColumn("ID","int",false,false,false,true,0,false,"int(11)",indexed,false),
          new P.GabineteQueryColumn("DBT","int",false,true,false,true),
          new P.GabineteQueryColumn("MATRICULA","int",true,true,true,true,0,false,"int(11)",indexed,false),
          new P.GabineteQueryColumn("RAZONSOCIAL","varchar",true,true,true,true,240,false,"varchar(240)",indexed,sameCollation)
        };
        return new P.GabineteQueryContext(7,1,"fixture_cover",columns,new List<P.class_campos_table_bostra_table>());
    }
    private sealed class CoverAuthorization:P.GabineteQueryAuthorizationAdapter {
        public int Calls;
        public bool Compatible=true;
        public override P.GabineteQueryContext Resolve(int id,string action){Calls++;if(id!=1)throw new P.GabineteQueryException("GAB_QUERY_FORBIDDEN");return CoverContext(true,Compatible);}
    }
    private sealed class CoverRepository:P.GabineteQueryRepository {
        public List<P.GabineteQueryPlan> Plans=new List<P.GabineteQueryPlan>();
        public int WindowRows,ScanRows=51,CandidatePages;
        public bool SkipFirstPage;
        public Action AfterRead;
        public CoverRepository():base(()=>{throw new Exception("No SQL in component fixture");}){}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maxRows){
            Plans.Add(plan);if(AfterRead!=null)AfterRead();
            if(plan.CommandText.Contains(" AS candidate_value FROM ")&&plan.CommandText.Contains("HAVING COUNT(*)")){
                var start=CandidatePages++*32;
                return Enumerable.Range(start,32).Select(i=>new Dictionary<string,object>{{"candidate_value","v"+i.ToString("D5")}}).ToList();
            }
            if(plan.CommandText.StartsWith("SELECT DISTINCT CAST(`RAZONSOCIAL`")){
                var values=plan.Parameters.Select(p=>Convert.ToString(p.Value,CultureInfo.InvariantCulture)).Where(v=>v.StartsWith("v",StringComparison.Ordinal)).ToList();
                if(SkipFirstPage&&values.First()=="v00000")return new List<Dictionary<string,object>>();
                return values.Take(15).Select(v=>new Dictionary<string,object>{{"sugerencia",v}}).ToList();
            }
            if(plan.CommandText.Contains(" AS merged "))return Enumerable.Range(0,15).Select(i=>new Dictionary<string,object>{{"sugerencia",i.ToString("D5")}}).ToList();
            if(plan.CommandText.Contains(" AS suggestions "))return new List<Dictionary<string,object>>{new Dictionary<string,object>{{"sugerencia","Fixture"}}};
            if(plan.CommandText.Contains("CAST(c.candidate_value AS CHAR)"))return Enumerable.Range(0,15).Select(i=>new Dictionary<string,object>{{"sugerencia",i.ToString("D5")}}).ToList();
            var count=plan.CommandText.Contains("8191")?WindowRows:ScanRows;
            return Enumerable.Range(1,Math.Min(maxRows,count)).Select(i=>new Dictionary<string,object>{{"ID",i},{"DBT",0},{"MATRICULA",i},{"RAZONSOCIAL","v"+i.ToString("D5")}}).ToList();
        }
    }
    private static void CoveringQueries() {
        var b=new P.GabineteQuerySqlBuilder();var context=CoverContext();var request=General("9913");request.CampoTexto="MATRICULA";
        var scan=b.BuildContainsScan(request,context);
        Check(scan.CommandText.Contains("STRAIGHT_JOIN")&&scan.CommandText.Contains("SELECT DISTINCT (`MATRICULA`+0)")&&scan.CommandText.Contains("e.`DBT`<=1")&&scan.CommandText.Contains("WHERE da.`DBT` <= 1 AND"),"covering contains uses candidates first and rechecks global eligibility");
        Check(scan.Parameters.Count(p=>Convert.ToString(p.Value)=="%9913%")>=2&&!scan.CommandText.Contains("%9913%"),"contains values remain parameters in both verification layers");
        Check(b.BuildContainsWindow(request,context).CommandText.Contains("CAST(MIN(w.`ID`) AS SIGNED)+8191"),"early window is anchored to actual minimum ID, not ID zero");
        var after=new P.GabineteQueryCursorData{UltimoId=12345,UltimoValor="12345"};
        Check(b.BuildContainsScan(request,context,after).CommandText.Contains("e.`ID`>")&&b.BuildContainsWindow(request,context,after).CommandText.Contains("WHERE w.`ID`>"),"both contains paths respect keyset cursor");
        Check(b.BuildContainsScan(request,CoverContext(false))==null,"unknown or incomplete index keeps previous plan");
        request.Orden.Direccion="DESC";Check(b.BuildContainsScan(request,context)==null,"unsupported order keeps original query");request.Orden.Direccion="ASC";
        request.ModoTexto="Prefijo";Check(b.BuildContainsScan(request,context)==null,"contains strategy cannot change prefix semantics");request.ModoTexto="Contiene";
        request.CampoTexto=null;
        var allFields=b.BuildContainsScan(request,context);
        Check(allFields.CommandText.Contains(" UNION "),"all supported fields deduplicate matching IDs before projection");
        Check(System.Text.RegularExpressions.Regex.Matches(allFields.CommandText,"ORDER BY e.`ID` ASC LIMIT").Count==2,"each field limits hit IDs to N+1 without truncating the global top N+1");
        request.CampoTexto="MATRICULA";
        Check(b.BuildNumericSuggestions(request,context,"MATRICULA").CommandText.Contains("EXISTS")&&b.BuildNumericSuggestions(request,context,"MATRICULA").CommandText.Contains("+0"),"numeric suggestions verify DBT after covering scan without loose random seeks");
        request.Termino="O'BRIEN%_!";request.CampoTexto="RAZONSOCIAL";
        var probe=b.BuildTextSuggestionCandidates(request,context,"RAZONSOCIAL","previous");
        Check(probe.CommandText.Contains("HAVING COUNT(*)>0")&&probe.CommandText.EndsWith("LIMIT 32")&&!probe.CommandText.Contains(request.Termino),"text candidates are bounded covering index groups with literal parameter");
        Check(probe.Parameters.Any(p=>p.Value.Equals("previous")),"text candidate cursor is bound, not interpolated");
        Check(b.BuildTextSuggestionCandidates(request,CoverContext(true,false),"RAZONSOCIAL")==null,"different connection collation keeps original cast semantics");
        var verified=b.BuildTextSuggestionEligibility(request,context,"RAZONSOCIAL",new[]{"O'BRIEN","100%_!"});
        Check(verified.CommandText.Contains("WHERE `DBT`<=1 AND")&&verified.CommandText.Contains(" IN (")&&verified.Parameters.Any(p=>p.Value.Equals("O'BRIEN")),"index candidates never become public without eligibility and literal recheck");
        Invalid(()=>b.BuildTextSuggestionEligibility(request,context,"RAZONSOCIAL",new string[0]));
        Invalid(()=>b.BuildTextSuggestionCandidates(request,context,"DBT"));
        Check(b.BuildSuggestionMerge(new[]{"O'BRIEN","a","A"}).CommandText.EndsWith("ORDER BY sugerencia LIMIT 15"),"cross-field merge uses server collation, not client ordinal sorting");
        Check(typeof(P.GabineteQueryColumn).GetConstructors().Any(c=>c.GetParameters().Length==9),"previous physical metadata constructor stays binary compatible");
        var auth=new CoverAuthorization();var repo=new CoverRepository{WindowRows=51};double now=0;
        var service=new P.GabineteQueryService(auth,repo,()=>now);
        request=General("9913");request.CampoTexto="MATRICULA";
        var response=service.Query(request);
        Check(response.Filas.Count==50&&response.TieneMas&&repo.Plans.Count==1&&repo.Plans[0].CommandText.Contains("8191"),"frequent contains completes early window without full covering scan");
        repo.Plans.Clear();repo.WindowRows=0;repo.AfterRead=()=>now=2000;
        response=service.Query(request);
        Check(response.Filas.Count==50&&repo.Plans.Count==2&&repo.Plans[1].TimeoutSeconds==8,"sparse contains uses complete SQL with only remaining request budget");
        now=0;repo.Plans.Clear();repo.AfterRead=()=>now=10001;
        response=service.Query(request);
        Check(response.Estado=="Error"&&response.Error.Codigo=="GAB_QUERY_TIMEOUT"&&response.Filas.Count==0&&repo.Plans.Count==1,"budget exhaustion returns timeout, not partial page or automatic retry");
        now=0;repo.Plans.Clear();repo.AfterRead=null;repo.SkipFirstPage=true;
        request.CampoTexto="RAZONSOCIAL";request.Termino="TEXT";
        var suggestions=service.Suggestions(request);
        Check(suggestions.Estado=="Ready"&&suggestions.Sugerencias.Count==15&&repo.CandidatePages==2,"inactive first candidate batch does not silently truncate suggestions");
        Check(suggestions.Sugerencias[0]=="v00032"&&repo.Plans.Count==5,"suggestions are paged and final set is reverified together");
        auth.Compatible=false;repo.Plans.Clear();request.CampoTexto=null;
        suggestions=service.Suggestions(request);
        Check(suggestions.Estado=="Ready"&&repo.Plans.Count==1&&repo.Plans[0].CommandText.Contains(" AS suggestions "),"mixed incompatible collation preserves the original global UNION without connection-collation merge");
        auth.Compatible=true;request.CampoTexto="RAZONSOCIAL";
        now=0;repo.Plans.Clear();repo.AfterRead=()=>now=10001;
        suggestions=service.Suggestions(request);
        Check(suggestions.Estado=="Error"&&suggestions.Error.Codigo=="GAB_QUERY_TIMEOUT"&&suggestions.Sugerencias.Count==0,"suggestion deadline never masquerades as empty or partial result");
        request.IdGabinete=2;repo.Plans.Clear();
        Check(service.Suggestions(request).Error.Codigo=="GAB_QUERY_FORBIDDEN"&&repo.Plans.Count==0,"no candidate probe precedes authorization");
        var timeout=P.GabineteQueryService.PublicError(new Exception("password=private; SQL",new TimeoutException("server-private")));
        Check(timeout.Codigo=="GAB_QUERY_TIMEOUT"&&timeout.EsReintentable&&!timeout.MensajeVisible.Contains("private"),"wrapped provider timeout maps by type without leaking messages");
        Check(P.GabineteQueryService.PublicError(new Exception("other fatal failure")).Codigo=="GAB_QUERY_UNAVAILABLE","unknown failures do not become timeouts merely because provider code is zero");
    }

    private static void IndexPlans() {
        var columns=new[] {
            new P.GabineteQueryColumn("ID","int",false),new P.GabineteQueryColumn("DBT","int",false),
            new P.GabineteQueryColumn("NOMBRE","varchar",true,true,true,true,8000,true),
            new P.GabineteQueryColumn("NUMERO","integer",true,true,true,true,0,true),
            new P.GabineteQueryColumn("FECHA","date",true,true,true,true,0,true),
            new P.GabineteQueryColumn("HORA","datetime",true,true,true,true,0,true)
        };
        var ctx=new P.GabineteQueryContext(7,37,"fixture_gabinete",columns,new List<P.class_campos_table_bostra_table>());
        var builder=new P.GabineteQuerySqlBuilder();
        Func<string,string,P.stru_campos_docuarchi> field=(name,value)=>new P.stru_campos_docuarchi {nombre_campo=name,valor_campo=value,tipo_campo="CLIENT_TYPE"};
        foreach(var text in new[]{"O'BRIEN","x'; DROP TABLE logdocuarchi; --","100%_! CONSTITUCIÓN",new string('x',5000)}) {
            var plan=builder.BuildIndexUpdate(ctx,123,new[]{field("nombre",text)});
            Check(plan.CommandText=="UPDATE `fixture_gabinete` SET `NOMBRE`=@q0 WHERE `ID`=@q1 AND `DBT`<=1","index identifiers and global DBT come from authorized metadata");
            Check(!plan.CommandText.Contains(text)&&plan.Parameters[0].Value.Equals(text),"index preserves literal text as a parameter");
            Check(plan.Parameters[0].MySqlDbType==MySqlDbType.VarChar&&plan.Parameters[1].MySqlDbType==MySqlDbType.Int64,"index types ignore client declaration");
        }
        var empty=builder.BuildIndexUpdate(ctx,123,new[]{field("NUMERO",null),field("NOMBRE","")});
        Check(empty.Parameters.Take(2).All(p=>p.Value==DBNull.Value),"empty values retain the legacy NULL contract");
        var number=builder.BuildIndexUpdate(ctx,123,new[]{field("NUMERO","000123")});
        Check(number.Parameters[0].Value.Equals(123L)&&columns[3].LegacyIndexType=="INT","numeric metadata supplies value and legacy type");
        foreach(var day in new[]{"2026-12-16","2026/12/16","20261216"}) {
            var plan=builder.BuildIndexUpdate(ctx,123,new[]{field("FECHA",day)});
            Check(plan.Parameters[0].Value.Equals(new DateTime(2026,12,16))&&plan.Parameters[0].MySqlDbType==MySqlDbType.Date,"year-first legacy dates are bound as Date");
        }
        Check(builder.BuildIndexUpdate(ctx,123,new[]{field("HORA","2026-12-16T12:34:56")}).Parameters[0].Value.Equals(new DateTime(2026,12,16,12,34,56)),"datetime retains its time");
        Invalid(()=>builder.BuildIndexUpdate(ctx,0,new[]{field("NOMBRE","a")}));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,null));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new P.stru_campos_docuarchi[0]));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("ID","1")}),"GAB_QUERY_FORBIDDEN");
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("DBT","9")}),"GAB_QUERY_FORBIDDEN");
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("NOMBRE;--","x")}));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("NOMBRE","x"),field("nombre","y")}));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("NOMBRE",new string('x',8001))}));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("NUMERO","1 OR 1=1")}));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("FECHA","2026-02-30")}));
        Invalid(()=>builder.BuildIndexUpdate(ctx,1,new[]{field("FECHA","16/12/2026")}));
        var hostile="O'BRIEN'; -- CONSTITUCIÓN";
        var inventory=builder.BuildIndexInventory(ctx,123,hostile);
        Check(inventory.Parameters.Count==3&&!inventory.CommandText.Contains(hostile)&&inventory.Parameters[0].Value.Equals(hostile),"inventory fulltext is bound without removing quotes");
        Check(inventory.Parameters[2].Value.Equals(ctx.TableName),"inventory predicate uses the authorized cabinet");
        var audit=builder.BuildIndexAudit(ctx,123,new P.GabineteIndexAuditData {
            UserName=hostile,OccurredAt=new DateTime(2026,12,16,12,34,56),DocumentPath=hostile,Changes=hostile,HostAddress=hostile,ModuleName=hostile,Receipt=hostile,TaskId=220611
        });
        Check(audit.Parameters.Count==15&&!audit.CommandText.Contains(hostile),"all fifteen audit fields are parameters");
        Check(audit.Parameters[3].Value.Equals(new DateTime(2026,12,16))&&audit.Parameters[8].Value.Equals("12:34:56"),"audit preserves date/time representation");
        Check(audit.Parameters[12].Value==DBNull.Value&&audit.Parameters[13].Value==DBNull.Value&&audit.Parameters[14].Value==DBNull.Value,"missing optional audit values bind NULL");
        using(var connection=new MySqlConnection())using(var command=new MySqlCommand {Connection=connection}) {
            foreach(var plan in new[]{number,inventory,audit}) {
                P.GabineteQueryRepository.BindCommand(command,plan);
                Check(command.Parameters.Count==plan.Parameters.Count&&command.CommandText==plan.CommandText,"rebinding clears previous statement parameters");
                Check(ReferenceEquals(command.Connection,connection)&&command.CommandTimeout==10,"binding retains its connection and bounded timeout");
                command.Parameters[0].Value="fixture change";
                Check(!plan.Parameters[0].Value.Equals("fixture change"),"bound parameters are independent from the plan");
            }
        }
        var legacy=typeof(P.ClassDaGabinete).GetMethod("ActualizaIndiceDocumentoGabinete");
        Check(legacy!=null&&legacy.GetParameters().Length==8,"original eight-argument public signature is preserved");
        var internalWriter=typeof(P.ClassDaGabinete).GetMethods(System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Instance).Single(m=>m.Name=="ActualizaIndiceDocumentoGabinete");
        Check(internalWriter.IsAssembly&&internalWriter.GetParameters().Length==9,"authorized context overload is internal");
    }
    private static void IndexEndpointGuards() {
        var previous=HttpContext.Current;HttpContext.Current=null;
        try {
            var endpoint=new P.WebServiceDocuarchi();
            foreach(var input in new[]{null,new List<P.CDParamenterGabinete>(),new List<P.CDParamenterGabinete>{null},new List<P.CDParamenterGabinete>{null,null}}) {
                var expected=P.GabineteQueryService.PublicError(new P.GabineteQueryException("GAB_QUERY_INVALID")).MensajeVisible;
                var form=(List<P.Class_config_general_service>)endpoint.ServiceCreaInterfazindiceGabinete(input);
                var update=(List<P.Class_config_general_service>)endpoint.ServiceActualizaIndiceBatchGabinete(input);
                var delete=endpoint.ServiceEliminaDocumentoGabinete(input);
                Check(form.Count==1&&form[0].error_gestion==expected,"index form rejects malformed input before metadata reads");
                Check(update.Count==1&&update[0].error_gestion==expected,"index writer rejects malformed input before mutation");
                Check(delete.Count==1&&delete[0].AppError==expected,"delete rejects malformed input before mutation");
            }
            var validShape=new List<P.CDParamenterGabinete>{new P.CDParamenterGabinete {IdGabinete=1,IdImagen=7,NombreGabinete="fixture_gabinete"}};
            var expired=P.GabineteQueryService.PublicError(new P.GabineteQueryException("GAB_QUERY_SESSION_EXPIRED")).MensajeVisible;
            Check(((List<P.Class_config_general_service>)endpoint.ServiceCreaInterfazindiceGabinete(validShape))[0].error_gestion==expired,"form cannot read indices without a session");
            Check(((List<P.Class_config_general_service>)endpoint.ServiceActualizaIndiceBatchGabinete(validShape))[0].error_gestion==expired,"writer cannot update without a session");
            Check(endpoint.ServiceEliminaDocumentoGabinete(validShape)[0].AppError==expired,"delete cannot run without a session");
        } finally {HttpContext.Current=previous;}
    }
    private static void Cursors() {
        var b=new P.GabineteQuerySqlBuilder();var p=new P.GabineteQueryCursorProtector();var ctx=Context();var request=b.Normalize(General(),ctx);
        var hash=p.Fingerprint(request,ctx);
        var data=new P.GabineteQueryCursorData {Huella=hash,UltimoId=50,UltimoValor="50",ExpiraUtc=DateTime.UtcNow.AddMinutes(10)};
        var token=p.Protect(data);var roundtrip=p.Unprotect(token,hash,DateTime.UtcNow);
        Check(roundtrip.UltimoId==50,"actual protected cursor roundtrip");
        Check(!token.Contains("fixture_gabinete") && !token.Contains("PUNTO"),"cursor contains no plaintext context");
        Invalid(()=>p.Unprotect(token,p.Fingerprint(request,Context(8)),DateTime.UtcNow),"GAB_QUERY_CURSOR_EXPIRED");
        Invalid(()=>p.Unprotect(token,hash,DateTime.UtcNow.AddMinutes(11)),"GAB_QUERY_CURSOR_EXPIRED");
        Invalid(()=>p.Unprotect(token.Substring(1),hash,DateTime.UtcNow),"GAB_QUERY_CURSOR_EXPIRED");
        Invalid(()=>p.Unprotect(new string('a',8193),hash,DateTime.UtcNow),"GAB_QUERY_CURSOR_EXPIRED");
        var changed=General("OTRO");Check(hash!=p.Fingerprint(b.Normalize(changed,ctx),ctx),"filter invalidates cursor");
        changed=General();changed.TamanoPagina=100;Check(hash!=p.Fingerprint(b.Normalize(changed,ctx),ctx),"size invalidates cursor");
        foreach(var direction in new[]{"ASC","DESC"}) {
            var r=General();r.Orden.Campo="RAZONSOCIAL";r.Orden.Direccion=direction;
            var after=new P.GabineteQueryCursorData {UltimoId=123,UltimoValor="O'BRIEN",EsNulo=false};
            var plan=b.Build(r,ctx,after,0);
            Check(!plan.CommandText.Contains("O'BRIEN") && plan.CommandText.Contains("da.`ID` "+(direction=="ASC"?">":"<")),"keyset binds value and ID tie break");
            after.EsNulo=true;plan=b.Build(r,ctx,after,0);
            Check(plan.CommandText.Contains("IS NULL") && (direction!="ASC" || plan.CommandText.Contains("IS NOT NULL")),"NULL keyset direction");
        }
    }
    private sealed class Authorization : P.GabineteQueryAuthorizationAdapter {
        public int Calls;
        public int User=7;
        public bool DenyExport;
        public override P.GabineteQueryContext Resolve(int id,string action) { Calls++; if(id!=1 || (DenyExport && action=="Export"))throw new P.GabineteQueryException("GAB_QUERY_FORBIDDEN");return Context(User); }
    }
    private sealed class Repository : P.GabineteQueryRepository {
        public int Calls;
        public int MaximumRows;
        public P.GabineteQueryPlan LastPlan;
        public int AvailableRows=101;
        public bool Fail;
        public bool InvalidCursorRow;
        public DateTime? DateValue;
        public Repository():base(()=>{throw new Exception("Unit test must not open a connection");}) {}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maximumRows) {
            Calls++;MaximumRows=maximumRows;LastPlan=plan;if(Fail)throw new Exception("password=private; raw SQL unavailable");
            if(plan.CommandText.Contains(" AS suggestions "))return Enumerable.Range(1,maximumRows).Select(i=>new Dictionary<string,object>{{"sugerencia","valor "+(i%5)}}).ToList();
            return Enumerable.Range(1,Math.Min(maximumRows,AvailableRows)).Select(i=>new Dictionary<string,object>(StringComparer.OrdinalIgnoreCase){{"ID",InvalidCursorRow?(object)"invalid":i},{"DBT",0},{"RAZONSOCIAL","FIXTURE"},{"MATRICULA",i},{"FECHA",(object)DateValue}}).ToList();
        }
        public override bool ContainsDocument(P.GabineteQueryContext context,long documentId) { return documentId==7; }
    }
    private static void Services() {
        var auth=new Authorization();var repo=new Repository();var service=new P.GabineteQueryService(auth,repo);
        var response=service.Query(General());
        Check(response.Estado=="Ready" && response.Error==null && response.Filas.Count==50 && response.TieneMas && !string.IsNullOrEmpty(response.CursorSiguiente),"service publishes bounded typed page with next cursor");
        Check(auth.Calls==1 && repo.Calls==1,"authorizes before read");
        var r=General();r.IdGabinete=2;response=service.Query(r);
        Check(response.Estado=="Error" && response.Error.Codigo=="GAB_QUERY_FORBIDDEN" && repo.Calls==1 && auth.Calls==2,"authorization per request prevents cross cabinet reuse");
        repo.Fail=true;response=service.Query(General());
        Check(response.Error.Codigo=="GAB_QUERY_UNAVAILABLE" && !response.Error.MensajeVisible.Contains("password") && !response.Error.MensajeVisible.Contains("SQL"),"exception details stay private");
        Check(service.Query(null).Error.Codigo=="GAB_QUERY_INVALID","null request handled safely");
        Check(!P.GabineteQueryService.PublicError(new P.GabineteQueryException("GAB_QUERY_FORBIDDEN")).EsReintentable,"permission error not retryable");
        Check(P.GabineteQueryService.PublicError(new P.GabineteQueryException("GAB_QUERY_TIMEOUT")).EsReintentable,"timeout distinction");
        repo.Fail=false;
        P.GabineteQueryService.ValidateIndexFields(Context(),new[]{new P.Class_config_general_service{name_campo="RAZONSOCIAL",atrib_chek=1}});
        Check(Context().FindEditableColumn("RAZONSOCIAL").Name=="RAZONSOCIAL","editable business field accepted using server metadata");
        foreach(var systemField in new[]{"ID","DBT","DATE1"})Invalid(()=>P.GabineteQueryService.ValidateIndexFields(Context(),new[]{new P.Class_config_general_service{name_campo=systemField,atrib_chek=1}}),"GAB_QUERY_FORBIDDEN");
        Invalid(()=>P.GabineteQueryService.ValidateIndexFields(Context(),new[]{new P.Class_config_general_service{name_campo="RAZONSOCIAL",atrib_chek=1},new P.Class_config_general_service{name_campo="razonsocial",atrib_chek=1}}));
        Invalid(()=>P.GabineteQueryService.ValidateIndexFields(Context(),null));
        var parameter=new P.CDParamenterGabinete {IdGabinete=1,IdImagen=7,NombreGabinete="fixture_gabinete"};
        Check(service.AuthorizeAction(parameter,"Delete").GabineteId==1,"action authorizes current cabinet and document");
        parameter.NombreGabinete="other";Invalid(()=>service.AuthorizeAction(parameter,"Delete"),"GAB_QUERY_FORBIDDEN");
        parameter.NombreGabinete="fixture_gabinete";parameter.IdImagen=8;Invalid(()=>service.AuthorizeAction(parameter,"Delete"),"GAB_QUERY_FORBIDDEN");
        foreach(var pageSize in new[]{50,100})foreach(var count in new[]{0,1,50,51,100,101}) {
            repo.AvailableRows=count;var query=General();query.TamanoPagina=pageSize;
            var page=service.Query(query);
            Check(page.Filas.Count==Math.Min(count,pageSize) && page.Estado==(count==0?"Empty":"Ready"),"page boundary and empty state "+pageSize+"/"+count);
            Check(page.TieneMas==(count>pageSize) && (string.IsNullOrEmpty(page.CursorSiguiente)==!page.TieneMas),"sentinel controls cursor "+pageSize+"/"+count);
        }
        repo.AvailableRows=5000;List<P.class_campos_table_bostra_table> columns=null;
        Check(service.QueryLegacy(General(),ref columns).Count==5000 && columns.Any(c=>c.field=="ID"),"legacy batch retains columns and 5000 row compatibility policy");
        var oldFilter=new P.Class_config_general_service {name_campo="MATRICULA",tipo_campo="INT",value_campo="",value_campo_beetwen="20"};
        var converted=P.GabineteQueryService.FromLegacy(1,"",1,new List<P.Class_config_general_service>{oldFilter});
        Check(new P.GabineteQuerySqlBuilder().Build(converted,Context(),null,5000).Parameters.First().Value.Equals(20L),"legacy adapter preserves upper-only filter");
        repo.InvalidCursorRow=true;repo.AvailableRows=51;
        response=service.Query(General());
        Check(response.Estado=="Error"&&response.Error.Codigo=="GAB_QUERY_UNAVAILABLE","invalid cursor row becomes catalogued error");
        Check(response.Filas.Count==0&&response.Columnas.Count==0&&!response.TieneMas&&response.CursorSiguiente==null,"error response never publishes partial rows or navigation");
        repo.InvalidCursorRow=false;
        var suggestions=service.Suggestions(General("NIÑO"));
        Check(suggestions.Estado=="Ready"&&suggestions.Error==null&&suggestions.Sugerencias.Count==5,"suggestions expose a typed unique bounded result");
        Check(repo.MaximumRows==15&&repo.LastPlan.CommandText.EndsWith("LIMIT 15"),"suggestions cap both SQL and reader at fifteen");
        int calls=repo.Calls;
        Check(service.Suggestions(General("abc")).Error.Codigo=="GAB_QUERY_INVALID"&&repo.Calls==calls,"short autocomplete does not reach repository");
        var forbiddenSuggestion=General();forbiddenSuggestion.IdGabinete=2;
        Check(service.Suggestions(forbiddenSuggestion).Error.Codigo=="GAB_QUERY_FORBIDDEN"&&repo.Calls==calls,"autocomplete reauthorizes same cabinet boundary as listing");
        var hiddenSuggestion=General();hiddenSuggestion.CampoTexto="DATE1";
        Check(service.Suggestions(hiddenSuggestion).Error.Codigo=="GAB_QUERY_INVALID"&&repo.Calls==calls,"non-searchable autocomplete field never reaches reader");
        repo.Fail=true;
        suggestions=service.Suggestions(General());
        Check(suggestions.Estado=="Error"&&suggestions.Sugerencias.Count==0&&suggestions.Error.Codigo=="GAB_QUERY_UNAVAILABLE","autocomplete failures are distinct from empty values and hide raw exceptions");
        repo.Fail=false;
    }

    private sealed class PhysicalMetadata : P.GabineteQueryRepository {
        public int Calls;
        public string LastTable;
        public PhysicalMetadata():base(()=>{throw new Exception("Metadata fixture must not open SQL");}){}
        public override Dictionary<string,P.GabineteQueryColumn> ReadPhysicalColumns(string table) {
            Calls++;LastTable=table;
            var columns=Context().Columns.ToDictionary(c=>c.Name,c=>c,StringComparer.OrdinalIgnoreCase);
            columns["MATRICULA"]=new P.GabineteQueryColumn("MATRICULA","int",true,false,true,true,0,false,"int(11)");
            return columns;
        }
    }
    private sealed class AuthorizationBoundary : P.GabineteQueryAuthorizationAdapter {
        public int AllowedCalls,PermissionCalls,UserSeen,GroupSeen;
        public bool Duplicate,MissingMetadata,ReadOnlyField,RadicadoField;
        public string TableOverride;
        public AuthorizationBoundary(PhysicalMetadata repository):base(repository){}
        protected override List<P.CDGabinetesPermitidos> ReadAllowedCabinets(int user,int group) {
            AllowedCalls++;UserSeen=user;GroupSeen=group;
            var list=new List<P.CDGabinetesPermitidos>{new P.CDGabinetesPermitidos{IdGabinete=1,NombreGabinete="fixture_gabinete"},new P.CDGabinetesPermitidos{IdGabinete=2,NombreGabinete="fixture_denied"}};
            if(Duplicate)list.Add(new P.CDGabinetesPermitidos{IdGabinete=1,NombreGabinete="fixture_gabinete"});
            return list;
        }
        protected override string ReadCabinetName(int cabinet){return TableOverride??(cabinet==1?"fixture_gabinete":"fixture_denied");}
        protected override P.stru_permiso_gabinete ReadPermissions(string table,int user,int group) {
            PermissionCalls++;UserSeen=user;GroupSeen=group;
            bool allowed=user==7&&table=="fixture_gabinete";
            return new P.stru_permiso_gabinete{CONSULTA_IMAGEN=allowed?1:0,EXPORTAR_LISTA_REGISTRO=allowed?1:0,ELIMINAR_REGISTRO=0,ACTUALIZA_BATCH_REGISTRO=allowed?1:0,MASTER_ELIMINAR_REGISTRO=0};
        }
        protected override void ReadMetadata(int cabinet,ref P.estructura_gabinete[] fields,ref List<P.class_campos_table_bostra_table> columns) {
            fields=new[]{new P.estructura_gabinete{CAMPO="RAZONSOCIAL",VISIBLE=1,SISTEMA=0,ESTADO=0,CAMPO_ENABLE_DISABLE=ReadOnlyField?0:1,CAMPO_RADICADO=RadicadoField?1:0}};
            columns=Context().TableColumns;
            if(MissingMetadata)columns.Add(new P.class_campos_table_bostra_table{field="MISSING",viisble_sql=1});
        }
    }
    private static void AuthorizationBoundaries() {
        var previous=HttpContext.Current;
        var http=new HttpContext(new HttpRequest("","http://localhost/",""),new HttpResponse(new StringWriter()));
        var session=new HttpSessionStateContainer("doc135-authorization",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false);
        SessionStateUtility.AddHttpSessionStateToContext(http,session);HttpContext.Current=http;
        var repository=new PhysicalMetadata();var auth=new AuthorizationBoundary(repository);
        try {
            Invalid(()=>auth.Resolve(1,"Read"),"GAB_QUERY_SESSION_EXPIRED");
            Check(auth.AllowedCalls==0&&repository.Calls==0,"missing identity does not consult metadata or read cabinet");
            http.Session["ID_USUARIO_DOCUARCHI"]=7;http.Session["DA_gruposusu"]=3;
            http.Session["CONSULTA_IMAGEN"]=1;http.Session["ELIMINAR_REGISTRO"]=1;
            var first=auth.Resolve(1,"Read");
            Check(first.FindColumn("MATRICULA").PhysicalColumnType=="int(11)","authorization preserves trusted physical metadata for prefix optimization");
            Check(first.UserId==7&&first.GabineteId==1&&first.TableName=="fixture_gabinete"&&auth.UserSeen==7&&auth.GroupSeen==3,"production resolution binds identity cabinet and metadata per request");
            Check(first.FindEditableColumn("RAZONSOCIAL").Editable,"metadata enables the same business field as the legacy index form");
            Invalid(()=>first.FindEditableColumn("ID"),"GAB_QUERY_FORBIDDEN");
            Invalid(()=>first.FindEditableColumn("DATE1"),"GAB_QUERY_FORBIDDEN");
            auth.ReadOnlyField=true;Invalid(()=>auth.Resolve(1,"Update").FindEditableColumn("RAZONSOCIAL"),"GAB_QUERY_FORBIDDEN");auth.ReadOnlyField=false;
            auth.RadicadoField=true;Invalid(()=>auth.Resolve(1,"Update").FindEditableColumn("RAZONSOCIAL"),"GAB_QUERY_FORBIDDEN");auth.RadicadoField=false;
            int reads=repository.Calls;
            Invalid(()=>auth.Resolve(2,"Read"),"GAB_QUERY_FORBIDDEN");
            Invalid(()=>auth.Resolve(1,"Delete"),"GAB_QUERY_FORBIDDEN");
            Check(repository.Calls==reads,"cached global read/delete flags never grant another cabinet or action");
            Invalid(()=>auth.Resolve(99,"Read"),"GAB_QUERY_FORBIDDEN");
            Check(repository.Calls==reads,"unlisted cabinet denied before physical metadata");
            Check(auth.ResolveByName("fixture_gabinete","Read").GabineteId==1,"legacy name maps to same authorized cabinet");
            Invalid(()=>auth.ResolveByName("fixture_denied","Read"),"GAB_QUERY_FORBIDDEN");
            Invalid(()=>auth.ResolveByName("fixture_gabinete;SELECT","Read"));
            Invalid(()=>auth.Resolve(0,"Read"));Invalid(()=>auth.Resolve(1,"Unregistered"));
            auth.Duplicate=true;Invalid(()=>auth.Resolve(1,"Read"),"GAB_QUERY_UNAVAILABLE");
            Invalid(()=>auth.ResolveByName("fixture_gabinete","Read"),"GAB_QUERY_UNAVAILABLE");auth.Duplicate=false;
            auth.TableOverride="injected;table";Invalid(()=>auth.Resolve(1,"Read"));auth.TableOverride=null;
            auth.MissingMetadata=true;Invalid(()=>auth.Resolve(1,"Read"),"GAB_QUERY_UNAVAILABLE");auth.MissingMetadata=false;
            http.Session["ID_USUARIO_DOCUARCHI"]=8;
            Invalid(()=>auth.Resolve(1,"Read"),"GAB_QUERY_FORBIDDEN");
            Check(first.UserId==7&&first.TableName=="fixture_gabinete","later requests cannot mutate an earlier authorized context");
            http.Session["ID_USUARIO_DOCUARCHI"]=7;http.Session["DA_gruposusu"]="invalid";
            reads=auth.AllowedCalls;
            Invalid(()=>auth.Resolve(1,"Read"),"GAB_QUERY_SESSION_EXPIRED");
            Check(auth.AllowedCalls==reads,"malformed group cannot fall back to user permissions");
            http.Session.Remove("DA_gruposusu");
            Check(auth.Resolve(1,"Read").UserId==7&&auth.GroupSeen==0,"legitimate account without group retains legacy user fallback");
            http.Session.Clear();Invalid(()=>auth.ResolveByName("fixture_gabinete","Read"),"GAB_QUERY_SESSION_EXPIRED");
        } finally {HttpContext.Current=previous;}
    }
    private sealed class DetachedConnectionRepository : P.GabineteQueryRepository {
        public bool SettingsPreserved;
        public bool BoundedConnectionTimeout;
        public bool PublicSecurityPolicyPreserved;
        public bool FailSnapshot;
        public DetachedConnectionRepository(Func<MySqlConnection> factory):base(factory){}
        protected override P.GabineteQueryRepository CreateBackgroundReader(string configuration) {
            var settings=new MySqlConnectionStringBuilder(configuration);
            SettingsPreserved=settings.Password=="doc135-public-fixture"&&settings.Database=="doc135_fixture"&&settings.Server=="localhost"&&settings.UserID=="doc135_fixture";
            BoundedConnectionTimeout=settings.ConnectionTimeout==5;
            PublicSecurityPolicyPreserved=!settings.PersistSecurityInfo;
            if(FailSnapshot)throw new P.GabineteQueryException("GAB_EXPORT_UNAVAILABLE");
            return new P.GabineteQueryRepository(()=>{throw new Exception("Detached fixture never opens a socket");});
        }
    }
    private static void RepositoryBoundaries() {
        const string fixture="Server=localhost;User Id=doc135_fixture;Password=doc135-public-fixture;Database=doc135_fixture;Persist Security Info=false";
        int factoryCalls=0,disposed=0;
        Func<MySqlConnection> factory=()=>{
            factoryCalls++;
            var connection=new MySqlConnection(fixture);
            // Characterize the pinned connector's post-open disclosure policy without a real login.
            var flag=typeof(MySqlConnection).GetField("hasBeenOpen",System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic);
            Check(flag!=null,"pinned connector exposes characterized open-history fixture boundary");
            flag.SetValue(connection,true);
            Check(new MySqlConnectionStringBuilder(connection.ConnectionString).Password=="","opened public connection string hides fixture credential");
            connection.Disposed+=(sender,args)=>disposed++;
            return connection;
        };
        var repository=new DetachedConnectionRepository(factory);
        var detached=repository.ForBackgroundRead();
        Check(repository.SettingsPreserved,"background snapshot retains authorized destination and credential in memory");
        Check(repository.BoundedConnectionTimeout&&repository.PublicSecurityPolicyPreserved,"background copy bounds open time without enabling PersistSecurityInfo");
        Check(factoryCalls==1&&disposed==1&&!ReferenceEquals(detached,repository),"background snapshot disposes source connection and returns an independent repository");
        repository.FailSnapshot=true;
        Invalid(()=>repository.ForBackgroundRead(),"GAB_EXPORT_UNAVAILABLE");
        Check(factoryCalls==2&&disposed==2,"snapshot failure also disposes the source connection");
        int closedCalls=0,closedDisposed=0;
        var closedRepository=new P.GabineteQueryRepository(()=>{
            closedCalls++;var connection=new MySqlConnection(fixture);
            connection.Disposed+=(sender,args)=>closedDisposed++;
            return connection;
        });
        var plan=new P.GabineteQuerySqlBuilder().Build(General(),Context(),null,0);
        try{closedRepository.Read(plan,51);throw new Exception("Expected closed connection failure");}
        catch(InvalidOperationException){Check(closedDisposed==1,"listing failure disposes actual MySqlConnection");}
        try{closedRepository.ReadPhysicalColumns("fixture_gabinete");throw new Exception("Expected metadata failure");}
        catch(InvalidOperationException){Check(closedDisposed==2&&closedCalls==2,"physical metadata uses same factory and disposes after command failure");}
        Invalid(()=>closedRepository.Read(plan,0));
        Check(closedCalls==2,"invalid row bound does not request a connection");
        using(var first=P.GabineteQueryRepository.CreateCommand(plan,null))using(var second=P.GabineteQueryRepository.CreateCommand(plan,null)){
            var original=plan.Parameters[0].Value;
            first.Parameters[0].Value="other fixture";
            Check(Equals(second.Parameters[0].Value,original)&&Equals(plan.Parameters[0].Value,original),"commands clone parameters without mutating another request or plan");
        }
        var previous=HttpContext.Current;HttpContext.Current=null;
        try {
            var productionFactory=new P.GabineteQueryRepository();
            Invalid(()=>productionFactory.Read(plan,51),"GAB_QUERY_SESSION_EXPIRED");
            Invalid(()=>productionFactory.ReadPhysicalColumns("fixture_gabinete"),"GAB_QUERY_SESSION_EXPIRED");
        } finally {HttpContext.Current=previous;}
    }
    private static void Workbook() {
        using(var output=new MemoryStream()) {
            using(var workbook=new P.GabineteExportWriter(output,Context().TableColumns)) {
                for(var i=0;i<5001;i++)workbook.WriteRow(new Dictionary<string,object>{{"RAZONSOCIAL",i==0?"=1+1":i==1?"000123":i==2?"NIÑO 🙂":"O'BRIEN"},{"MATRICULA",i},{"FECHA",new DateTime(2026,7,23,15,36,8)}});
                Check(workbook.RowCount==5001,"writer processes 5001 rows without a result DataSet");
            }
            output.Position=0;
            using(var archive=new ZipArchive(output,ZipArchiveMode.Read,true)) {
                foreach(var entry in archive.Entries)using(var xml=entry.Open())XDocument.Load(xml);
                using(var xml=archive.GetEntry("xl/worksheets/sheet1.xml").Open()) {
                    var sheet=XDocument.Load(xml);XNamespace ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
                    Check(sheet.Descendants(ns+"row").Count()==5002,"worksheet includes header and all rows");
                    Check(!sheet.Descendants(ns+"f").Any(),"strings cannot become spreadsheet formulas");
                }
            }
            output.Position=0;
            using(var excel=ExcelReaderFactory.CreateOpenXmlReader(output)) {
                Check(excel.FieldCount==3,"export contains visible authorized columns only");
                Check(excel.Read() && excel.GetString(0)=="RAZONSOCIAL","xlsx read by existing ExcelDataReader");
                Check(excel.Read() && excel.GetString(0)=="=1+1" && excel.GetDouble(1)==0 && excel.GetDateTime(2)==new DateTime(2026,7,23,15,36,8),"literal formula, number and datetime preserved");
                Check(excel.Read() && excel.GetString(0)=="000123","leading zero text preserved");
                Check(excel.Read() && excel.GetString(0)=="NIÑO 🙂","Unicode and surrogate pair preserved");
            }
        }
        using(var output=new MemoryStream())using(var workbook=new P.GabineteExportWriter(output,Context().TableColumns)) {
            Invalid(()=>workbook.WriteRow(new Dictionary<string,object>{{"RAZONSOCIAL",new string('x',32768)}}),"GAB_EXPORT_LIMIT");
        }
        var dates=new[]{new DateTime(1900,1,1),new DateTime(1900,2,28,12,30,0),new DateTime(1900,3,1),new DateTime(2026,12,16)};
        using(var output=new MemoryStream()) {
            using(var workbook=new P.GabineteExportWriter(output,Context().TableColumns))
                foreach(var date in dates)workbook.WriteRow(new Dictionary<string,object>{{"FECHA",date}});
            output.Position=0;
            using(var excel=ExcelReaderFactory.CreateOpenXmlReader(output)) {
                Check(excel.Read(),"date fixture has header");
                foreach(var expected in dates)Check(excel.Read()&&excel.GetDateTime(2)==expected,"Excel date roundtrip "+expected.ToString("yyyy-MM-dd"));
            }
        }
    }
    private sealed class ExportRepository : P.GabineteQueryRepository {
        public int Calls;
        public ExportRepository():base(()=>{throw new Exception("No network in export behavior test");}) {}
        public override P.GabineteQueryRepository ForBackgroundRead() {return this;}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maximumRows) {
            Calls++;
            var after=plan.Parameters.FirstOrDefault(p=>p.MySqlDbType==MySqlDbType.Int64);
            var first=after==null?1:Convert.ToInt32(after.Value)+1;
            return Enumerable.Range(first,Math.Max(0,Math.Min(maximumRows,2101-first))).Select(i=>new Dictionary<string,object>(StringComparer.OrdinalIgnoreCase){{"ID",i},{"RAZONSOCIAL","FIXTURE"},{"MATRICULA",i},{"FECHA",null},{"DBT",0}}).ToList();
        }
    }
    private static void WorkbookParts() {
        var file=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"doc135-sheet-boundary-"+Guid.NewGuid().ToString("N")+".xlsx");
        var columns=new List<P.class_campos_table_bostra_table>{new P.class_campos_table_bostra_table{field="VALOR",title="Valor",visible=true,viisble_sql=1}};
        try {
            using(var output=new FileStream(file,FileMode.CreateNew,FileAccess.Write,FileShare.None))
            using(var writer=new P.GabineteExportWriter(output,columns)) {
                var row=new Dictionary<string,object>{{"VALOR","fixture"}};
                for(int i=0;i<1048576;i++)writer.WriteRow(row);
                Check(writer.RowCount==1048576,"worksheet boundary counts every streamed row without a materialized result set");
            }
            using(var stream=File.OpenRead(file))using(var archive=new ZipArchive(stream,ZipArchiveMode.Read)){
                Check(archive.GetEntry("xl/worksheets/sheet1.xml")!=null&&archive.GetEntry("xl/worksheets/sheet2.xml")!=null&&archive.GetEntry("xl/worksheets/sheet3.xml")==null,"large workbook creates exactly two worksheet parts");
                var counts=new List<int>();
                for(int i=1;i<=2;i++)using(var xml=archive.GetEntry("xl/worksheets/sheet"+i+".xml").Open())using(var reader=System.Xml.XmlReader.Create(xml)){
                    int rows=0;while(reader.Read())if(reader.NodeType==System.Xml.XmlNodeType.Element&&reader.LocalName=="row")rows++;counts.Add(rows);
                }
                Check(counts[0]==1048576&&counts[1]==2,"each sheet respects Excel's row limit and repeats its header");
            }
            using(var stream=File.OpenRead(file))using(var excel=ExcelReaderFactory.CreateOpenXmlReader(stream)){
                Check(excel.Read()&&excel.GetString(0)=="Valor"&&excel.NextResult(),"independent reader can navigate the generated worksheet parts");
                Check(excel.Read()&&excel.GetString(0)=="Valor"&&excel.Read()&&excel.GetString(0)=="fixture"&&!excel.Read(),"second worksheet contains the exact remaining row and header");
            }
        } finally {if(File.Exists(file))File.Delete(file);}
    }
    private sealed class EmptyCancelRepository : P.GabineteQueryRepository {
        public CancellationTokenSource Cancellation;
        public EmptyCancelRepository():base(()=>{throw new Exception("No network in cancellation test");}) {}
        public override P.GabineteQueryRepository ForBackgroundRead() {return this;}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maximumRows) {
            Cancellation.Cancel();return new List<Dictionary<string,object>>();
        }
    }
    private static void ExportLastReadCancellation() {
        var root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"export-last-read-cancel");
        var previous=HttpContext.Current;
        var http=new HttpContext(new HttpRequest("","http://localhost/",""),new HttpResponse(new StringWriter()));
        var session=new HttpSessionStateContainer("doc135-cancel-fixture",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false);
        SessionStateUtility.AddHttpSessionStateToContext(http,session);http.Session["ID_USUARIO_DOCUARCHI"]=8101;HttpContext.Current=http;
        try {using(var cancellation=new CancellationTokenSource()) {
            var repo=new EmptyCancelRepository {Cancellation=cancellation};Action<CancellationToken> work=null;
            var service=new P.GabineteExportService(new Authorization {User=8101},repo,()=>root,action=>work=action);
            var prepared=service.Prepare(General());Check(prepared.Estado=="Working","cancel fixture queued");
            work(cancellation.Token);var result=service.Status(prepared.ExportId);
            Check(result.Estado=="Error"&&result.Error.Codigo=="GAB_EXPORT_EXPIRED","cancellation during final empty read cannot publish Ready");
            Check(!Directory.EnumerateFiles(root,"doc135-*.xlsx").Any(),"cancelled final read leaves no workbook");
        }} finally {HttpContext.Current=previous;}
    }
    private sealed class BudgetRepository : P.GabineteQueryRepository {
        public Action OnRead;
        public object Text="FIXTURE";
        public int Calls;
        public int Timeout;
        public BudgetRepository():base(()=>{throw new Exception("No network in budget test");}) {}
        public override P.GabineteQueryRepository ForBackgroundRead() {return this;}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maximumRows) {
            Calls++;Timeout=plan.TimeoutSeconds;if(OnRead!=null)OnRead();
            return new List<Dictionary<string,object>> {new Dictionary<string,object>{{"ID",1},{"RAZONSOCIAL",Text},{"MATRICULA",1},{"FECHA",null},{"DBT",0}}};
        }
    }
    private sealed class BudgetText {
        public Action OnText;
        public override string ToString(){OnText();return "FIXTURE";}
    }
    private static void ExportBudgets() {
        var root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"export-limit-fixtures");Directory.CreateDirectory(root);
        var previous=HttpContext.Current;
        var http=new HttpContext(new HttpRequest("","http://localhost/",""),new HttpResponse(new StringWriter()));
        var session=new HttpSessionStateContainer("doc135-budget-fixture",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false);
        SessionStateUtility.AddHttpSessionStateToContext(http,session);http.Session["ID_USUARIO_DOCUARCHI"]=7;HttpContext.Current=http;
        try {
            double elapsed=0;
            Action<P.GabineteExportLimits,Action<BudgetRepository>,string> fail=(limits,configure,code)=>{
                elapsed=0;var repo=new BudgetRepository();configure(repo);Action<CancellationToken> work=null;
                var service=new P.GabineteExportService(new Authorization(),repo,()=>root,action=>work=action,limits,()=>elapsed);
                var prepared=service.Prepare(General());Check(prepared.Estado=="Working","budget fixture queues before execution");
                work(CancellationToken.None);var result=service.Status(prepared.ExportId);
                Check(result.Estado=="Error"&&result.Error.Codigo==code,"budget failure is catalogued and cannot become Ready");
                Check(!File.Exists(Path.Combine(root,"doc135-"+prepared.ExportId+".xlsx")),"budget failure deletes its partial file");
                Check(result.Correlacion==prepared.Correlacion,"budget failure retains correlation");
            };
            fail(new P.GabineteExportLimits(),repo=>repo.OnRead=()=>elapsed=120,"GAB_EXPORT_LIMIT");
            fail(new P.GabineteExportLimits(),repo=>repo.Text=new BudgetText {OnText=()=>elapsed=120},"GAB_EXPORT_LIMIT");
            fail(new P.GabineteExportLimits(64),repo=>{},"GAB_EXPORT_LIMIT");
            fail(new P.GabineteExportLimits(1024),repo=>{},"GAB_EXPORT_LIMIT");
            fail(new P.GabineteExportLimits(),repo=>repo.OnRead=()=>{throw new Exception("private SQL fixture");},"GAB_EXPORT_UNAVAILABLE");
            var clockCalls=0;var successRepo=new BudgetRepository();Action<CancellationToken> successWork=null;
            var success=new P.GabineteExportService(new Authorization(),successRepo,()=>root,action=>successWork=action,new P.GabineteExportLimits(),()=>clockCalls++==0?0:115);
            var ready=success.Prepare(General());Check(ready.Estado=="Working","near-deadline fixture queued");successWork(CancellationToken.None);
            Check(success.Status(ready.ExportId).Estado=="Ready"&&successRepo.Timeout==5,"query timeout is bounded by the remaining generation budget");
            var readyFile=Path.Combine(root,"doc135-"+ready.ExportId+".xlsx");
            using(var stream=File.OpenRead(readyFile))using(var excel=ExcelReaderFactory.CreateOpenXmlReader(stream)){
                Check(excel.Read()&&excel.Read()&&excel.GetString(0)=="FIXTURE"&&!excel.Read(),"non-seekable budget stream still produces an independently readable workbook");
            }
            var length=new FileInfo(readyFile).Length;
            var baseline=Directory.EnumerateFiles(AppDomain.CurrentDomain.BaseDirectory,"doc135-*.xlsx",SearchOption.AllDirectories).Sum(file=>new FileInfo(file).Length);
            fail(new P.GabineteExportLimits(length+1,baseline+length-1),repo=>{},"GAB_EXPORT_LIMIT");
            Check(File.Exists(readyFile)&&success.Status(ready.ExportId).Estado=="Ready","global byte exhaustion preserves an earlier complete export");
            var orphan=Path.Combine(root,"doc135-"+Guid.NewGuid().ToString("N")+".xlsx");
            var unrelated=Path.Combine(root,"doc135-not-owned.xlsx");
            try {
                File.WriteAllBytes(orphan,new byte[1024]);int queued=0;var repo=new BudgetRepository();
                var blocked=new P.GabineteExportService(new Authorization(),repo,()=>root,action=>queued++,new P.GabineteExportLimits(512,baseline+1024),()=>0);
                var rejected=blocked.Prepare(General());
                Check(rejected.Estado=="Error"&&rejected.Error.Codigo=="GAB_EXPORT_LIMIT"&&queued==0&&repo.Calls==0,"recent orphan bytes count before a job can be queued");
                Check(File.Exists(orphan),"recent orphan is retained until its expiry");
                File.SetLastWriteTimeUtc(orphan,DateTime.UtcNow.AddMinutes(-20));File.WriteAllText(unrelated,"fixture");File.SetLastWriteTimeUtc(unrelated,DateTime.UtcNow.AddMinutes(-20));
                fail(new P.GabineteExportLimits(),boundary=>boundary.OnRead=()=>{throw new Exception("fixture cleanup");},"GAB_EXPORT_UNAVAILABLE");
                Check(!File.Exists(orphan)&&File.Exists(unrelated)&&File.Exists(readyFile),"cleanup removes only expired owned files and preserves complete/recent or unrelated files");
            } finally {if(File.Exists(orphan))File.Delete(orphan);if(File.Exists(unrelated))File.Delete(unrelated);}
            var quotaBase=Directory.EnumerateFiles(AppDomain.CurrentDomain.BaseDirectory,"doc135-*.xlsx",SearchOption.AllDirectories).Sum(file=>new FileInfo(file).Length);
            var heldRepo=new BudgetRepository();Action<CancellationToken> heldWork=null;
            var heldService=new P.GabineteExportService(new Authorization(),heldRepo,()=>root,action=>heldWork=action,new P.GabineteExportLimits(512,quotaBase+1024),()=>0);
            var held=heldService.Prepare(General());Check(held.Estado=="Working","held-file fixture queued");
            var heldFile=Path.Combine(root,"doc135-"+held.ExportId+".xlsx");
            using(var heldStream=new FileStream(heldFile,FileMode.CreateNew,FileAccess.ReadWrite,FileShare.Read)) {
                heldStream.Write(new byte[1024],0,1024);heldStream.Flush();heldWork(CancellationToken.None);
                Check(heldService.Status(held.ExportId).Error.Codigo=="GAB_EXPORT_UNAVAILABLE"&&File.Exists(heldFile),"failed generation reports an error when its temporary file cannot be removed");
                var blocked=heldService.Prepare(General());Check(blocked.Error.Codigo=="GAB_EXPORT_LIMIT","undeleted file retains its quota reservation");
            }
            int recoveredQueues=0;Action<CancellationToken> recoveredWork=null;
            var recovered=new P.GabineteExportService(new Authorization(),new BudgetRepository(),()=>root,action=>{recoveredQueues++;recoveredWork=action;});
            var recoveredJob=recovered.Prepare(General());
            Check(recoveredJob.Estado=="Working"&&recoveredQueues==1&&!File.Exists(heldFile),"subsequent cleanup removes released failed file and restores capacity");
            recoveredWork(new CancellationToken(true));
            Check(recovered.Status(recoveredJob.ExportId).Error.Codigo=="GAB_EXPORT_EXPIRED","recovery fixture releases its own active slot");
            foreach(var bad in new Action[]{()=>new P.GabineteExportLimits(0),()=>new P.GabineteExportLimits(268435457),()=>new P.GabineteExportLimits(1,536870913),()=>new P.GabineteExportLimits(1,2,121)}) {
                try{bad();throw new Exception("Expected invalid budget");}catch(ArgumentOutOfRangeException){Check(true,"injected budgets cannot exceed production ceilings");}
            }
            Check(typeof(P.GabineteExportService).GetConstructors().Any(c=>c.GetParameters().Length==4),"original four-argument service constructor is preserved");
        } finally {HttpContext.Current=previous;}
    }
    private sealed class ExportWorkerRequest : System.Web.Hosting.SimpleWorkerRequest {
        private readonly string method;
        public ExportWorkerRequest(string method,string query,TextWriter output):base("/",Path.GetTempPath(),"GabineteQueryExport.ashx",query,output){this.method=method;}
        public override string GetHttpVerbName(){return method;}
    }
    private static void ExportHandlerGuards() {
        var previous=HttpContext.Current;
        try {
            var handler=new P.GabineteQueryExportHandler();Check(!handler.IsReusable,"export handler keeps its original per-request lifetime");
            foreach(var scenario in new[]{"missing-session","wrong-method","unknown-job"}) {
                var output=new StringWriter();var method=scenario=="wrong-method"?"POST":"GET";
                var context=new HttpContext(new ExportWorkerRequest(method,"id="+Guid.NewGuid().ToString("N"),output));HttpContext.Current=context;
                Check(context.Request.HttpMethod==method,"worker fixture supplies the actual HTTP method");
                if(scenario=="unknown-job") {
                    var session=new HttpSessionStateContainer("doc135-http-fixture",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false);
                    SessionStateUtility.AddHttpSessionStateToContext(context,session);context.Session["ID_USUARIO_DOCUARCHI"]=7;
                }
                handler.ProcessRequest(context);
                context.Response.Flush();
                var code=scenario=="missing-session"?"GAB_QUERY_SESSION_EXPIRED":scenario=="wrong-method"?"GAB_QUERY_INVALID":"GAB_EXPORT_EXPIRED";
                var body=Newtonsoft.Json.Linq.JObject.Parse(output.ToString());
                Check(context.Response.StatusCode==(scenario=="missing-session"?401:409),"handler maps session or rejected requests to its existing HTTP status");
                Check((string)body["Error"]["Codigo"]==code&&!string.IsNullOrEmpty((string)body["Correlacion"]),"handler returns catalogued JSON and correlation");
                Check(context.Response.ContentType.StartsWith("application/json")&&context.Response.SuppressFormsAuthenticationRedirect,"handler requests JSON without a forms-authentication redirect");
                // TrySkipIisCustomErrors requires an IIS worker; this in-memory response cannot prove that integration.
            }
        } finally {HttpContext.Current=previous;}
    }
    private static void ExportCapacity() {
        var root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"export-quota-fixtures");Directory.CreateDirectory(root);
        var auth=new Authorization{User=7001};var repo=new ExportRepository();var queued=new List<Action<CancellationToken>>();
        var service=new P.GabineteExportService(auth,repo,()=>root,work=>queued.Add(work));
        var first=service.Prepare(General());Check(first.Estado=="Working","first export reserves an available slot");
        Check(service.Prepare(General()).Error.Codigo=="GAB_EXPORT_BUSY"&&queued.Count==1,"same user cannot queue a second job");
        auth.User=7002;var second=service.Prepare(General());Check(second.Estado=="Working"&&queued.Count==2,"second authorized owner can use the second slot");
        auth.User=7003;
        Check(service.Prepare(General()).Error.Codigo=="GAB_EXPORT_BUSY"&&queued.Count==2&&repo.Calls==0,"third active export is rejected before document reads or scheduling");
        foreach(var work in queued)work(new CancellationToken(true));
        Check(repo.Calls==0&&!Directory.EnumerateFiles(root,"doc135-*.xlsx").Any(),"cancelled queued exports remove their own partial files without a query");
    }
    private static void ExportJobs() {
        var root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"export-fixtures");Directory.CreateDirectory(root);
        var auth=new Authorization();var repo=new ExportRepository();Action<CancellationToken> work=null;
        var service=new P.GabineteExportService(auth,repo,()=>root,action=>work=action);
        var prepared=service.Prepare(General());Check(prepared.Estado=="Working" && repo.Calls==0,"prepare queues detached read without reading all rows in session");
        Check(service.Prepare(General()).Error.Codigo=="GAB_EXPORT_BUSY","one active job per user");
        work(CancellationToken.None);Check(repo.Calls==3,"export uses bounded 1000 row blocks");
        var http=new HttpContext(new HttpRequest("","http://localhost/",""),new HttpResponse(new StringWriter()));
        var session=new HttpSessionStateContainer("doc135-fixture",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false);
        SessionStateUtility.AddHttpSessionStateToContext(http,session);http.Session["ID_USUARIO_DOCUARCHI"]=7;HttpContext.Current=http;
        try {
            var complete=service.Status(prepared.ExportId);Check(complete.Estado=="Ready" && complete.Filas==2100 && complete.Correlacion==prepared.Correlacion,"complete job has stable correlation and count");
            Check(File.Exists(Path.Combine(root,"doc135-"+prepared.ExportId+".xlsx")),"download exists only after complete generation");
            http.Session["ID_USUARIO_DOCUARCHI"]=8;Check(service.Status(prepared.ExportId).Error.Codigo=="GAB_EXPORT_EXPIRED","other user cannot inspect job");
            http.Session["ID_USUARIO_DOCUARCHI"]=7;auth.DenyExport=true;Invalid(()=>service.Download(prepared.ExportId,http),"GAB_QUERY_FORBIDDEN");auth.DenyExport=false;
            Check(service.Status("../other").Error.Codigo=="GAB_EXPORT_EXPIRED","path traversal never becomes a file lookup");
            var cancelled=service.Prepare(General());work(new CancellationToken(true));
            Check(service.Status(cancelled.ExportId).Estado=="Error" && !File.Exists(Path.Combine(root,"doc135-"+cancelled.ExportId+".xlsx")),"cancelled work never publishes partial workbook");
        } finally {HttpContext.Current=null;}
    }

    private sealed class ReadWorkerRequest : System.Web.Hosting.SimpleWorkerRequest {
        readonly string method,contentType;readonly byte[] body;
        public ReadWorkerRequest(string method,string contentType,string body,string operation,TextWriter output):base("/",Path.GetTempPath(),"GabineteQueryRead.ashx","operation="+operation,output){this.method=method;this.contentType=contentType;this.body=System.Text.Encoding.UTF8.GetBytes(body);}
        public override string GetHttpVerbName(){return method;}
        public override string GetKnownRequestHeader(int index){return index==HttpWorkerRequest.HeaderContentType?contentType:index==HttpWorkerRequest.HeaderContentLength?body.Length.ToString(CultureInfo.InvariantCulture):base.GetKnownRequestHeader(index);}
        public override byte[] GetPreloadedEntityBody(){return body;}
        public override int GetTotalEntityBodyLength(){return body.Length;}
        public override bool IsEntireEntityBodyIsPreloaded(){return true;}
    }
    private static void ReadHandlerGuards(){
        var previous=HttpContext.Current;
        try{
            var auth=new Authorization();var repo=new Repository{AvailableRows=1,DateValue=new DateTime(2026,12,18)};
            var service=new P.GabineteQueryService(auth,repo);var handler=new P.GabineteQueryReadHandler(service);
            Check(handler is IReadOnlySessionState&&!handler.IsReusable,"read handler requests read-only session and no shared request state");
            foreach(var scenario in new[]{"query","suggestions","invalid-json","foreign-cabinet","hidden-field","wrong-method","wrong-content","mutation","oversize","no-session"}){
                var request=General("FIXTURE");request.CampoTexto="RAZONSOCIAL";
                if(scenario=="foreign-cabinet")request.IdGabinete=2;
                if(scenario=="hidden-field")request.CampoTexto="DBT";
                string operation=scenario=="suggestions"?"suggestions":scenario=="mutation"?"delete":"query";
                string body=scenario=="invalid-json"?"{private":"{\"request\":"+Newtonsoft.Json.JsonConvert.SerializeObject(request)+"}";
                if(scenario=="oversize")body=new string(' ',1048577);
                var output=new StringWriter();var http=new HttpContext(new ReadWorkerRequest(scenario=="wrong-method"?"GET":"POST",scenario=="wrong-content"?"text/plain":"application/json; charset=utf-8",body,operation,output));HttpContext.Current=http;
                var session=new HttpSessionStateContainer("readonly-fixture",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,true);
                SessionStateUtility.AddHttpSessionStateToContext(http,session);http.Session["sentinel"]="preserved";
                int count=http.Session.Count,reads=repo.Calls;
                if(scenario=="no-session"){SessionStateUtility.RemoveHttpSessionStateFromContext(http);new P.GabineteQueryReadHandler().ProcessRequest(http);}else handler.ProcessRequest(http);
                http.Response.Flush();var raw=output.ToString();var envelope=Newtonsoft.Json.JsonConvert.DeserializeObject<Newtonsoft.Json.Linq.JObject>(raw,new Newtonsoft.Json.JsonSerializerSettings{DateParseHandling=Newtonsoft.Json.DateParseHandling.None});var d=envelope["d"];
                Check(d!=null&&!raw.Contains("private"),"read envelope and private error boundary: "+scenario);
                if(scenario=="query"||scenario=="suggestions"){
                    Check((string)d["Estado"]=="Ready"&&d["Error"].Type==Newtonsoft.Json.Linq.JTokenType.Null,"same productive service DTO returned: "+scenario);
                    if(scenario=="query"){Check(raw.Contains("/Date("),"read transport preserves Microsoft JSON dates");Check((string)d["Fechas"]["1"]["FECHA"]["Valor"]=="2026-12-18T00:00:00","read transport adds canonical display without changing raw dates");}
                }else{
                    string expected=scenario=="foreign-cabinet"?"GAB_QUERY_FORBIDDEN":scenario=="no-session"?"GAB_QUERY_SESSION_EXPIRED":"GAB_QUERY_INVALID";
                    Check((string)d["Estado"]=="Error"&&(string)d["Error"]["Codigo"]==expected&&repo.Calls==reads,"invalid action/input/identity cannot reach document reads: "+scenario);
                }
                Check(http.Response.StatusCode==(scenario=="wrong-method"?405:scenario=="wrong-content"?415:200),"read HTTP contract remains explicit: "+scenario);
                if(scenario!="no-session")Check(http.Session.IsReadOnly&&http.Session.Count==count&&(string)http.Session["sentinel"]=="preserved","read handler leaves session contents unchanged: "+scenario);
            }
        }finally{HttpContext.Current=previous;}
    }

    private sealed class DateAuthorization : P.GabineteQueryAuthorizationAdapter {
        public override P.GabineteQueryContext Resolve(int id,string action) {
            var columns=new[]{new P.GabineteQueryColumn("ID","int",false,false,true,true),new P.GabineteQueryColumn("DBT","int",false,false,true,true),new P.GabineteQueryColumn("DIA","date",true),new P.GabineteQueryColumn("ACTUALIZADO","datetime",true),new P.GabineteQueryColumn("EVENTO","timestamp",true),new P.GabineteQueryColumn("TEXTO","varchar",true),new P.GabineteQueryColumn("OCULTA","date",false,true,true,false)};
            return new P.GabineteQueryContext(7,1,"fixture_gabinete",columns,columns.Where(c=>c.Projected).Select(c=>new P.class_campos_table_bostra_table{field=c.Name,title=c.Name,visible=true,viisble_sql=1}).ToList());
        }
    }
    private sealed class DateRepository : P.GabineteQueryRepository {
        public Dictionary<string,object> Row;
        public DateRepository():base(()=>{throw new Exception("No connection for date projection");}){}
        public override List<Dictionary<string,object>> Read(P.GabineteQueryPlan plan,int maximumRows){return new List<Dictionary<string,object>>{Row};}
    }
    private static void DatePresentation() {
        foreach(var kind in new[]{DateTimeKind.Unspecified,DateTimeKind.Local,DateTimeKind.Utc}) {
            var day=new DateTime(2024,2,29,0,0,0,kind);var instant=new DateTime(2026,12,18,0,15,1,kind).AddTicks(1234560);
            var row=new Dictionary<string,object>{{"ID",7},{"DBT",0},{"DIA",day},{"ACTUALIZADO",instant},{"EVENTO",new DateTime(2026,12,17,23,59,59,kind)},{"TEXTO","2026-12-18"},{"OCULTA",day}};
            var repository=new DateRepository{Row=row};var service=new P.GabineteQueryService(new DateAuthorization(),repository);var response=service.Query(General("2026"));
            Check(response.Estado=="Ready"&&response.Error==null,"typed date query succeeds "+kind);
            var display=response.Fechas["7"];Check(display["DIA"].Tipo=="date"&&display["DIA"].Valor=="2024-02-29","DATE calendar preserved "+kind);
            Check(display["ACTUALIZADO"].Valor=="2026-12-18T00:15:01.123456","datetime wall clock and fraction preserved "+kind);
            Check(display["EVENTO"].Tipo=="timestamp"&&display["EVENTO"].Valor=="2026-12-17T23:59:59","timestamp uses returned SQL session calendar");
            Check(!display.ContainsKey("TEXTO")&&!display.ContainsKey("OCULTA"),"only projected physical date types get presentation");
            Check(Object.ReferenceEquals(response.Filas[0],row)&&(DateTime)row["DIA"]==day&&(DateTime)row["ACTUALIZADO"]==instant,"raw provider rows preserved");
            row["DIA"]=new MySql.Data.Types.MySqlDateTime(day);row["ACTUALIZADO"]=new MySql.Data.Types.MySqlDateTime(instant);response=service.Query(General("2026"));
            Check(response.Fechas["7"]["DIA"].Valor=="2024-02-29","valid native provider DATE preserved");Check(response.Fechas["7"]["ACTUALIZADO"].Valor=="2026-12-18T00:15:01","native constructor calendar preserved without inventing discarded fractions");
            foreach(var value in new object[]{null,DBNull.Value,DateTime.MinValue,default(MySql.Data.Types.MySqlDateTime),"0000-00-00"}) {
                row["DIA"]=value;response=service.Query(General("2026"));Check(response.Estado=="Ready","invalid/empty provider date does not crash projection");
                Check(response.Fechas["7"]["DIA"].Valor==(value==null||value==DBNull.Value?null:""),"missing differs from invalid native date");
                Check(Object.ReferenceEquals(row["DIA"],value),"invalid/null raw value not rewritten");
            }
        }
    }

    private static void PrefixSuggestions() {
        var b=new P.GabineteQuerySqlBuilder();var context=CoverContext();
        foreach(var mode in new[]{"Prefijo","Exacto","Contiene"}) {
            var r=General("NIÑO %_! O'BRIEN");r.CampoTexto="RAZONSOCIAL";r.ModoTexto=mode;
            var p=b.BuildSuggestions(r,context);
            var where=p.CommandText.Split(new[]{" WHERE "},StringSplitOptions.None)[1].Split(new[]{" ORDER BY "},StringSplitOptions.None)[0];
            Check(where.Contains("`RAZONSOCIAL` "+(mode=="Exacto"?"=":"LIKE"))&&!where.Contains("CAST("),"text suggestion mode keeps predicate on column "+mode);
            Check(!p.CommandText.Contains(r.Termino)&&p.CommandText.Contains("`DBT` <= 1 AND")&&p.CommandText.EndsWith("LIMIT 15"),"suggestion parameters/DBT/limit "+mode);
            Check(p.Parameters[0].Value.Equals(mode=="Exacto"?r.Termino:mode=="Prefijo"?"NIÑO !%!_!! O'BRIEN%":"%NIÑO !%!_!! O'BRIEN%"),"suggestion literal mode "+mode);
        }
        var legacy=General("NEEDLE");legacy.CampoTexto="RAZONSOCIAL";
        Check(b.BuildSuggestions(legacy,CoverContext(true,false)).CommandText.Contains("AND CAST(`RAZONSOCIAL` AS CHAR) LIKE"),"legacy incompatible collation remains compatible");
        legacy.ModoTexto="DROP";Invalid(()=>b.BuildSuggestions(legacy,context));
        legacy.ModoTexto="Prefijo";legacy.CampoTexto="DBT";Invalid(()=>b.BuildSuggestions(legacy,context));
        foreach(var item in new[]{Tuple.Create("int","int(11)",-2147483648L,2147483647L),Tuple.Create("int","int(10) unsigned",0L,4294967295L),Tuple.Create("smallint","smallint(6)",-32768L,32767L)}) {
            var columns=new[]{new P.GabineteQueryColumn("ID","int",false),new P.GabineteQueryColumn("DBT","int",false),new P.GabineteQueryColumn("MATRICULA",item.Item1,true,true,true,true,0,false,item.Item2)};
            var ctx=new P.GabineteQueryContext(7,1,"fixture_prefix",columns,new List<P.class_campos_table_bostra_table>());
            var samples=new[]{item.Item3,item.Item4,-12345L,-1234L,0L,1L,12L,1234L,12340L,12349L,9913L,99130L,991399L,2147483647L,4294967295L}.Where(v=>v>=item.Item3&&v<=item.Item4).Distinct().ToArray();
            foreach(var term in new[]{"1234","9913","0000","-123","2147483647","4294967295","4294967296","9999999999999999999999"}) {
                var r=General(term);r.CampoTexto="MATRICULA";r.ModoTexto="Prefijo";var p=b.BuildSuggestions(r,ctx);
                Check(!p.CommandText.Contains(" LIKE ")&&p.Parameters.All(v=>v.MySqlDbType==MySqlDbType.Int64),"autocomplete reuses integer ranges "+item.Item2+"/"+term);
                var condition=p.CommandText.Split(new[]{" WHERE "},StringSplitOptions.None)[1].Split(new[]{" ORDER BY "},StringSplitOptions.None)[0].Replace("`DBT` <= 1","True");
                using(var evaluator=new System.Data.DataTable()) foreach(var value in samples) {
                    var expression=System.Text.RegularExpressions.Regex.Replace(condition,@"`MATRICULA` (>=|<=|=) (@q\d+)",m=>{
                        var bound=Convert.ToInt64(p.Parameters.Single(q=>q.ParameterName==m.Groups[2].Value).Value,CultureInfo.InvariantCulture);
                        return (m.Groups[1].Value==">="?value>=bound:m.Groups[1].Value=="<="?value<=bound:value==bound)?"True":"False";
                    });
                    Check(Convert.ToBoolean(evaluator.Compute(expression,""),CultureInfo.InvariantCulture)==value.ToString(CultureInfo.InvariantCulture).StartsWith(term,StringComparison.Ordinal),"autocomplete range parity "+item.Item2+"/"+term+"/"+value);
                }
            }
        }
        foreach(var raw in new[]{"int(11) unsigned zerofill","bigint(20)",""}) {
            var ctx=new P.GabineteQueryContext(7,1,"fixture_prefix",new[]{new P.GabineteQueryColumn("ID","int",false),new P.GabineteQueryColumn("DBT","int",false),new P.GabineteQueryColumn("MATRICULA",raw.StartsWith("bigint")?"bigint":"int",true,true,true,true,0,false,raw)},new List<P.class_campos_table_bostra_table>());
            var r=General("0001");r.CampoTexto="MATRICULA";r.ModoTexto="Prefijo";
            Check(b.BuildSuggestions(r,ctx).CommandText.Contains("CAST(`MATRICULA` AS CHAR) LIKE"),"unproved numeric representations retain literal prefix "+raw);
        }
        foreach(var term in new[]{"１２３４","123%_!"}) {
            var r=General(term);r.CampoTexto="MATRICULA";r.ModoTexto="Prefijo";var fallback=b.BuildNumericSuggestions(r,context,"MATRICULA");
            Check(fallback.Parameters.First().Value.Equals(term.Replace("!","!!").Replace("%","!%").Replace("_","!_")+"%"),"noncanonical prefix retains requested mode "+term);
        }
        var auth=new CoverAuthorization();var repo=new CoverRepository();var service=new P.GabineteQueryService(auth,repo,()=>0);
        var request=General("9913");request.CampoTexto="MATRICULA";request.ModoTexto="Prefijo";
        var response=service.Suggestions(request);
        Check(response.Estado=="Ready"&&repo.Plans.Count==1&&!repo.Plans[0].CommandText.Contains(" LIKE "),"service prefix uses one range plan instead of covering contains");
        request.IdGabinete=2;repo.Plans.Clear();Check(service.Suggestions(request).Error.Codigo=="GAB_QUERY_FORBIDDEN"&&repo.Plans.Count==0,"prefix authorization before SQL");
    }

    public static int Main(string[] args) {
        if(GabineteQueryDiagnosticsBehaviorTests.Child(args))return 0;
        try { assertions+=GabineteQueryDiagnosticsBehaviorTests.Run();Queries();DatePresentation();IntegerPrefixPlans();PrefixSuggestions();CoveringQueries();ReadHandlerGuards();IndexPlans();IndexEndpointGuards();Cursors();Services();AuthorizationBoundaries();RepositoryBoundaries();Workbook();ExportJobs();WorkbookParts();ExportBudgets();ExportLastReadCancellation();ExportHandlerGuards();ExportCapacity();Console.WriteLine("DOC135_BEHAVIOR_PASS assertions="+assertions);return 0; }
        catch(Exception ex) { Console.Error.WriteLine(ex);return 1; }
    }
}
