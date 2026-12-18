using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text.RegularExpressions;
using MySql.Data.MySqlClient;
using P=GestionDocumental_Docuarchi.net;

// Opt-in integration probe: connection arrives only via stdin; SELECT/SHOW only.
// Run against an explicitly authorized loopback database, never from CI by default.
class Doc135MetadataReadTests {
 static int checks;
 static void Check(bool value){checks++;if(!value)throw new Exception("METADATA_ORACLE_MISMATCH");}
 static int Main(){
  try{
   var settings=new MySqlConnectionStringBuilder(Console.In.ReadLine());
   Check(settings.Server=="localhost"||settings.Server=="127.0.0.1"||settings.Server=="::1");
   Func<MySqlConnection> open=()=>{var c=new MySqlConnection(settings.ConnectionString);c.Open();return c;};
   var repository=new P.GabineteQueryRepository(open);
   var timer=Stopwatch.StartNew();var actual=repository.ReadPhysicalColumns("mercantil");timer.Stop();
   long elapsed=timer.ElapsedMilliseconds;
   var indexed=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
   using(var connection=open()){
    using(var command=new MySqlCommand("SHOW INDEX FROM mercantil",connection)){
     command.CommandTimeout=10;
     using(var reader=command.ExecuteReader())while(reader.Read())
      if(Convert.ToInt32(reader["Seq_in_index"])==1&&reader["Sub_part"]==DBNull.Value&&String.Equals(Convert.ToString(reader["Index_type"]),"BTREE",StringComparison.OrdinalIgnoreCase))indexed.Add(Convert.ToString(reader["Column_name"]));
    }
    int count=0;
    using(var command=new MySqlCommand("SHOW FULL COLUMNS FROM mercantil",connection)){
     command.CommandTimeout=10;
     using(var reader=command.ExecuteReader())while(reader.Read()){
      count++;var name=Convert.ToString(reader["Field"]);Check(actual.ContainsKey(name));var column=actual[name];
      var rawType=Convert.ToString(reader["Type"]);
      Check(column.PhysicalColumnType==rawType);
      Check(column.DataType==Regex.Match(rawType,"^[a-z]+").Value);
      Check(column.Nullable==(Convert.ToString(reader["Null"])=="YES"));
      Check(column.HasFullLeadingIndex==indexed.Contains(name));
      if(rawType.StartsWith("varchar(")||rawType.StartsWith("char("))Check(column.MaximumLength==Int64.Parse(Regex.Match(rawType,@"\((\d+)\)").Groups[1].Value));
     }
    }
    Check(count>0&&actual.Count==count);
   }
   // Repeating must not retain a connection or return stale/different metadata.
   var again=repository.ReadPhysicalColumns("mercantil");Check(again.Count==actual.Count);
   foreach(var pair in actual){Check(again[pair.Key].HasFullLeadingIndex==pair.Value.HasFullLeadingIndex);Check(again[pair.Key].PhysicalColumnType==pair.Value.PhysicalColumnType);}
   Console.WriteLine("DOC135_METADATA_PASS assertions="+checks+" columns="+actual.Count+" elapsedMs="+elapsed);return 0;
  }catch(Exception error){Console.WriteLine("DOC135_METADATA_FAILED type="+error.GetType().Name);return 1;}
 }
}
