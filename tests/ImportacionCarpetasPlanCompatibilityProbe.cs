using System;
using System.Collections.Generic;
using System.IO;
using System.Data;
using System.Globalization;
using System.Linq;
using System.Reflection;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using GestionDocumental_Docuarchi.net;

// Runs in separate processes against the compiled compatible and producer DLLs.
// Offline documents only: no connection, WebForms session or business writer.
public static class ImportacionCarpetasPlanCompatibilityProbe {
    sealed class Bundle {
        public string Legacy,LegacyHash,PreparacionId,PlanHash;
        public PlanImportacionCarpetas Header;
        public List<FragmentoPlanImportacion> Fragments;
    }
    static PlanImportacionCarpetas Plan(ushort schema,int count){
        var p=new PlanImportacionCarpetas {EsquemaDoc=schema,PlanId="12",PreparacionId=schema==2?"77":null,Estado="REVISABLE",Revision=1,Manifiesto=new ManifiestoImportacionCarpetas(),Resultado=new ResultadoPreparacionImportacion(),
            CreadoUtc="2026-11-17T12:00:00Z",ExpiraUtc="2026-11-17T13:00:00Z",
            Contexto=new ContextoImportacionCarpetas{UsuarioRef="1",AmbitoRef="2",NivelRef="3",RutaCanonica="SYNTHETIC",SelloDestino="SYNTHETIC",PuedeImportar=true},
            Snapshot=new SnapshotPerfilImportacionOperativa{PerfilId="4",VersionId="5",Huella=new string('a',64),Configuracion=new ConfiguracionPerfilImportacion()}};
        p.Manifiesto.Raices.Add(new RaizManifiestoImportacion{SeleccionId="s1",IdCliente="r1",Nombre="Synthetic"});
        for(int i=0;i<count;i++){
            p.Manifiesto.Archivos.Add(new ArchivoManifiestoImportacion{IdCliente="a"+i,RaizIdCliente="r1",Nombre=i+".pdf",RutaRelativa="Synthetic/"+i+".pdf",Bytes="677",UltimaModificacionLocal="1234"});
            p.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="ARCHIVO",RaizIdCliente="r1",ArchivoIdCliente="a"+i,
                Valores=new List<ValorReglaPerfilImportacion>{new ValorReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="9",Valor=new string('\u00f1',200),TipoValor="TEXTO"}}});
        }
        p.Resultado.UnidadesElegibles.Add("r1");p.Resultado.PuedeConfirmar=true;return p;
    }
    static void StoredPlan(string input){
        if(new FileInfo(input).Length>8*1024*1024)throw new Exception();
        var b=JObject.Parse(File.ReadAllText(input));var row=(JObject)b["row"];
        var table=new DataTable();
        foreach(var name in new[]{"plan_id","ambito_ref","usuario_ref","nivel_ref","version_id","estado","revision","esquema_doc","contexto_doc","config_doc","manifiesto_doc","resultado_doc","plan_hash","creado_utc","expira_utc"})table.Columns.Add(name,typeof(object));
        var r=table.NewRow();
        foreach(var name in new[]{"estado","revision","esquema_doc","contexto_doc","config_doc","manifiesto_doc","resultado_doc"})r[name]=(string)row[name];
        r["plan_id"]=(string)b["planId"];r["usuario_ref"]=(string)b["identity"]["userRef"];r["ambito_ref"]=(string)b["identity"]["ambitoRef"];
        r["nivel_ref"]=(string)b["profile"]["nivelRef"];r["version_id"]=(string)b["profile"]["versionId"];
        var hash=((string)row["huella"]).ToLowerInvariant();
        if(hash!=(string)b["expectedHash"]||hash.Length!=64)throw new Exception();
        r["plan_hash"]=Enumerable.Range(0,32).Select(i=>Convert.ToByte(hash.Substring(i*2,2),16)).ToArray();
        foreach(var name in new[]{"creado_utc","expira_utc"})r[name]=DateTime.Parse((string)row[name],CultureInfo.InvariantCulture,DateTimeStyles.AdjustToUniversal|DateTimeStyles.AssumeUniversal);
        table.Rows.Add(r);
        var repository=typeof(MySqlImportacionCarpetasRepository);PlanImportacionCarpetas plan;
        using(var reader=table.CreateDataReader()){
            reader.Read();plan=(PlanImportacionCarpetas)repository.GetMethod("LeerPlan",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{reader});
        }
        // Compare the original canonical documents before the production reader
        // normalizes the historical ordering of schema2 rules in memory.
        if(PerfilImportacionJson.Escribir(plan.Contexto)!=(string)row["contexto_doc"]||PerfilImportacionJson.Escribir(plan.Snapshot)!=(string)row["config_doc"])throw new Exception();
        if(plan.Snapshot.Reglas.Any(rule=>rule.FuenteTipo=="IMPORTACION"))throw new Exception();
        var fragments=new List<FragmentoPlanImportacion>();
        foreach(var f in (JArray)b["fragments"])fragments.Add(new FragmentoPlanImportacion{Tipo=(string)f["tipo"],Numero=(uint)f["numero"],Contenido=(string)f["contenido_doc"],Huella=((string)f["huella"]).ToLowerInvariant()});
        if(plan.EsquemaDoc==2){
            foreach(var pair in new[]{new[]{"ReferenciaManifiestoSegmentado","manifiesto_doc"},new[]{"ReferenciaResultadoSegmentado","resultado_doc"}}){
                var reference=typeof(PlanImportacionCarpetas).GetProperty(pair[0],BindingFlags.Instance|BindingFlags.NonPublic).GetValue(plan,null);
                if(PerfilImportacionJson.Escribir(reference)!=(string)row[pair[1]])throw new Exception();
            }
            repository.GetMethod("ReconstruirPlanSegmentadoPersistido",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{plan,fragments});
            var returned=PlanSegmentadoImportacionJson.Fragmentar(plan);
            if(returned.Count!=fragments.Count||returned.Any(f=>!fragments.Any(old=>old.Tipo==f.Tipo&&old.Numero==f.Numero&&old.Contenido==f.Contenido&&old.Huella==f.Huella)))throw new Exception();
        }else if(fragments.Count!=0||PerfilImportacionJson.Escribir(plan.Manifiesto)!=(string)row["manifiesto_doc"]||PerfilImportacionJson.Escribir(plan.Resultado)!=(string)row["resultado_doc"])throw new Exception();
        if(plan.Manifiesto.Raices.Any(root=>{var date=JObject.FromObject(root)["FechaInicialImportacion"];return date!=null&&date.Type!=JTokenType.Null;}))throw new Exception();
        var clone=PlanSegmentadoImportacionJson.ClonarCompatible(plan);
        var calculated=PlanSegmentadoImportacionJson.Hexadecimal(plan.EsquemaDoc==2?PlanSegmentadoImportacionJson.HuellaPlan(clone):PerfilImportacionJson.HuellaPlan(clone));
        if(calculated!=hash)throw new Exception();
        Console.WriteLine("PASS_OFFLINE_STORED_PLAN schema="+plan.EsquemaDoc+" hash="+hash+" roots="+plan.Manifiesto.Raices.Count+" files="+plan.Manifiesto.Archivos.Count);
    }
    static void StoredSelfTest(string folder){
        foreach(ushort schema in new ushort[]{1,2}){
            var p=Plan(schema,2);
            p.Snapshot.Reglas.Add(new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="1",FuenteTipo="CONSTANTE",ValorConstante="A"});
            p.Snapshot.Reglas.Add(new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="2",FuenteTipo="CONSTANTE",ValorConstante="B"});
            var hash=PlanSegmentadoImportacionJson.Hexadecimal(schema==2?PlanSegmentadoImportacionJson.HuellaPlan(p):PerfilImportacionJson.HuellaPlan(p));
            if(schema==2)p.Snapshot.Reglas.Reverse(); // Historical storage order; production normalizes it in memory.
            var fragments=schema==2?PlanSegmentadoImportacionJson.Fragmentar(p):new List<FragmentoPlanImportacion>();
            var row=new JObject{{"esquema_doc",schema},{"estado",p.Estado},{"revision",p.Revision},{"huella",hash},{"contexto_doc",PerfilImportacionJson.Escribir(p.Contexto)},{"config_doc",PerfilImportacionJson.Escribir(p.Snapshot)},{"creado_utc",p.CreadoUtc},{"expira_utc",p.ExpiraUtc},
                {"manifiesto_doc",schema==2?PerfilImportacionJson.Escribir(new ReferenciaPlanSegmentadoImportacion{Esquema=2,PreparacionId=p.PreparacionId,Huella=hash,Cantidad=3}):PerfilImportacionJson.Escribir(p.Manifiesto)},
                {"resultado_doc",schema==2?PerfilImportacionJson.Escribir(new ReferenciaPlanSegmentadoImportacion{Esquema=2,PreparacionId=p.PreparacionId,Huella=hash,Cantidad=4}):PerfilImportacionJson.Escribir(p.Resultado)}};
            var b=new JObject{{"planId",p.PlanId},{"expectedHash",hash},{"identity",new JObject{{"userRef","1"},{"ambitoRef","2"}}},{"profile",new JObject{{"nivelRef","3"},{"versionId","5"}}},{"row",row},
                {"fragments",new JArray(fragments.Select(f=>new JObject{{"tipo",f.Tipo},{"numero",f.Numero},{"contenido_doc",f.Contenido},{"huella",f.Huella}}))}};
            var file=Path.Combine(folder,"synthetic-stored-"+schema+".json");File.WriteAllText(file,b.ToString(Formatting.None));StoredPlan(file);
            foreach(var change in new Action<JObject>[] {x=>x["row"]["huella"]=new string('b',64),x=>x["identity"]["userRef"]="99",x=>x["row"]["config_doc"]="{}"}){
                var bad=(JObject)b.DeepClone();change(bad);File.WriteAllText(file+".invalid",bad.ToString(Formatting.None));var rejected=false;
                try{StoredPlan(file+".invalid");}catch{rejected=true;}if(!rejected)throw new Exception();
            }
            if(schema==2){
                var bad=(JObject)b.DeepClone();bad["fragments"][0]["contenido_doc"]="[]";File.WriteAllText(file+".invalid",bad.ToString(Formatting.None));var rejected=false;
                try{StoredPlan(file+".invalid");}catch{rejected=true;}if(!rejected)throw new Exception();
            }
        }
        Console.WriteLine("PASS_OFFLINE_STORED_SELF_TEST valid=2 rejected=7");
    }
    public static int Main(string[] args){
        try{
            if(args.Length==2&&args[0]=="--stored-plan"){StoredPlan(args[1]);return 0;}
            if(args.Length==2&&args[0]=="--stored-self-test"){StoredSelfTest(args[1]);return 0;}
            Bundle b;
            if(args.Length==1){
                var p=Plan(2,1000);p.Huella=PlanSegmentadoImportacionJson.Hexadecimal(PlanSegmentadoImportacionJson.HuellaPlan(p));
                var header=PlanSegmentadoImportacionJson.ClonarPlan(p);header.Manifiesto=new ManifiestoImportacionCarpetas();header.Resultado=new ResultadoPreparacionImportacion();
                var legacy=PerfilImportacionJson.Escribir(Plan(1,1));
                b=new Bundle{Legacy=legacy,LegacyHash=PlanSegmentadoImportacionJson.HuellaTexto(legacy),PreparacionId=p.PreparacionId,PlanHash=p.Huella,Header=header,Fragments=PlanSegmentadoImportacionJson.Fragmentar(p)};
            }else{
                b=JsonConvert.DeserializeObject<Bundle>(File.ReadAllText(args[1]));
                var legacy=PerfilImportacionJson.Leer<PlanImportacionCarpetas>(b.Legacy);
                if(legacy.EsquemaDoc!=1||PlanSegmentadoImportacionJson.HuellaTexto(PerfilImportacionJson.Escribir(PlanSegmentadoImportacionJson.ClonarCompatible(legacy)))!=b.LegacyHash)throw new Exception("Legacy hash changed");
                b.Header.PreparacionId=b.PreparacionId;PlanSegmentadoImportacionJson.Reconstruir(b.Header,b.Fragments);
                var p=PlanSegmentadoImportacionJson.ClonarCompatible(b.Header);
                if(p.Manifiesto.Archivos.Count!=1000||p.Resultado.Elementos.Count!=1000||PlanSegmentadoImportacionJson.Hexadecimal(PlanSegmentadoImportacionJson.HuellaPlan(p))!=b.PlanHash)throw new Exception("Plan2 changed across binaries");
                b.Fragments=PlanSegmentadoImportacionJson.Fragmentar(p);p.Manifiesto=new ManifiestoImportacionCarpetas();p.Resultado=new ResultadoPreparacionImportacion();b.Header=p;
            }
            File.WriteAllText(args[0],JsonConvert.SerializeObject(b));
            Console.WriteLine("PASS_SYNTHETIC_PLAN1_PLAN2_COMPATIBILITY files=1000 schema1Hash="+b.LegacyHash+" schema2Hash="+b.PlanHash);
            return 0;
        }catch(Exception e){Console.Error.WriteLine(args.Length>0&&args[0].StartsWith("--stored-")?"STORED_PLAN_REJECTED":e.GetType().Name+": "+e.Message);return 1;}
    }
}
