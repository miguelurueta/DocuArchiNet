using System;
using System.Data;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;

public static partial class ImportacionCarpetasBehaviorTests {
    static void NombreSchemaCases(){
        foreach(var file in new[]{"doc130-schema.sql","doc130-schema-manual.sql"})NombreSchemaFileCases(file);
    }
    static void NombreSchemaFileCases(string file,string contract="Nombre"){
        var tables=new DataTable();foreach(var c in new[]{"TABLE_NAME","ENGINE","TABLE_COLLATION"})tables.Columns.Add(c);
        var columns=new DataTable();foreach(var c in new[]{"TABLE_NAME","COLUMN_NAME","COLUMN_TYPE","IS_NULLABLE","CHARACTER_SET_NAME","COLLATION_NAME"})columns.Columns.Add(c);
        var indexes=new DataTable();foreach(var c in new[]{"TABLE_NAME","INDEX_NAME","NON_UNIQUE","SEQ_IN_INDEX","COLUMN_NAME"})indexes.Columns.Add(c);
        var references=new DataTable();foreach(var c in new[]{"TABLE_NAME","CONSTRAINT_NAME","COLUMN_NAME","REFERENCED_TABLE_NAME","REFERENCED_COLUMN_NAME","ORDINAL_POSITION","UPDATE_RULE","DELETE_RULE"})references.Columns.Add(c);
        // Derivar la definición del SQL entregado; no copiar el catálogo del validador.
        var sql=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,file));
        foreach(Match table in Regex.Matches(sql,@"CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\) ENGINE")){
            var name=table.Groups[1].Value;tables.Rows.Add(name,"InnoDB","ascii_bin");
            foreach(var line in table.Groups[2].Value.Split('\n').Select(s=>s.Trim().TrimEnd(','))){
                var column=Regex.Match(line,@"^(\w+) (INT UNSIGNED|VARCHAR\(\d+\)|BINARY\(\d+\)|LONGTEXT|DATETIME) (?:CHARACTER SET ascii COLLATE ascii_bin )?NOT NULL");
                if(column.Success){var type=column.Groups[2].Value.ToLowerInvariant();var text=type=="longtext"||type.StartsWith("varchar");columns.Rows.Add(name,column.Groups[1].Value,type,"NO",text?"ascii":"",text?"ascii_bin":"");continue;}
                var index=Regex.Match(line,@"^(PRIMARY KEY|UNIQUE KEY|KEY)(?: (\w+))? \(([^)]+)\)");
                if(index.Success){var cols=index.Groups[3].Value.Split(',');for(int n=0;n<cols.Length;n++)indexes.Rows.Add(name,index.Groups[1].Value=="PRIMARY KEY"?"PRIMARY":index.Groups[2].Value,index.Groups[1].Value=="KEY"?"1":"0",(n+1).ToString(),cols[n]);continue;}
                var fk=Regex.Match(line,@"^CONSTRAINT (\w+) FOREIGN KEY \(([^)]+)\) REFERENCES (\w+)\(([^)]+)\) ON DELETE (\w+) ON UPDATE (\w+)");
                if(fk.Success){var from=fk.Groups[2].Value.Split(',');var to=fk.Groups[4].Value.Split(',');for(int n=0;n<from.Length;n++)references.Rows.Add(name,fk.Groups[1].Value,from[n],fk.Groups[3].Value,to[n],(n+1).ToString(),fk.Groups[6].Value,fk.Groups[5].Value);}
            }
        }
        var baseline=new[]{tables,columns,indexes,references};
        Func<DataTable[],bool> valid=data=>(bool)RepositoryHelper("ValidarEsquema"+contract,data.Cast<object>().ToArray());
        Check(valid(baseline),"DOC130 delivered DDL fails its capability contract");
        // Derivar las dos lecturas del mismo DDL, no del catálogo del producto.
        var keys=references.Copy();keys.Columns.Remove("UPDATE_RULE");keys.Columns.Remove("DELETE_RULE");keys.Columns.Add("CONSTRAINT_SCHEMA");foreach(DataRow row in keys.Rows)row["CONSTRAINT_SCHEMA"]="fixture";
        var rules=new DataTable();foreach(var field in new[]{"TABLE_NAME","CONSTRAINT_NAME","CONSTRAINT_SCHEMA","UPDATE_RULE","DELETE_RULE"})rules.Columns.Add(field);
        foreach(var group in references.Rows.Cast<DataRow>().GroupBy(row=>(string)row["TABLE_NAME"]+"\0"+(string)row["CONSTRAINT_NAME"])){
            var first=group.First();rules.Rows.Add(first["TABLE_NAME"],first["CONSTRAINT_NAME"],"fixture",first["UPDATE_RULE"],first["DELETE_RULE"]);
        }
        Func<DataTable,DataTable,DataTable> join=(k,r)=>(DataTable)RepositoryHelper("ComponerRelacionesCorreccion",k,r);
        Func<DataTable,string> canonical=t=>String.Join("\n",t.Rows.Cast<DataRow>().Select(row=>String.Join("|",t.Columns.Cast<DataColumn>().Select(col=>Convert.ToString(row[col],System.Globalization.CultureInfo.InvariantCulture)))).OrderBy(s=>s,StringComparer.Ordinal));
        var joined=join(keys,rules);Check(canonical(joined)==canonical(references)&&valid(new[]{tables,columns,indexes,joined}),"split metadata changed delivered schema");
        var typedKeys=keys.Copy();typedKeys.Columns.Remove("ORDINAL_POSITION");typedKeys.Columns.Add("ORDINAL_POSITION",typeof(ulong));for(int n=0;n<typedKeys.Rows.Count;n++)typedKeys.Rows[n]["ORDINAL_POSITION"]=Convert.ToUInt64(keys.Rows[n]["ORDINAL_POSITION"]);
        var typedJoin=join(typedKeys,rules);Check(typedJoin.Columns["ORDINAL_POSITION"].DataType==typeof(ulong)&&canonical(typedJoin)==canonical(references)&&valid(new[]{tables,columns,indexes,typedJoin}),"numeric metadata ordinal changed");
        var brokenKeys=keys.Copy();brokenKeys.Rows.RemoveAt(0);Check(!valid(new[]{tables,columns,indexes,join(brokenKeys,rules)}),"missing key accepted");
        var brokenRules=rules.Copy();brokenRules.Rows.RemoveAt(0);Check(!valid(new[]{tables,columns,indexes,join(keys,brokenRules)}),"missing rule accepted");
        var duplicate=rules.Copy();duplicate.ImportRow(rules.Rows[0]);Check(!valid(new[]{tables,columns,indexes,join(keys,duplicate)}),"duplicate rule silently deduplicated");
        var wrongSchema=rules.Copy();foreach(DataRow row in wrongSchema.Rows)row["CONSTRAINT_SCHEMA"]="other";Check(join(keys,wrongSchema).Rows.Count==0,"foreign schema joined");
        var wrongTable=rules.Copy();foreach(DataRow row in wrongTable.Rows)row["TABLE_NAME"]="other";Check(join(keys,wrongTable).Rows.Count==0,"foreign table joined");
        var nullKeys=keys.Copy();var nullRules=rules.Copy();foreach(DataRow row in nullKeys.Rows)row["CONSTRAINT_SCHEMA"]=DBNull.Value;foreach(DataRow row in nullRules.Rows)row["CONSTRAINT_SCHEMA"]=DBNull.Value;Check(join(nullKeys,nullRules).Rows.Count==0,"NULL identities joined unlike SQL");
        var missingColumn=keys.Copy();missingColumn.Columns.Remove("CONSTRAINT_SCHEMA");Check(join(missingColumn,rules)==null&&join(null,rules)==null&&join(keys,null)==null,"incomplete metadata accepted");
        var changed=rules.Copy();changed.Rows[0]["DELETE_RULE"]="CASCADE";Check(!valid(new[]{tables,columns,indexes,join(keys,changed)}),"incompatible rule accepted after split");
        joined.Rows[0]["UPDATE_RULE"]="CASCADE";Check((string)rules.Rows[0]["UPDATE_RULE"]=="RESTRICT","join aliases metadata source");
        Console.WriteLine("DOC132 split metadata ("+file+"): 11 composition cases passed; no cache or SQL executed");
        var mutations=new Action<DataTable[]>[]{
            x=>x[0].Rows.RemoveAt(0),x=>x[0].Rows[0]["ENGINE"]="MyISAM",
            x=>x[1].Rows[0]["COLUMN_TYPE"]="int",x=>x[1].Rows[0]["IS_NULLABLE"]="YES",
            x=>x[1].Rows.Cast<DataRow>().First(r=>(string)r["COLUMN_NAME"]=="datos_doc")["CHARACTER_SET_NAME"]="latin1",
            x=>x[2].Rows.RemoveAt(0),x=>x[2].Rows.Cast<DataRow>().First(r=>(string)r["INDEX_NAME"]==(contract=="Nombre"?"uq_nombre_clave":"uq_indice_clave"))["NON_UNIQUE"]="1",
            x=>x[3].Rows.RemoveAt(0),x=>x[3].Rows[0]["DELETE_RULE"]="CASCADE"
        };
        foreach(var mutate in mutations){var copy=baseline.Select(t=>t.Copy()).ToArray();mutate(copy);Check(!valid(copy),"DOC130 partial or incompatible schema accepted");}
        Console.WriteLine("DOC130 schema contract ("+file+"): SQL definition plus 9 incompatible/partial states passed; no DDL executed");
    }
}
