using System;
using System.Collections.Generic;
using System.Data;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.ExceptionServices;
using Newtonsoft.Json.Linq;

// Amplía el harness DOC110. Las pruebas alcanzan el código VB real; no SQL/IIS.
public static partial class ImportacionCarpetasBehaviorTests {
    public static void RunNombreListadoCaracterizacion(){
        var fixture=JObject.Parse(File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"doc132-compatibilidad.json")));
        Func<string,string> text=n=>(string)fixture[n]["canonical"];
        var plan=PerfilImportacionJson.Leer<PlanImportacionCarpetas>(text("Plan"));
        Check(PerfilImportacionJson.Escribir(plan)==text("Plan")&&Hex(PerfilImportacionJson.HuellaPlan(plan))==(string)fixture["Plan"]["planHash"],"DOC132 characterization: historical plan JSON/hash");
        Check(PerfilImportacionJson.Escribir(PerfilImportacionJson.Leer<LoteImportacionCarpetas>(text("Lot")))==text("Lot"),"DOC132 characterization: historical lot");
        Check(PerfilImportacionJson.Escribir(PerfilImportacionJson.Leer<ArchivoImportacionCarpetas>(text("FileRecord")))==text("FileRecord"),"DOC132 characterization: historical file");
        Check(PerfilImportacionJson.Escribir(PerfilImportacionJson.Leer<IntentoImportacionCarpetas>(text("Attempt")))==text("Attempt"),"DOC132 characterization: historical attempt");
        Check(V2Json(V2("Leer",text("V2")))==text("V2"),"DOC132 characterization: historical V2 evidence");
        Check(!PerfilImportacionJson.Escribir(plan.Snapshot.Configuracion).Contains("NombreListadoDocumental"),"DOC132 characterization: absent config materialized");
        Console.WriteLine("DOC132 historical profile, plan, lot, file, attempt and V2 JSON/hash characterization: passed");
    }
    static object NombreListadoCall(MethodInfo method,object target,params object[] args){
        try{return method.Invoke(target,args);}catch(TargetInvocationException e){ExceptionDispatchInfo.Capture(e.InnerException).Throw();throw;}
    }
    static Type NombreListadoType(string name){
        var type=typeof(PerfilImportacionJson).Assembly.GetType(name,false);
        Check(type!=null,"DOC132_CAPACIDAD_AUSENTE: "+name);return type;
    }
    static object NombreListadoConfig(string mode,string separator,int[] positions,bool strip){
        var type=NombreListadoType("ConfiguracionNombreListadoDocumental");
        var json=new JObject{{"Modo",mode},{"Separador",separator==null?JValue.CreateNull():new JValue(separator)},{"Posiciones",positions==null?JValue.CreateNull():JArray.FromObject(positions)},{"QuitarExtension",strip}}.ToString();
        return NombreListadoCall(typeof(PerfilImportacionJson).GetMethod("Leer").MakeGenericMethod(type),null,json);
    }
    static string ResolverNombreListado(string name,string mode,string separator,int[] positions,bool strip){
        var type=NombreListadoType("ResolvedorNombreListadoDocumental");
        return (string)NombreListadoCall(type.GetMethod("Resolver",BindingFlags.Public|BindingFlags.Static),null,name,NombreListadoConfig(mode,separator,positions,strip));
    }
    public static void RunNombreListadoContrato(){
        int count=0;Action<string,string,string,string,int[],bool> expect=(expected,name,mode,separator,positions,strip)=>{
            Check(ResolverNombreListado(name,mode,separator,positions,strip)==expected,"DOC132 composition: "+name);count++;
        };
        const string original="001-FACTURA-2026-CLIENTE.pdf";
        expect(original,original,"COMPLETO",null,null,false);
        expect("001-FACTURA-2026-CLIENTE",original,"COMPLETO",null,null,true);
        expect("FACTURA.pdf",original,"SEGMENTOS","-",new[]{1},false);
        expect("FACTURA",original,"SEGMENTOS","-",new[]{1},true);
        expect("FACTURA-CLIENTE.pdf",original,"SEGMENTOS","-",new[]{1,3},false);
        expect("FACTURA-CLIENTE",original,"SEGMENTOS","-",new[]{1,3},true);
        expect("FACTURA-CLIENTE",original,"SEGMENTOS","-",new[]{3,1},true);
        expect("0002.*CLIENTE.PDF","001.*0002.*CLIENTE.PDF","SEGMENTOS",".*",new[]{1,2},false);
        expect("CLIENTE.v2","001-CLIENTE.v2.PDF","SEGMENTOS","-",new[]{1},true);
        expect("001-CLIENTE","001-CLIENTE","COMPLETO",null,null,false);
        expect(" CLIENTE ","001- CLIENTE .pdf","SEGMENTOS","-",new[]{1},true);
        expect("001","001--CLIENTE.pdf","SEGMENTOS","-",new[]{0},true);
        foreach(var positions in new[]{new[]{1},new[]{9}}){Rejected("NOMBRE_LISTADO_INVALIDO",()=>ResolverNombreListado("001--CLIENTE.pdf","SEGMENTOS","-",positions,true));count++;}
        foreach(var positions in new[]{new int[0],new[]{0,0},new[]{-1},new[]{128}}){Rejected("CONFIGURACION_NOMBRE_LISTADO_INVALIDA",()=>ResolverNombreListado(original,"SEGMENTOS","-",positions,false));count++;}
        Rejected("CONFIGURACION_NOMBRE_LISTADO_INVALIDA",()=>ResolverNombreListado(original,"OTRO",null,null,false));count++;
        Rejected("CONFIGURACION_NOMBRE_LISTADO_INVALIDA",()=>ResolverNombreListado(original,"COMPLETO","-",new[]{1},false));count++;
        Rejected("CONFIGURACION_NOMBRE_LISTADO_INVALIDA",()=>ResolverNombreListado(original,"SEGMENTOS","",new[]{1},false));count++;
        Rejected("CONFIGURACION_NOMBRE_LISTADO_INVALIDA",()=>ResolverNombreListado(original,"SEGMENTOS",new string('-',17),new[]{1},false));count++;
        Rejected("NOMBRE_LISTADO_INVALIDO",()=>ResolverNombreListado("001-   .pdf","SEGMENTOS","-",new[]{1},true));count++;
        Rejected("NOMBRE_LISTADO_INVALIDO",()=>ResolverNombreListado("","COMPLETO",null,null,false));count++;
        var config=NombreListadoConfig("SEGMENTOS","-",new[]{3,1},true);var before=PerfilImportacionJson.Escribir(config);
        var resolver=NombreListadoType("ResolvedorNombreListadoDocumental");NombreListadoCall(resolver.GetMethod("Resolver"),null,original,config);
        Check(PerfilImportacionJson.Escribir(config)==before,"DOC132 resolver mutated configuration");count++;
        Console.WriteLine("DOC132 name configuration and pure composition cases: "+count+" passed; no database or HTTP");
    }
    public static void RunNombreListadoPerfil(){
        var repo=new PerfilImportacionServiceBehaviorTests.RepositoryDouble();
        var catalog=new PerfilImportacionServiceBehaviorTests.CatalogDouble();
        var service=new ServicioPerfilImportacion(repo,catalog);
        var context=new ContextoPerfilImportacion{UsuarioRef="1",AmbitoRef="2",PuedeAdministrar=true};
        var version=new VersionPerfilImportacion{VersionId="5",Revision=1,Estado="BORRADOR",Configuracion=new ConfiguracionPerfilImportacion{NombreVisible="Synthetic",NombreListadoDocumental=new ConfiguracionNombreListadoDocumental{Modo="SEGMENTOS",Separador="-",Posiciones=new List<int>{1},QuitarExtension=true}},Reglas=new List<ReglaPerfilImportacion>()};
        repo.Profile=new PerfilImportacion{PerfilId="4",Revision=1,Version=version};
        service.Guardar(context,"4",version);Check(repo.Writes==1,"DOC132 valid optional config not saved");
        var text=PerfilImportacionJson.Escribir(version);var copy=PerfilImportacionJson.Leer<VersionPerfilImportacion>(text);
        Check(copy.Configuracion.NombreListadoDocumental.Posiciones.SequenceEqual(new[]{1})&&copy.Configuracion.NombreListadoDocumental.QuitarExtension,"DOC132 profile config lost in JSON copy");
        var results=service.Ensayar(context,"4",version,new List<EjemploPerfilImportacion>{new EjemploPerfilImportacion{NombreArchivo="001-FACTURA.pdf"},new EjemploPerfilImportacion{NombreArchivo="001--CLIENTE.pdf"}});
        Check(results[0].NombreListadoDocumental=="FACTURA"&&results[0].Incidencias.Count==0,"DOC132 rehearsal not shared resolver");
        Check(results[1].NombreListadoDocumental==null&&results[1].Incidencias.Any(i=>i.Codigo=="NOMBRE_LISTADO_INVALIDO"),"DOC132 missing segment not associated with example");
        Check(repo.Writes==1&&PerfilImportacionJson.Escribir(version)==text,"DOC132 rehearsal wrote/mutated config");
        version.Configuracion.NombreListadoDocumental.Posiciones.Add(1);bool rejected=false;
        try{service.Guardar(context,"4",version);}catch(ConfiguracionPerfilImportacionException){rejected=true;}
        Check(rejected&&repo.Writes==1,"DOC132 invalid config reached repository write");
        Console.WriteLine("DOC132 profile optional JSON, save validation and shared rehearsal: passed");
    }
    public static void RunNombreListadoPlan(){
        var property=typeof(ValoresElementoImportacion).GetProperty("NombreListadoDocumental");
        Check(property!=null,"DOC132_CAPACIDAD_AUSENTE: plan file name result");
        var fixture=JObject.Parse(File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"doc132-compatibilidad.json")));
        var plan=PerfilImportacionJson.Leer<PlanImportacionCarpetas>((string)fixture["Plan"]["canonical"]);
        var item=new ValoresElementoImportacion{Ambito="ARCHIVO",RaizIdCliente="r1",ArchivoIdCliente="a1"};property.SetValue(item,"FACTURA",null);plan.Resultado.Elementos.Add(item);
        var canonical=PerfilImportacionJson.Escribir(plan);var copy=PerfilImportacionJson.Leer<PlanImportacionCarpetas>(canonical);
        Check((string)property.GetValue(copy.Resultado.Elementos.Last(),null)=="FACTURA","DOC132 classical plan loses target");
        var hash=Hex(PerfilImportacionJson.HuellaPlan(plan));property.SetValue(copy.Resultado.Elementos.Last(),"AJENO",null);
        Check(Hex(PerfilImportacionJson.HuellaPlan(copy))!=hash,"DOC132 plan hash omits target");
        plan.EsquemaDoc=2;var fragments=PlanSegmentadoImportacionJson.Fragmentar(plan);var recovered=new PlanImportacionCarpetas{EsquemaDoc=2};
        PlanSegmentadoImportacionJson.Reconstruir(recovered,fragments);
        Check((string)property.GetValue(recovered.Resultado.Elementos.Last(),null)=="FACTURA","DOC132 segmented result loses target");
        Check(!PerfilImportacionJson.Escribir(new ValoresElementoImportacion()).Contains("NombreListadoDocumental"),"DOC132 historical element emits null");
        var resources=new ResourceFixture();var publication=new PublicationPort();var catalogs=new OperativeCatalogPort();
        publication.Value.Configuracion=new ConfiguracionPerfilImportacion{NombreVisible="Synthetic",GabineteId=7,HuellaOrigenGabinete=new string('a',64),FondoRef="1",InstrumentoRef="2",AreaRef="3",SerieRef="4",TipoExpedienteRef="5",UnidadDocumentalRef="6",AmbitoIntegridad="EXPEDIENTE",EstrategiaCarpetas="RAIZ_EXPEDIENTE",PoliticaSubcarpetas="INCLUIR",PoliticaCarpetasVacias="RECHAZAR",PoliticaArchivosSueltos="RECHAZAR",NombreListadoDocumental=new ConfiguracionNombreListadoDocumental{Modo="SEGMENTOS",Separador="-",Posiciones=new List<int>{1,3},QuitarExtension=true}};
        publication.Value.Reglas=new List<ReglaPerfilImportacion>{
            new ReglaPerfilImportacion{DestinoTipo="CAMPO_EXPEDIENTE",DestinoRef="CODIGO",FuenteTipo="CONSTANTE",ValorConstante="0001",TipoValor="TEXTO"},
            new ReglaPerfilImportacion{DestinoTipo="CAMPO_EXPEDIENTE",DestinoRef="NOMBRE",FuenteTipo="CARPETA"},
            new ReglaPerfilImportacion{DestinoTipo="CAMPO_EXPEDIENTE",DestinoRef="FECHA_INICIAL",FuenteTipo="CONSTANTE",ValorConstante="2024-02-29",TipoValor="FECHA",FormatoFecha="yyyy-MM-dd"},
            new ReglaPerfilImportacion{DestinoTipo="TIPOLOGIA",DestinoRef="TIPO_DOCUMENTAL",FuenteTipo="CONSTANTE",ValorConstante="9",TipoValor="REFERENCIA"}};
        publication.Value.Huella=Hex(PerfilImportacionJson.Huella(new VersionPerfilImportacion{Configuracion=publication.Value.Configuracion,Reglas=publication.Value.Reglas}));
        var provider=new MySqlProveedorDatosIndices(alias=>{throw new Exception("DOC132 preparation attempted provider IO");});
        var service=new ServicioPreparacionImportacion(level=>resources.Adapter.ResolverDestino(resources.Http,level,"PREPARAR"),new AdaptadorPerfilImportacionOperativa(publication,catalogs,null),RequestLimits(16384),()=>{},catalogs,new CoordinadorProveedorIndices(new OperativeProviderPort(),provider),(c,s,m,r)=>new List<IncidenciaImportacionCarpetas>(),validarArchivo:ValidatePreparationName);
        var request=new PrepararPlanImportacionSolicitud{nivelRef="7",versionId="5",raices=new List<RaizManifiestoImportacionSolicitud>{new RaizManifiestoImportacionSolicitud{seleccionId="s1",idCliente="r1",nombre="CARPETA"}},archivos=new List<ArchivoManifiestoImportacionSolicitud>{new ArchivoManifiestoImportacionSolicitud{idCliente="a1",raizIdCliente="r1",nombre="001-FACTURA-2026-CLIENTE.pdf",rutaRelativa="CARPETA/001-FACTURA-2026-CLIENTE.pdf",bytes="7",ultimaModificacionLocal="0"}}};
        foreach(ushort schema in new ushort[]{1,2}){
            var prepared=service.CalcularPlan(request,schema);var element=prepared.Resultado.Elementos.Single(e=>e.Ambito=="ARCHIVO");
            Check((string)property.GetValue(element,null)=="FACTURA-CLIENTE"&&element.Valores.Single().Valor=="9","DOC132 preparation lost target or changed typology");
            Check(prepared.Manifiesto.Archivos.Single().Nombre==request.archivos[0].nombre,"DOC132 preparation changed original name");
        }
        catalogs.RejectNombreListado=true;var incompatible=service.CalcularPlan(request);
        Check(!incompatible.Resultado.PuedeConfirmar&&incompatible.Resultado.Incidencias.Any(i=>i.ArchivoIdCliente=="a1"&&i.Codigo=="NOMBRE_LISTADO_INVALIDO"),"DOC132 preparation omits actual destination capacity");catalogs.RejectNombreListado=false;
        request.archivos[0].nombre="001--2026-CLIENTE.pdf";request.archivos[0].rutaRelativa="CARPETA/"+request.archivos[0].nombre;
        var invalid=service.CalcularPlan(request);
        Check(!invalid.Resultado.PuedeConfirmar&&invalid.Resultado.Incidencias.Any(i=>i.ArchivoIdCliente=="a1"&&i.Codigo=="NOMBRE_LISTADO_INVALIDO")&&invalid.Manifiesto.Archivos.Count==1,"DOC132 invalid target lost file or bypassed integrity");
        Console.WriteLine("DOC132 classical/segmented plan target, copies, fragments and tamper hash: passed");
    }
    public static void RunNombreListadoObjetivo(){
        var proofType=NombreListadoType("ObjetivoNombreListadoDocumental");
        var contract=NombreListadoType("NombreListadoDocumentalImportacion");
        using(var f=new DocumentPhaseFixture()){
            var plan=f.Plan;var lot=f.Source.Lot;var root=f.Source.Root;var file=f.Source.FileRecord;
            plan.PlanId=lot.PlanId;plan.Contexto=lot.Contexto;plan.Snapshot=lot.Snapshot;
            plan.Snapshot.Configuracion.NombreListadoDocumental=new ConfiguracionNombreListadoDocumental{Modo="COMPLETO",QuitarExtension=true};
            plan.Snapshot.Huella=Hex(PerfilImportacionJson.Huella(new VersionPerfilImportacion{Configuracion=plan.Snapshot.Configuracion,Reglas=plan.Snapshot.Reglas}));
            file.ClienteArchivoId=plan.Manifiesto.Archivos[0].IdCliente;root.ClienteRaizId=plan.Manifiesto.Raices[0].IdCliente;
            var entry=new ValoresElementoImportacion{Ambito="ARCHIVO",RaizIdCliente=root.ClienteRaizId,ArchivoIdCliente=file.ClienteArchivoId,Valores=file.ValoresPlan};plan.Resultado.Elementos.RemoveAll(e=>e.Ambito=="ARCHIVO");plan.Resultado.Elementos.Add(entry);
            entry.NombreListadoDocumental=ResolvedorNombreListadoDocumental.Resolver(file.NombreOriginal,plan.Snapshot.Configuracion.NombreListadoDocumental);
            plan.Huella=Hex(plan.EsquemaDoc==2?PlanSegmentadoImportacionJson.HuellaPlan(plan):PerfilImportacionJson.HuellaPlan(plan));
            // Misma proyección invocada por InsertarInventario antes de sellar el evento RA.
            // El navegador envía "0"; una fecha real también debe sobrevivir a la relectura.
            foreach(var schema in new ushort[]{1,2})foreach(var originalModification in new[]{"0","1796241600123"}){
                plan.EsquemaDoc=schema;
                plan.Manifiesto.Archivos[0].UltimaModificacionLocal=originalModification;file.UltimaModificacionLocal=originalModification;
                plan.Huella=Hex(plan.EsquemaDoc==2?PlanSegmentadoImportacionJson.HuellaPlan(plan):PerfilImportacionJson.HuellaPlan(plan));
                var inventoryProof=RepositoryHelper("CrearObjetivoArchivoInventario",plan,lot.LoteId,root,file.ArchivoId,plan.Manifiesto.Archivos[0],entry);
                var expected=NombreListadoCall(contract.GetMethod("CrearObjetivo"),null,plan,lot.LoteId,root,file);
                Check(PerfilImportacionJson.Escribir(inventoryProof)==PerfilImportacionJson.Escribir(expected),"DOC132 inventory projection changed sealed origin metadata");
                NombreListadoCall(contract.GetMethod("ValidarObjetivo"),null,inventoryProof,lot,root,file);
            }
            var proof=NombreListadoCall(contract.GetMethod("CrearObjetivo"),null,plan,lot.LoteId,root,file);
            NombreListadoCall(contract.GetMethod("ValidarObjetivo"),null,proof,lot,root,file);
            var json=PerfilImportacionJson.Escribir(proof);var value=proofType.GetProperty("Valor");
            var rows=new DataTable();rows.Columns.Add("detalle_doc",typeof(string));rows.Columns.Add("plan_hash",typeof(byte[]));rows.Rows.Add(json,Enumerable.Range(0,plan.Huella.Length/2).Select(n=>Convert.ToByte(plan.Huella.Substring(n*2,2),16)).ToArray());
            Check(PerfilImportacionJson.Escribir(RepositoryHelper("LeerObjetivoNombreListado",lot,root,file,rows))==json,"DOC132 focal target projection changed");
            rows.Rows.Add(rows.Rows[0].ItemArray);Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("LeerObjetivoNombreListado",lot,root,file,rows));rows.Rows.RemoveAt(1);
            var originalHash=rows.Rows[0]["plan_hash"];rows.Rows[0]["plan_hash"]=new byte[32];Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("LeerObjetivoNombreListado",lot,root,file,rows));rows.Rows[0]["plan_hash"]=originalHash;
            var savedRow=rows.Rows[0].ItemArray;rows.Rows.Clear();Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("LeerObjetivoNombreListado",lot,root,file,rows));rows.Rows.Add(savedRow);
            value.SetValue(proof,"AJENO",null);
            Rejected("CONFLICTO_REVISION",()=>NombreListadoCall(contract.GetMethod("ValidarObjetivo"),null,proof,lot,root,file));
            proof=NombreListadoCall(typeof(PerfilImportacionJson).GetMethod("Leer").MakeGenericMethod(proofType),null,json);
            var originalFile=file.ArchivoId;file.ArchivoId="999";
            Rejected("CONFLICTO_REVISION",()=>NombreListadoCall(contract.GetMethod("ValidarObjetivo"),null,proof,lot,root,file));file.ArchivoId=originalFile;
            var modification=file.UltimaModificacionLocal;file.UltimaModificacionLocal="OTHER";Rejected("CONFLICTO_REVISION",()=>NombreListadoCall(contract.GetMethod("ValidarObjetivo"),null,proof,lot,root,file));file.UltimaModificacionLocal=modification;
            var targetProperty=typeof(ArchivoImportacionCarpetas).GetProperty("ObjetivoNombreListado");Check(targetProperty!=null,"DOC132_CAPACIDAD_AUSENTE: private target projection");targetProperty.SetValue(file,proof,null);
            var baseHash=new string('c',64);var linked=NombreListadoDocumentalImportacion.HashReclamacion(file,baseHash);
            Check(linked!=baseHash&&linked==NombreListadoDocumentalImportacion.HashReclamacion(file,baseHash),"DOC132 claim hash is absent/unstable");
            var before=PerfilImportacionJson.Escribir(file);Check(!before.Contains("ObjetivoNombreListado"),"DOC132 private projection changes old file JSON");
            file.EstadoEfecto="EN_CURSO";file.IntentoActivoId="50";file.Revision++;
            var attempt=new IntentoImportacionCarpetas{IntentoId="50",LoteId=lot.LoteId,RaizId=root.RaizId,ArchivoId=file.ArchivoId,Fase="ALMACENAR",Estado="RESERVADO",EsNuevaReserva=true,TokenReclamacion=new string('a',32),SolicitudHash=new string('b',64)};
            var command=ComandoAlmacenamientoCarpetas.Preparar(lot.Contexto,root,file,lot.Snapshot,attempt);
            Check((string)command.GetType().GetProperty("NombreListadoDocumental").GetValue(command,null)==entry.NombreListadoDocumental,"DOC132 command dropped goal through JSON copy");
            Check(command.NombreEfectivo==file.NombreOriginal&&command.ValoresAlmacenamiento.Single(v=>v.DestinoTipo=="TIPOLOGIA").Valor=="9","DOC132 goal changed technical name/index");
        }
        Console.WriteLine("DOC132 sealed per-file target rejects tampering/foreign identity and survives command copies: passed");
    }
    public static void RunNombreListadoCapacidad(){
        var method=typeof(PerfilImportacionCatalogAdapter).GetMethod("LeerCapacidadNombreListado",BindingFlags.NonPublic|BindingFlags.Static);
        Check(method!=null,"DOC132_CAPACIDAD_AUSENTE: physical origin and destination capacity");
        string server="fixture",engine="InnoDB",charset="utf8",tableType="BASE TABLE",dataType="varchar";int max=160,reads=0;
        Func<string,string,object[],DataTable> query=(origin,sql,args)=>{
            reads++;Check(sql.StartsWith("SELECT ")&&!sql.Contains("UPDATE "),"DOC132 capacity writes");
            if(sql.Contains("@@hostname"))return DocumentRow(new Dictionary<string,object>{{"base_nombre","fixture"},{"servidor",origin=="DA"?server:"fixture"},{"puerto","3306"},{"instancia","1"}});
            return DocumentRow(new Dictionary<string,object>{{"DATA_TYPE",dataType},{"CHARACTER_MAXIMUM_LENGTH",max},{"CHARACTER_SET_NAME",charset},{"ENGINE",engine},{"TABLE_TYPE",tableType}});
        };
        Func<string,string,string,string> check=(ra,da,value)=>(string)NombreListadoCall(method,null,ra,da,value,query);
        const string connection="Server=fixture;Database=fixture;Port=3306";
        var seal=check(connection,connection,"FACTURA");Check(seal.Length==64&&reads==3,"DOC132 physical metadata not bound");
        Rejected("CAPACIDAD_NO_DISPONIBLE",()=>check(connection,"Server=other;Database=fixture;Port=3306","FACTURA"));
        Rejected("CAPACIDAD_NO_DISPONIBLE",()=>check(connection,"Server=fixture;Database=other;Port=3306","FACTURA"));
        server="another-instance";Rejected("CAPACIDAD_NO_DISPONIBLE",()=>check(connection,connection,"FACTURA"));server="fixture";
        engine="MyISAM";Rejected("CAPACIDAD_NO_DISPONIBLE",()=>check(connection,connection,"FACTURA"));engine="InnoDB";
        tableType="VIEW";Rejected("CAPACIDAD_NO_DISPONIBLE",()=>check(connection,connection,"FACTURA"));tableType="BASE TABLE";
        max=6;Rejected("NOMBRE_LISTADO_INVALIDO",()=>check(connection,connection,"FACTURA"));max=160;
        charset="ascii";Rejected("NOMBRE_LISTADO_INVALIDO",()=>check(connection,connection,"ÓRDENES"));charset="utf8";
        Check(check(connection,connection,"ÓRDENES").Length==64,"DOC132 UTF8 caption rejected");
        dataType="char";Rejected("NOMBRE_LISTADO_INVALIDO",()=>check(connection,connection,"FACTURA "));dataType="varchar";
        Check(check(connection,connection,"FACTURA ").Length==64,"DOC132 representable trailing space rejected");
        Console.WriteLine("DOC132 capacity/physical correspondence/engine/charset/length cases: passed; SELECT doubles only");
    }
    static DocumentAdapterFixture NombreListadoDocumento(){
        var f=new DocumentAdapterFixture();ConfigurarNombreListadoDocumento(f);return f;
    }
    static void ConfigurarNombreListadoDocumento(DocumentAdapterFixture f){
        var plan=f.Stage.View.Plan;
        f.Root.ClienteRaizId=plan.Manifiesto.Raices[0].IdCliente;f.FileRecord.ClienteArchivoId=plan.Manifiesto.Archivos[0].IdCliente;
        plan.Manifiesto.Raices[0].Nombre=f.Root.NombreOriginal;
        plan.Manifiesto.Archivos[0].Nombre=f.FileRecord.NombreOriginal;plan.Manifiesto.Archivos[0].RutaRelativa=f.FileRecord.RutaRelativa;plan.Manifiesto.Archivos[0].Bytes=f.FileRecord.BytesPrevistos;
        plan.Manifiesto.Archivos[0].UltimaModificacionLocal=f.FileRecord.UltimaModificacionLocal;
        plan.PlanId=f.Lot.PlanId;plan.Contexto=f.Lot.Contexto;plan.Snapshot=f.Lot.Snapshot;
        plan.Snapshot.Configuracion.NombreListadoDocumental=new ConfiguracionNombreListadoDocumental{Modo="COMPLETO",QuitarExtension=true};f.Rehash();
        plan.Resultado.Elementos.RemoveAll(e=>e.Ambito=="ARCHIVO");plan.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="ARCHIVO",RaizIdCliente=f.Root.ClienteRaizId,ArchivoIdCliente=f.FileRecord.ClienteArchivoId,Valores=f.FileRecord.ValoresPlan,NombreListadoDocumental="Órdenes 000123"});
        plan.Resultado.Elementos.RemoveAll(e=>e.Ambito=="RAIZ");plan.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="RAIZ",RaizIdCliente=f.Root.ClienteRaizId,Valores=f.Root.ValoresPlan});
        plan.Huella=Hex(plan.EsquemaDoc==2?PlanSegmentadoImportacionJson.HuellaPlan(plan):PerfilImportacionJson.HuellaPlan(plan));
        f.FileRecord.ObjetivoNombreListado=NombreListadoDocumentalImportacion.CrearObjetivo(plan,f.Lot.LoteId,f.Root,f.FileRecord);f.Command=f.Prepare();
    }
    public static void RunNombreListadoAsignacion(){
        var method=typeof(PerfilImportacionCatalogAdapter).GetMethod("AplicarNombreListado",BindingFlags.NonPublic|BindingFlags.Static);
        Check(method!=null,"DOC132_CAPACIDAD_AUSENTE: conditional DA assignment");
        var contract=NombreListadoType("NombreListadoDocumentalImportacion");
        using(var f=NombreListadoDocumento()){
            f.FileRecord.NombreOriginal="225— ORDEN DE REPARACIÓN-7004123283-HILUX DIESEL 2.8.pdf";f.FileRecord.RutaRelativa="JUNIO 2025/"+f.FileRecord.NombreOriginal;ConfigurarNombreListadoDocumento(f);
            var result=new ResultadoEfectoImportacion{Estado="INCIERTO",Codigo="RESULTADO_INCIERTO",DocumentoId="90",InventarioId="100",Expediente=f.Root.IdentidadExpediente,OrigenGabinete="DA",GabineteId="7",ValoresEfectivos=f.Command.ValoresAlmacenamiento};
            var intention=NombreListadoCall(contract.GetMethod("CrearIntencion"),null,f.Command,result,new string('c',64));
            string current=f.Command.NombreEfectivo;int updates=0;
            Func<string,object[],DataTable> query=(sql,args)=>DocumentRow(new Dictionary<string,object>{{"nombre",sql.Contains("CONVERT(r.SEGUNDO_NOMBRE_DOCUMENTO USING utf8)")?current:System.Text.Encoding.GetEncoding(28591).GetString(System.Text.Encoding.GetEncoding(1252).GetBytes(current))}});
            Func<string,object[],int> execute=(sql,args)=>{
                var previous=(string)args[Array.IndexOf(args,"@anterior")+1];
                // MySQL real: columna latin1, parámetro utf8. La misma tilde
                // ocupa un byte en la primera y dos en el segundo.
                bool common=sql.Contains("CONVERT(SEGUNDO_NOMBRE_DOCUMENTO USING utf8)")&&sql.Contains("CONVERT(@anterior USING utf8)");
                var left=(common?System.Text.Encoding.UTF8:System.Text.Encoding.GetEncoding(28591)).GetBytes(current);var right=System.Text.Encoding.UTF8.GetBytes(previous);
                if(!left.SequenceEqual(right))return 0;updates++;current=(string)args[Array.IndexOf(args,"@objetivo")+1];return 1;
            };
            Check((bool)NombreListadoCall(method,null,f.Command,f.Data,result,intention,query,execute)&&updates==1&&current==f.Command.NombreListadoDocumental,"DOC132 Latin1/UTF8 exact name update rejected identical accented text");
        }
        using(var f=NombreListadoDocumento()){
            var result=new ResultadoEfectoImportacion{Estado="INCIERTO",Codigo="RESULTADO_INCIERTO",DocumentoId="90",InventarioId="100",Expediente=f.Root.IdentidadExpediente,OrigenGabinete="DA",GabineteId="7",ValoresEfectivos=f.Command.ValoresAlmacenamiento};
            var intention=NombreListadoCall(contract.GetMethod("CrearIntencion"),null,f.Command,result,new string('c',64));
            string current=f.Command.NombreEfectivo;int updates=0,rows=1;
            Func<string,object[],DataTable> query=(sql,args)=>{Check(sql.StartsWith("SELECT ")&&sql.Contains("FOR UPDATE")&&sql.Contains("ID_DOCUMENTO_DOCUARCHI_ALMACEN")&&sql.Contains("ID_EMPRESA_DOCUMENTO")&&sql.Contains("ra_cert_indice_expediente"),"DOC132 DA identity/row lock missing");var data=DocumentRow(new Dictionary<string,object>{{"nombre",current}});if(rows==2)data.Rows.Add(data.Rows[0].ItemArray);if(rows==0)data.Rows.Clear();return data;};
            Func<string,object[],int> execute=(sql,args)=>{updates++;Check(sql.StartsWith("UPDATE registro_producion_documental SET SEGUNDO_NOMBRE_DOCUMENTO=@objetivo")&&sql.Contains("CAST(CONVERT(SEGUNDO_NOMBRE_DOCUMENTO USING utf8) AS BINARY)=CAST(CONVERT(@anterior USING utf8) AS BINARY)")&&!sql.Contains("SET segundo_nombre")&&!sql.Contains("NOMBRETITULAR"),"DOC132 assignment writes unauthorized fields or uses collation equality");Check(sql.Contains("EXISTS(SELECT")&&sql.Contains("g.ID_USUARIO_GESTION=@usuario")&&sql.Contains("i.expediente_archivo_ID_EXPEDIENTE=@expediente"),"DOC132 mutation does not recheck relationships atomically");Check((string)args[Array.IndexOf(args,"@objetivo")+1]==f.Command.NombreListadoDocumental,"DOC132 target not parametrized");current=f.Command.NombreListadoDocumental;return 1;};
            Func<bool> assign=()=>(bool)NombreListadoCall(method,null,f.Command,f.Data,result,intention,query,execute);
            Check(assign()&&updates==1&&current==f.Command.NombreListadoDocumental,"DOC132 conditional assignment failed");
            Check(!assign()&&updates==1,"DOC132 satisfied target performs duplicate update");
            current="OTRO.pdf";var diagnostic=CapturarDiagnostico(f.Lot.Contexto,()=>{try{assign();throw new Exception("DOC132 name conflict missing");}catch(PerfilImportacionException e){Check(e.Codigo=="CONFLICTO_REVISION","DOC132 conflict code changed");DiagnosticoOperacionImportacion.Registrar(e,"ALMACENAMIENTO",punto:"VERIFICACION_DOCUMENTO");}return new RespuestaPerfilImportacion{codigo="CONFLICTO_REVISION"};});Check(TieneMotivo(diagnostic,"NOMBRE_LISTADO_ANTERIOR_CAMBIADO"),"DOC132 name conflict has no subcause");
            current=f.Command.NombreEfectivo.ToUpperInvariant();Rejected("CONFLICTO_REVISION",()=>assign());
            current=f.Command.NombreEfectivo+" ";Rejected("CONFLICTO_REVISION",()=>assign());
            current=f.Command.NombreEfectivo;rows=0;Rejected("CONFLICTO_REVISION",()=>assign());rows=2;Rejected("CONFLICTO_REVISION",()=>assign());
            Check(updates==1,"DOC132 conflicting/foreign/ambiguous assignment wrote");
        }
        Console.WriteLine("DOC132 one-column DA assignment/identity/exact comparison/idempotence cases: passed; transactional SQL double");
    }
    public static void RunNombreListadoInterrupciones(){
        var type=NombreListadoType("AsignacionNombreListadoImportacion");
        foreach(var cut in new[]{"none","intention-ack","before-assignment","assignment-ack","result-ack","foreign","revoked","revoked-after-intent"})using(var f=NombreListadoDocumento()){
            var result=new ResultadoEfectoImportacion{Estado="INCIERTO",Codigo="RESULTADO_INCIERTO",DocumentoId="90",InventarioId="100",Expediente=f.Root.IdentidadExpediente,OrigenGabinete="DA",GabineteId="7",ValoresEfectivos=f.Command.ValoresAlmacenamiento};
            var mode=cut;IntencionNombreListadoDocumental durable=null;string current=f.Command.NombreEfectivo;int intentions=0,updates=0,outcomes=0;bool acknowledged=false;
            Func<ComandoAlmacenamientoCarpetas,string> capacity=c=>{if(mode=="revoked")throw new PerfilImportacionException("ACCESO_DENEGADO","fixture");return new string('c',64);};
            Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,IntencionNombreListadoDocumental> read=(c,r)=>durable;
            Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,string,IntencionNombreListadoDocumental> intend=(c,r,s)=>{if(durable==null){durable=NombreListadoDocumentalImportacion.CrearIntencion(c,r,s);intentions++;}if(mode=="intention-ack")throw new IOException("synthetic lost intention acknowledgement");return durable;};
            Action<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,ResultadoEfectoImportacion,IntencionNombreListadoDocumental> assign=(c,d,r,p)=>{
                if(mode=="before-assignment")throw new IOException("synthetic interruption before assignment");
                if(mode=="revoked-after-intent")throw new PerfilImportacionException("ACCESO_DENEGADO","synthetic late revocation");
                var apply=typeof(PerfilImportacionCatalogAdapter).GetMethod("AplicarNombreListado",BindingFlags.NonPublic|BindingFlags.Static);
                NombreListadoCall(apply,null,c,d,r,p,new Func<string,object[],DataTable>((sql,args)=>DocumentRow(new Dictionary<string,object>{{"nombre",current}})),new Func<string,object[],int>((sql,args)=>{updates++;current=c.NombreListadoDocumental;return 1;}));
                if(mode=="assignment-ack")throw new IOException("synthetic lost assignment acknowledgement");
            };
            Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,IntencionNombreListadoDocumental,bool> acknowledge=(c,r,p)=>{if(!acknowledged){acknowledged=true;outcomes++;}if(mode=="result-ack")throw new IOException("synthetic lost result acknowledgement");return true;};
            var constructor=type.GetConstructors(BindingFlags.NonPublic|BindingFlags.Public|BindingFlags.Instance).Single();
            var service=constructor.Invoke(new object[]{capacity,read,intend,assign,acknowledge,new Func<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,ResultadoEfectoImportacion,bool>((c,d,r)=>current==c.NombreEfectivo),new Func<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,ResultadoEfectoImportacion,bool>((c,d,r)=>current==c.NombreListadoDocumental),new Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,bool>((c,r)=>true)});
            var complete=type.GetMethod("Completar",BindingFlags.NonPublic|BindingFlags.Public|BindingFlags.Instance);
            Action run=()=>NombreListadoCall(complete,service,f.Command,f.Data,result);
            if(mode=="foreign")current="AJENO.pdf";
            if(mode=="none")run();
            else if(mode=="revoked-after-intent"){Rejected("ACCESO_DENEGADO",()=>run());Check(intentions==1&&updates==0&&outcomes==0,"DOC132 revoked assignment continued after durable intention");continue;}
            else if(mode=="foreign"||mode=="revoked"){Rejected(mode=="foreign"?"CONFLICTO_REVISION":"ACCESO_DENEGADO",()=>run());Check(updates==0&&intentions==0,"DOC132 denied/conflicting completion wrote");continue;}
            else{bool interrupted=false;try{run();}catch(IOException){interrupted=true;}Check(interrupted&&outcomes<=1,"DOC132 interruption was hidden/retried");mode="none";run();}
            Check(intentions==1&&updates==1&&outcomes==1&&acknowledged&&current==f.Command.NombreListadoDocumental&&f.Writers==0,"DOC132 completion duplicated intent/update/writer or lost outcome: "+cut);
        }
        Console.WriteLine("DOC132 explicit recovery at intention/assignment/result acknowledgement cuts, conflict and revocation: passed; zero documentary writer");
    }
    public static void RunNombreListadoDiario(){
        var method=typeof(MySqlImportacionCarpetasRepository).GetMethod("PersistirNombreListado",BindingFlags.NonPublic|BindingFlags.Static);
        Check(method!=null,"DOC132_CAPACIDAD_AUSENTE: durable return/intention/result journal");
        using(var f=NombreListadoDocumento()){
            var type=NombreListadoType("VistaNombreListadoPersistencia");var operationType=NombreListadoType("VistaPersistenciaDocumentoV2Importacion");
            var operation=Activator.CreateInstance(operationType,true);var active=ReceiptClone(f.Attempt);active.Estado="EN_CURSO";
            foreach(var pair in new Dictionary<string,object>{{"Lote",f.Lot},{"Raiz",f.Root},{"Archivo",f.FileRecord},{"Intento",active},{"Evidencia",PerfilImportacionJson.Escribir(RepositoryHelper("EvidenciaInicialDocumento",f.Command))},{"Diario",new DataTable()}})operationType.GetProperty(pair.Key).SetValue(operation,pair.Value,null);
            Func<DataTable> table=()=>{var d=new DataTable();d.Columns.Add("detalle_doc",typeof(string));return d;};
            var observations=table();var intentions=table();var outcomes=table();var view=Activator.CreateInstance(type,true);
            foreach(var pair in new Dictionary<string,object>{{"Operacion",operation},{"Retornos",observations},{"Intenciones",intentions},{"Resultados",outcomes}})type.GetProperty(pair.Key).SetValue(view,pair.Value,null);
            var result=new ResultadoEfectoImportacion{Estado="INCIERTO",Codigo="RESULTADO_INCIERTO",DocumentoId="90",InventarioId="100",Expediente=f.Root.IdentidadExpediente,OrigenGabinete="DA",GabineteId="7",ValoresEfectivos=f.Command.ValoresAlmacenamiento};
            int inserts=0;Func<string,object[],int> execute=(sql,args)=>{Check(sql.StartsWith("INSERT INTO ra_integracion_evento")&&!sql.Contains("UPDATE "),"DOC132 journal mutates business/V2 evidence");inserts++;var action=(string)args[Array.IndexOf(args,"@accion")+1];var text=(string)args[Array.IndexOf(args,"@detalle")+1];(action==NombreListadoDocumentalImportacion.AccionRetornoV1?observations:action==NombreListadoDocumentalImportacion.AccionIntencion?intentions:outcomes).Rows.Add(text);return 1;};
            Func<string,string> step=action=>(string)NombreListadoCall(method,null,f.Command,view,result,action,new string('c',64),DateTime.UtcNow,execute);
            Rejected("CONFLICTO_REVISION",()=>step(NombreListadoDocumentalImportacion.AccionIntencion));Check(inserts==0,"DOC132 intent accepted without durable return");
            step(NombreListadoDocumentalImportacion.AccionRetornoV1);step(NombreListadoDocumentalImportacion.AccionRetornoV1);Check(inserts==1,"DOC132 observed return duplicated");
            var intention=step(NombreListadoDocumentalImportacion.AccionIntencion);Check(step(NombreListadoDocumentalImportacion.AccionIntencion)==intention&&inserts==2,"DOC132 intent duplicated or changed");
            Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("ValidarResultadoNombreListado",f.Command,result,intentions,outcomes));Check(inserts==2,"DOC132 missing final proof repaired on read");
            step(NombreListadoDocumentalImportacion.AccionResultado);step(NombreListadoDocumentalImportacion.AccionResultado);Check(inserts==3,"DOC132 outcome duplicated");
            intentions.Rows.Add(intentions.Rows[0].ItemArray);Rejected("CONFLICTO_REVISION",()=>step(NombreListadoDocumentalImportacion.AccionIntencion));intentions.Rows.RemoveAt(1);
            active.TokenReclamacion=new string('d',32);Rejected("CONFLICTO_REVISION",()=>step(NombreListadoDocumentalImportacion.AccionResultado));Check(inserts==3,"DOC132 foreign token wrote outcome");
        }
        Console.WriteLine("DOC132 durable V1 return/intention/outcome journal guards and exact replay: passed; SQL transaction double");
    }
    sealed class NombreListadoPorts {
        public readonly DocumentAdapterFixture Source;
        public string Current,Mode="none";public int Updates,Intentions,Observations,Outcomes;
        public Func<DataTable> Diary=()=>new DataTable();public readonly object Service;
        readonly DataTable observations=CaptionTable(),intentions=CaptionTable(),outcomes=CaptionTable();
        static DataTable CaptionTable(){var d=new DataTable();d.Columns.Add("detalle_doc",typeof(string));return d;}
        public NombreListadoPorts(DocumentAdapterFixture source){
            Source=source;Current=source.Command.NombreEfectivo;
            var type=NombreListadoType("AsignacionNombreListadoImportacion");
            var constructor=type.GetConstructors(BindingFlags.NonPublic|BindingFlags.Public|BindingFlags.Instance).Single();
            Service=constructor.Invoke(new object[]{
                new Func<ComandoAlmacenamientoCarpetas,string>(c=>{if(Mode=="revoked")throw new PerfilImportacionException("ACCESO_DENEGADO","fixture");return new string('c',64);}),
                new Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,IntencionNombreListadoDocumental>((c,r)=>{var text=Step(c,r,"LEER_INTENCION",null);return text==null?null:PerfilImportacionJson.Leer<IntencionNombreListadoDocumental>(text);}),
                new Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,string,IntencionNombreListadoDocumental>((c,r,s)=>{var text=Step(c,r,NombreListadoDocumentalImportacion.AccionIntencion,s);if(Mode=="intention-ack")throw new IOException("synthetic lost intent acknowledgement");return PerfilImportacionJson.Leer<IntencionNombreListadoDocumental>(text);}),
                new Action<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,ResultadoEfectoImportacion,IntencionNombreListadoDocumental>((c,d,r,p)=>{if(Mode=="before-assignment")throw new IOException("synthetic before assignment");DocumentCatalogHelper("AplicarNombreListado",c,d,r,p,new Func<string,object[],DataTable>((sql,args)=>DocumentRow(new Dictionary<string,object>{{"nombre",Current}})),new Func<string,object[],int>((sql,args)=>{Updates++;Current=c.NombreListadoDocumental;return 1;}));if(Mode=="assignment-ack")throw new IOException("synthetic lost DA acknowledgement");}),
                new Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,IntencionNombreListadoDocumental,bool>((c,r,p)=>{var text=Step(c,r,NombreListadoDocumentalImportacion.AccionResultado,p.SelloOrigen);if(Mode=="result-ack")throw new IOException("synthetic lost RA acknowledgement");return text==PerfilImportacionJson.Escribir(p);}),
                new Func<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,ResultadoEfectoImportacion,bool>((c,d,r)=>Verify(c,d,r,false)),
                new Func<ComandoAlmacenamientoCarpetas,DatosAlmacenamientoImportacion,ResultadoEfectoImportacion,bool>((c,d,r)=>Verify(c,d,r,true)),
                new Func<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion,bool>((c,r)=>{Step(c,r,NombreListadoDocumentalImportacion.AccionRetornoV1,null);if(Mode=="return-ack")throw new IOException("synthetic lost return acknowledgement");if(Mode=="abort-after-return")System.Threading.Thread.CurrentThread.Abort();return true;})});
        }
        string Step(ComandoAlmacenamientoCarpetas c,ResultadoEfectoImportacion r,string action,string seal){
            var opType=NombreListadoType("VistaPersistenciaDocumentoV2Importacion");var op=Activator.CreateInstance(opType,true);var active=ReceiptClone(Source.Attempt);if(active.Estado=="RESERVADO")active.Estado="EN_CURSO";
            foreach(var p in new Dictionary<string,object>{{"Lote",Source.Lot},{"Raiz",Source.Root},{"Archivo",Source.FileRecord},{"Intento",active},{"Evidencia",PerfilImportacionJson.Escribir(RepositoryHelper("EvidenciaInicialDocumento",c))},{"Diario",Diary()}})opType.GetProperty(p.Key).SetValue(op,p.Value,null);
            var viewType=NombreListadoType("VistaNombreListadoPersistencia");var view=Activator.CreateInstance(viewType,true);
            foreach(var p in new Dictionary<string,object>{{"Operacion",op},{"Retornos",observations},{"Intenciones",intentions},{"Resultados",outcomes}})viewType.GetProperty(p.Key).SetValue(view,p.Value,null);
            Func<string,object[],int> execute=(sql,args)=>{
                if(sql.StartsWith("INSERT")){var a=(string)args[Array.IndexOf(args,"@accion")+1];var text=(string)args[Array.IndexOf(args,"@detalle")+1];if(a==NombreListadoDocumentalImportacion.AccionRetornoV1){Observations++;observations.Rows.Add(text);}else if(a==NombreListadoDocumentalImportacion.AccionIntencion){Intentions++;intentions.Rows.Add(text);}else{Outcomes++;outcomes.Rows.Add(text);}}
                else if(sql.StartsWith("UPDATE ra_integracion_intento")){Source.Attempt.Estado="INCIERTO";Source.Attempt.Resultado=PerfilImportacionJson.Leer<ResultadoEfectoImportacion>((string)args[Array.IndexOf(args,"@evidencia")+1]);Source.Attempt.EsNuevaReserva=false;}
                else if(sql.StartsWith("UPDATE ra_integracion_archivo")){Source.FileRecord.EstadoEfecto="INCIERTO";Source.FileRecord.Resultado=ReceiptClone(Source.Attempt.Resultado);Source.FileRecord.Revision++;}
                else if(sql.StartsWith("UPDATE ra_integracion_lote")){Source.Lot.Estado="PENDIENTE_VERIFICACION";Source.Lot.Revision++;}
                else throw new Exception("DOC132 unexpected observation SQL");return 1;
            };
            if(action==NombreListadoDocumentalImportacion.AccionRetornoV1)return (string)RepositoryHelper("PersistirRetornoNombreListadoV1",c,view,r,DateTime.UtcNow,execute,new Action<ResultadoEfectoImportacion>(observed=>{}));
            return (string)RepositoryHelper("PersistirNombreListado",c,view,r,action,seal,DateTime.UtcNow,execute);
        }
        public bool Verify(ComandoAlmacenamientoCarpetas c,DatosAlmacenamientoImportacion d,ResultadoEfectoImportacion r,bool final){
            var cfg=c.Snapshot.Configuracion;var context=c.Contexto;
            var classification=DocumentRow(new Dictionary<string,object>{{"expediente","60"},{"relacion","70"},{"nivel",context.NivelRef},{"empresa",context.AmbitoRef},{"usuario",context.UsuarioRef},{"nivel_activo","1"},{"electronico","2"},{"empresa_nivel",context.AmbitoRef},{"autorizado","1"},{"fondo",cfg.FondoRef},{"instrumento",cfg.InstrumentoRef},{"area",cfg.AreaRef},{"serie",cfg.SerieRef},{"subserie",DBNull.Value},{"tipo",cfg.TipoExpedienteRef},{"unidad",cfg.UnidadDocumentalRef}});
            var document=DocumentRow(new Dictionary<string,object>{{"documento","90"},{"inventario","100"},{"expediente","60"},{"usuario",context.UsuarioRef},{"nombre",c.NombreEfectivo},{"gabinete","7"},{"documento_inventario","90"},{"expediente_inventario","60"},{"empresa",context.AmbitoRef},{"usuario_inventario",context.UsuarioRef},{"gabinete_nombre",d.GabineteNombre},{"tipologia","9"},{"clase","3"},{"segundo_nombre",Current},{"expediente_indice","60"},{"inventario_indice","100"},{"nombre_indice",c.NombreEfectivo},{"valor_0","0007"},{"tipo_archivo","6"},{"formato_inventario",".PDF"},{"formato_indice",".PDF"},{"nombre_configuraciones","1"},{"nombre_visible","1"}});
            Func<string,string,object[],DataTable> query=(origin,sql,args)=>sql.Contains("AS tabla_presente")?DocumentRow(new Dictionary<string,object>{{"tabla_presente","1"},{"DATA_TYPE","varchar"},{"nombre_configuraciones","1"},{"nombre_visible","1"}}):origin=="RA"?classification:document;
            return (bool)DocumentCatalogHelper("LeerAlmacenamientoConNombreListado",c,d,r,query,final);
        }
        public void Attach(AdaptadorDocumentoImportacion adapter){typeof(AdaptadorDocumentoImportacion).GetField("_nombreListado",BindingFlags.NonPublic|BindingFlags.Instance).SetValue(adapter,Service);}
        public void Complete(ComandoAlmacenamientoCarpetas c,ResultadoEfectoImportacion r){NombreListadoCall(Service.GetType().GetMethod("Completar",BindingFlags.NonPublic|BindingFlags.Instance),Service,c,Source.Data,r);}
        public void FinalProof(ComandoAlmacenamientoCarpetas c,ResultadoEfectoImportacion r){RepositoryHelper("ValidarResultadoNombreListado",c,r,intentions,outcomes);}
    }
    static DataTable NombreListadoDiarioV2(AdapterV2Fixture fixture){
        DataTable table=null;var source=fixture.Disk.Source;int number=0;
        var events=new[]{Tuple.Create("RESERVAR_INTENTO","INTENTO_RESERVADO",(object)null),Tuple.Create("INICIAR_ALMACENAMIENTO_V2","ALMACENAMIENTO_PREPARADO_V2",fixture.Prepared),Tuple.Create("AUTORIZAR_INVOCACION_DOCUMENTAL","INVOCACION_DOCUMENTAL_AUTORIZADA",fixture.Authorized),Tuple.Create("OBSERVAR_RETORNO_DOCUMENTAL","RETORNO_DOCUMENTAL_OBSERVADO",fixture.Observed)};
        foreach(var e in events){Check(e.Item1=="RESERVAR_INTENTO"||e.Item3!=null,"DOC132 V2 completion before durable observed return");var row=DocumentRow(new Dictionary<string,object>{{"evento_id",(++number).ToString()},{"ocurrido_utc",DateTime.UtcNow},{"accion",e.Item1},{"codigo",e.Item2},{"actor_ref",source.Lot.Contexto.UsuarioRef},{"recurso_tipo","ARCHIVO"},{"recurso_id",source.FileRecord.ArchivoId},{"lote_id",source.Lot.LoteId},{"intento_id",source.Attempt.IntentoId},{"detalle_doc",e.Item3==null?"{}":V2Json(e.Item3)}});if(table==null)table=row;else table.Rows.Add(row.Rows[0].ItemArray);}
        return table;
    }
    public static void RunNombreListadoPipeline(){
        using(var f=NombreListadoDocumento()){
            var ports=new NombreListadoPorts(f){Mode="return-ack"};ports.Attach(f.Adapter);var output=f.Run();
            Check(output.Estado=="INCIERTO"&&ports.Intentions==0,"DOC133 caption fixture must stop before intention");
            ports.Mode="none";ports.Current=f.Command.NombreListadoDocumental;
            RecuperarNombreListadoV1(f,ports);
            Check(f.Writers==1&&ports.Updates==0&&ports.Intentions==1&&ports.Outcomes==1,"DOC133 already correct caption must certify without rewriting or storing");
        }
        using(var f=NombreListadoDocumento()){
            var ports=new NombreListadoPorts(f);ports.Current=f.Command.NombreListadoDocumental;
            var result=new ResultadoEfectoImportacion{Estado="INCIERTO",Codigo="RESULTADO_INCIERTO",DocumentoId="90",InventarioId="100",Expediente=f.Root.IdentidadExpediente,OrigenGabinete="DA",GabineteId="7",ValoresEfectivos=f.Command.ValoresAlmacenamiento};
            Rejected("CONFLICTO_REVISION",()=>ports.Complete(f.Command,result));
            Check(ports.Intentions==0&&ports.Outcomes==0&&ports.Updates==0,"DOC133 correct text alone bypasses durable return");
        }
        foreach(var failure in new[]{"before-assignment","foreign","verify_false","no"})using(var f=new AdapterV2Fixture(ConfigurarNombreListadoDocumento)){
            var ports=new NombreListadoPorts(f.Disk.Source){Mode=failure};if(failure=="foreign")ports.Current="NOMBRE_CAMBIADO.pdf";ports.Diary=()=>NombreListadoDiarioV2(f);ports.Attach(f.Adapter);
            if(failure=="verify_false"||failure=="no")f.Mode=failure;
            var prior=System.Web.HttpContext.Current;var observations=new List<DiagnosticoPublicoImportacion>();
            try{
                var http=new System.Web.HttpContext(new System.Web.HttpRequest("","http://localhost/synthetic",""),new System.Web.HttpResponse(new StringWriter()));System.Web.HttpContext.Current=http;
                var capture=new DiagnosticoOperacionImportacion.Captura(new string('d',32),"ALMACENAMIENTO",record=>{observations.Add(DiagnosticoOperacionImportacion.ProyectarDiagnostico(record.Observacion));return "REGISTRADO";});
                var command=f.Disk.Source.Command;capture.Vincular(command.Contexto,command.Intento.LoteId,command.Raiz.RaizId,command.Archivo.ArchivoId,command.Intento.IntentoId);DiagnosticoOperacionImportacion.InstalarCaptura(http,capture);
                var output=f.Run();capture.Finalizar(new RespuestaPerfilImportacion{ok=false,codigo="RESULTADO_INCIERTO"});
                Check(output.Estado=="INCIERTO"&&f.Writers==1&&f.Observations==1,"DOC132 V2 failure changed writer/return behavior");
                Check(observations.Count==1&&observations[0].puntos.Contains(failure=="no"?"ESCRITOR_DOCUMENTO":"VERIFICACION_DOCUMENTO"),"DOC132 V2 swallowed verification failure without diagnostic point");
                if(failure=="foreign")Check(PerfilImportacionJson.Escribir(observations[0]).Contains("NOMBRE_LISTADO_NO_CONFIRMADO"),"DOC132 V2 swallowed the known name conflict reason");
                if(failure=="verify_false")Check(PerfilImportacionJson.Escribir(observations[0]).Contains("COMPROBACION_DOCUMENTO_NO_COINCIDE"),"DOC132 V2 false verification lacks a reason");
                if(failure=="no")Check(PerfilImportacionJson.Escribir(observations[0]).Contains("RETORNO_DOCUMENTAL_NO_CONFIRMADO"),"DOC132 V2 unconfirmed writer lacks a reason");
            }finally{System.Web.HttpContext.Current=prior;}
        }
        using(var combined=NombreListadoDocumento()){
            var file=combined.FileRecord;
            file.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre(file.ArchivoId,1,"CORREGIDO.pdf",new List<string>());
            var baseHash=new string('d',64);var nameHash=CorreccionNombreImportacion.HashReclamacion(file,baseHash);
            var request=new ReclamacionImportacionCarpetas{SolicitudBaseHash=baseHash,SolicitudNombreBaseHash=nameHash,SolicitudHash=NombreListadoDocumentalImportacion.HashReclamacion(file,nameHash),ObjetivoNombreListado=file.ObjetivoNombreListado};
            var binding=(VinculoNombreIntentoImportacion)RepositoryHelper("CrearVinculoNombreReserva",file,"50",request);
            Check(binding.SolicitudHash==nameHash&&binding.SolicitudHash!=request.SolicitudHash,"DOC132 correction journal must preserve DOC130 inner hash");
            Check(PerfilImportacionJson.Escribir(binding)==PerfilImportacionJson.Escribir(CorreccionNombreImportacion.CrearVinculo(file,"50",baseHash)),"DOC132 changed DOC130 journal JSON/hash");
            RepositoryHelper("ValidarHashNombreVinculado",file,binding,request.SolicitudHash);
            Rejected("CORRECCION_NO_PERMITIDA",()=>RepositoryHelper("ValidarHashNombreVinculado",file,binding,nameHash));
            var savedGoal=file.ObjetivoNombreListado;file.ObjetivoNombreListado=null;
            Rejected("CORRECCION_NO_PERMITIDA",()=>RepositoryHelper("ValidarHashNombreVinculado",file,binding,request.SolicitudHash));
            request.ObjetivoNombreListado=null;request.SolicitudNombreBaseHash=null;request.SolicitudHash=nameHash;
            Check(PerfilImportacionJson.Escribir(RepositoryHelper("CrearVinculoNombreReserva",file,"50",request))==PerfilImportacionJson.Escribir(binding),"DOC132 changed unconfigured DOC130 reservation");
            RepositoryHelper("ValidarHashNombreVinculado",file,binding,nameHash);
            file.ObjetivoNombreListado=savedGoal;request.ObjetivoNombreListado=savedGoal;request.SolicitudNombreBaseHash=nameHash;
            request.SolicitudHash=NombreListadoDocumentalImportacion.HashReclamacion(file,nameHash);
            request.SolicitudNombreBaseHash=new string('f',64);Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("CrearVinculoNombreReserva",file,"50",request));request.SolicitudNombreBaseHash=nameHash;
            request.ObjetivoNombreListado=null;Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("CrearVinculoNombreReserva",file,"50",request));request.ObjetivoNombreListado=savedGoal;
            request.SolicitudHash=new string('e',64);Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("CrearVinculoNombreReserva",file,"50",request));
        }
        using(var f=NombreListadoDocumento()){
            Rejected("CAPACIDAD_NO_DISPONIBLE",()=>f.Run());Check(f.Writers==0&&f.Starts==0,"DOC132 V1 without durable ports reached writer");
        }
        foreach(var cut in new[]{"none","return-ack","intention-ack","before-assignment","assignment-ack","result-ack","abort-after-return"})using(var f=NombreListadoDocumento()){
            var ports=new NombreListadoPorts(f){Mode=cut};ports.Attach(f.Adapter);ResultadoEfectoImportacion output=null;
            if(cut=="abort-after-return"){
                int aborted=0;Exception failure=null;var thread=new System.Threading.Thread(()=>{try{f.Run();}catch(System.Threading.ThreadAbortException){aborted++;}catch(Exception e){failure=e;}}){IsBackground=true};thread.Start();Check(thread.Join(5000)&&failure==null&&aborted==1&&f.Checkpoints==0,"DOC132 abrupt return did not stop before conventional checkpoint");
            }else output=f.Run();
            Check(f.Writers==1&&ports.Observations==1,"DOC132 V1 lost single durable return");
            if(cut!="none"){
                Check(f.Attempt.Estado=="INCIERTO"&&f.FileRecord.EstadoEfecto=="INCIERTO"&&f.FileRecord.Resultado.DocumentoId=="90"&&f.Attempt.Resultado.InventarioId=="100","DOC132 V1 return not published as recoverable control");
                ports.Mode="none";RecuperarNombreListadoV1(f,ports);
            }else Check(output.Estado=="CONFIRMADO","DOC132 V1 successful target did not close");
            Check(f.Writers==1&&ports.Intentions==1&&ports.Updates==1&&ports.Outcomes==1&&File.Exists(f.Stage.PathFor("30")),"DOC132 V1 explicit recovery duplicated effects or lost original");
        }
        using(var f=new AdapterV2Fixture(source=>{ConfigurarNombreListadoDocumento(source);source.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre(source.FileRecord.ArchivoId,1,"CORREGIDO.pdf",new List<string>());source.Command=source.Prepare();})){
            var source=f.Disk.Source;var bytes=File.ReadAllBytes(f.Disk.Path);var proof=PerfilImportacionJson.Escribir(source.FileRecord.ObjetivoNombreListado);
            var ports=new NombreListadoPorts(source);ports.Diary=()=>NombreListadoDiarioV2(f);ports.Attach(f.Adapter);var output=f.Run();
            Check(output.Estado=="CONFIRMADO"&&source.Command.NombreEfectivo=="CORREGIDO.pdf"&&ports.Current=="Órdenes 000123"&&proof==PerfilImportacionJson.Escribir(source.FileRecord.ObjetivoNombreListado)&&File.ReadAllBytes(f.Disk.Path).SequenceEqual(bytes),"DOC132 DOC130 correction changed original caption/bytes/proof");
            Check(source.Command.ValoresAlmacenamiento.Single(v=>v.DestinoRef=="91").Valor=="0007"&&source.Data.Campos.All(c=>c.Nombre!="NOMBRE"),"DOC132 requires fake NOMBRE or changes index");
            source.Attempt.EsNuevaReserva=false;source.Attempt.Estado="CONFIRMADO";source.Attempt.Resultado=output;source.Attempt.FinUtc=DateTime.UtcNow.ToString("o");source.FileRecord.EstadoEfecto="COMPLETADO";source.FileRecord.IntentoActivoId=null;source.FileRecord.Resultado=output;
            var final=(ComandoAlmacenamientoCarpetas)NombreListadoCall(typeof(ComandoAlmacenamientoCarpetas).GetMethod("PrepararNombreListadoConfirmado",BindingFlags.NonPublic|BindingFlags.Static),null,source.Lot.Contexto,source.Root,source.FileRecord,source.Lot.Snapshot,source.Attempt);
            Check(final.EsVerificacion&&ports.Verify(final,source.Data,output,true),"DOC132 final confirmation loses caption");ports.FinalProof(final,output);
            var altered=ReceiptClone(output);altered.DocumentoId="999";Rejected("CONFLICTO_REVISION",()=>ports.FinalProof(final,altered));
        }
        foreach(var cut in new[]{"none","intention-ack","before-assignment","assignment-ack","result-ack"})using(var f=new AdapterV2Fixture(ConfigurarNombreListadoDocumento)){
            var ports=new NombreListadoPorts(f.Disk.Source);ports.Diary=()=>NombreListadoDiarioV2(f);ports.Attach(f.Adapter);
            ports.Mode=cut;var output=f.Run();Check(f.Writers==1&&f.Observations==1&&f.Saves==1&&ports.Observations==0,"DOC132 V2 does not preserve single durable writer/return");
            if(cut!="none"){Check(output.Estado=="INCIERTO","DOC132 V2 confirmed interrupted caption");ports.Mode="none";ports.Complete(f.Disk.Source.Command,output);}
            else Check(output.Estado=="CONFIRMADO","DOC132 V2 successful caption not confirmed");
            Check(ports.Intentions==1&&ports.Updates==1&&ports.Outcomes==1&&f.Writers==1,"DOC132 V2 recovery duplicated documentary effect");
            f.Released();
        }
        foreach(var revoked in new[]{false,true})foreach(var alreadyFinal in new[]{false,true})using(var f=new RecoveryV2Fixture(true,true,ConfigurarNombreListadoDocumento)){
            var ports=new NombreListadoPorts(f.Sql.Flow.Disk.Source);f.Caption=ports;
            if(alreadyFinal)ports.Current=f.Sql.Flow.Disk.Source.Command.NombreListadoDocumental;
            ports.Diary=()=>(DataTable)RecoveryV2Fixture.Get(RecoveryV2Fixture.Get(f.View(),"Operacion"),"Diario");
            f.Port.GetType().GetProperty("CompletarNombreListado",BindingFlags.Instance|BindingFlags.NonPublic).SetValue(f.Port,new Action<ComandoAlmacenamientoCarpetas,ResultadoEfectoImportacion>((c,r)=>{f.Authorize();ports.Complete(c,r);}),null);
            if(revoked){f.Allowed=false;Rejected("ACCESO_DENEGADO",()=>f.Run());Check(ports.Updates==0&&f.Saves==0,"DOC132 denied coordinator recovery writes");}
            else{var output=f.Run();Check(output.Resuelta&&output.Resultado.Estado=="CONFIRMADO"&&ports.Updates==(alreadyFinal?0:1)&&ports.Intentions==1&&ports.Outcomes==1&&f.Sql.Flow.Writers==0,"DOC132 actual V2 recovery coordinator did not complete same caption");}
        }
        Console.WriteLine("DOC132 durable V1 abrupt return/reconciliation, DOC130/V2 storage and acknowledgement cuts plus V2 recovery coordinator/authority: passed; real staging, SQL and writer doubles");
    }
    static void RecuperarNombreListadoV1(DocumentAdapterFixture f,NombreListadoPorts ports){
        f.Attempt.EsNuevaReserva=false;var plan=f.Stage.View.Plan;plan.Estado="CONFIRMADO";
        Func<VistaReconciliacionImportacion> view=()=>new VistaReconciliacionImportacion{Lote=f.Lot,Plan=plan,Raiz=f.Root,Archivo=f.FileRecord,Intento=f.Attempt};
        var verifier=ReconciliationVerifier(c=>{throw new Exception("DOC132 V1 recovery invoked creation");},(c,i,d)=>false,c=>f.Data,(c,d,r)=>ports.Verify(c,d,r,true));
        var service=new CoordinadorImportacionCarpetas(()=>f.Lot.Contexto,new ControlRepository{Lot=f.Lot},n=>f.Lot.Contexto,(c,cfg)=>{},(c,l,i)=>PlanSegmentadoImportacionJson.ClonarReconciliacion(view()),v=>verifier.Verificar(v),(expected,result)=>{
            ports.FinalProof(ComandoAlmacenamientoCarpetas.PrepararVerificacion(expected.Lote.Contexto,expected.Raiz,expected.Archivo,expected.Lote.Snapshot,expected.Intento),result);
            var normal=(ResultadoEfectoImportacion)RepositoryHelper("PersistirReconciliacion",expected,view(),result,DateTime.UtcNow,new Func<string,object[],int>((sql,args)=>1),new Action<ResultadoEfectoImportacion>(r=>{}));
            f.Attempt.Estado="CONFIRMADO";f.Attempt.Resultado=normal;f.Attempt.FinUtc=DateTime.UtcNow.ToString("o");f.FileRecord.EstadoEfecto="COMPLETADO";f.FileRecord.IntentoActivoId=null;f.FileRecord.Resultado=normal;return normal;
        });
        typeof(CoordinadorImportacionCarpetas).GetProperty("CompletarNombreListado",BindingFlags.NonPublic|BindingFlags.Instance).SetValue(service,new Action<VistaReconciliacionImportacion>(v=>ports.Complete(ComandoAlmacenamientoCarpetas.PrepararVerificacion(v.Lote.Contexto,v.Raiz,v.Archivo,v.Lote.Snapshot,v.Intento),v.Intento.Resultado)),null);
        Check(service.ReconciliarIntento(f.Lot.LoteId,f.Attempt.IntentoId,f.Lot.Revision).Resuelta,"DOC132 V1 public reconciliation did not resolve target");
    }
}
