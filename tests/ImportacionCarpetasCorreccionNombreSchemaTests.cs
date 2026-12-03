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
