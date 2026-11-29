using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;

public static class PerfilImportacionReglasBehaviorTests
{
    static void Check(bool condition, string name) { if (!condition) throw new Exception(name); }
    static ReglaPerfilImportacion Rule(string separator, int position) {
        return new ReglaPerfilImportacion {
            DestinoTipo = "INDICE_GABINETE", DestinoRef = "1", FuenteTipo = "ARCHIVO",
            Extraccion = "SEGMENTO", Separador = separator, Posicion = position,
            QuitarExtension = true, Obligatoria = true
        };
    }
    public static void Run() {
        var resolver = new ResolvedorReglasPerfilImportacion();
        CanonicalDateLengthCases();
        ImportDateCompatibilityCases();
        ImportDateRuleCases();
        foreach(var property in ResolvedorReglasPerfilImportacion.PropiedadesClasificacion) {
            var inherited=new ReglaPerfilImportacion {DestinoTipo="INDICE_GABINETE",DestinoRef="99",FuenteTipo="EXPEDIENTE",PropiedadExpediente=property,EtapaResolucion="TRAS_EXPEDIENTE",TipoValor="TEXTO",Obligatoria=true};
            var sample=new EjemploPerfilImportacion();
            Check(resolver.Resolver(new List<ReglaPerfilImportacion>{inherited},sample).Valores.Single().Diferido,"classification missing is deferred");
            sample.Expediente[property]="0007";
            Check(resolver.Resolver(new List<ReglaPerfilImportacion>{inherited},sample).Valores.Single().Valor=="0007","classification preserves text");
            var roundtrip=PerfilImportacionJson.Leer<ReglaPerfilImportacion>(PerfilImportacionJson.Escribir(inherited));
            Check(roundtrip.PropiedadExpediente==property,"classification persisted contract roundtrip");
            sample.Expediente[property]=null;
            Check(resolver.Resolver(new List<ReglaPerfilImportacion>{inherited},sample).Incidencias.Any(x=>x.Codigo=="VALOR_REQUERIDO"),"known absence required fails");
            inherited.Obligatoria=false;
            var absent=resolver.Resolver(new List<ReglaPerfilImportacion>{inherited},sample);
            Check(absent.Incidencias.Count==0 && !absent.Valores.Single().Diferido && absent.Valores.Single().Valor==null,"optional absence is not zero or deferred");
            if(!property.EndsWith("_ID")){inherited.TipoValor="ENTERO";Check(resolver.ValidarEstructura(new List<ReglaPerfilImportacion>{inherited}).Any(x=>x.Codigo=="TIPO_DEPENDENCIA_INVALIDO"),"classification name and code must be text");}
        }
        foreach (var sample in new[] {
            new { Rule = Rule("-", 0), Name = "000123-125-Compra.pdf" },
            new { Rule = Rule("__", 1), Name = "Compra__000123__125.tif" }
        }) {
            var result = resolver.Resolver(new List<ReglaPerfilImportacion>{ sample.Rule },
                new EjemploPerfilImportacion { NombreArchivo = sample.Name });
            Check(result.Incidencias.Count == 0 && result.Valores.Single().Valor == "000123", "configurable pattern preserves zeros");
        }
        var rule = Rule("-", 0);
        Check(resolver.ValidarEstructura(new List<ReglaPerfilImportacion>{rule, rule}).Any(x => x.Codigo == "DESTINO_DUPLICADO"), "duplicate destination");
        rule.Extraccion = "SQL";
        Check(resolver.ValidarEstructura(new List<ReglaPerfilImportacion>{rule}).Count > 0, "executable extraction rejected");
        rule = Rule("-", 8);
        Check(resolver.Resolver(new List<ReglaPerfilImportacion>{rule}, new EjemploPerfilImportacion {NombreArchivo="a.pdf"}).Incidencias.Any(x => x.Codigo == "SEGMENTO_AUSENTE"), "missing segment");
        rule = new ReglaPerfilImportacion {DestinoTipo="CAMPO_EXPEDIENTE", DestinoRef="CODIGO", FuenteTipo="CONSTANTE", ValorConstante=new string('1', 46)};
        Check(resolver.Resolver(new List<ReglaPerfilImportacion>{rule}, new EjemploPerfilImportacion()).Incidencias.Any(x=>x.Codigo=="CODIGO_EXCEDE_45"), "legacy code limit");
        rule.FuenteTipo = "ARCHIVO";
        Check(resolver.ValidarEstructura(new List<ReglaPerfilImportacion>{rule}).Count > 0, "no reduction across files");
        rule = new ReglaPerfilImportacion {DestinoTipo="INDICE_GABINETE", DestinoRef="1", FuenteTipo="EXPEDIENTE", PropiedadExpediente="ID", EtapaResolucion="TRAS_EXPEDIENTE", TipoValor="ENTERO"};
        var deferred = resolver.Resolver(new List<ReglaPerfilImportacion>{rule}, new EjemploPerfilImportacion());
        Check(deferred.Incidencias.Count == 0 && deferred.Valores.Single().Diferido && deferred.Valores.Single().Valor == null, "typed deferred value");
        rule.TipoValor="FECHA";rule.FormatoFecha="yyyy-MM-dd";
        Check(resolver.ValidarEstructura(new List<ReglaPerfilImportacion>{rule}).Any(x=>x.Codigo=="TIPO_DEPENDENCIA_INVALIDO"),"invalid deferred type rejected before execution");
        var date = new ReglaPerfilImportacion {DestinoTipo="CAMPO_EXPEDIENTE", DestinoRef="FECHA_INICIAL", FuenteTipo="CONSTANTE", TipoValor="FECHA", FormatoFecha="yyyy-MM-dd", ValorConstante="2024-02-29"};
        Check(resolver.Resolver(new List<ReglaPerfilImportacion>{date}, new EjemploPerfilImportacion()).Incidencias.Count==0, "leap year");
        date.ValorConstante="2023-02-29";
        Check(resolver.Resolver(new List<ReglaPerfilImportacion>{date}, new EjemploPerfilImportacion()).Incidencias.Count>0, "invalid leap year");
        date.ValorConstante="2026-04-03";
        var end = new ReglaPerfilImportacion {DestinoTipo="CAMPO_EXPEDIENTE", DestinoRef="FECHA_FINAL", FuenteTipo="CONSTANTE", TipoValor="FECHA", FormatoFecha="yyyy-MM-dd", ValorConstante="2026-04-02"};
        Check(resolver.Resolver(new List<ReglaPerfilImportacion>{date,end}, new EjemploPerfilImportacion()).Incidencias.Any(x=>x.Codigo=="RANGO_FECHAS_INVALIDO"), "date order");
        var validator = new ValidadorPerfilImportacion();
        foreach (string scope in new string[] {null, "EXPEDIENTE", "LOTE", "NO_APLICA", "OTRO"}) {
            var config = new ConfiguracionPerfilImportacion {AmbitoIntegridad=scope};
            var errors = validator.Validar(config, new List<ReglaPerfilImportacion>(), true);
            Check(errors.Any(x=>x.Campo=="AmbitoIntegridad") == (scope!="EXPEDIENTE" && scope!="LOTE"), "integrity matrix");
        }
        var partial = new ConfiguracionPerfilImportacion {ModoIntegridad="PARCIAL_PERMITIDO",AmbitoIntegridad="LOTE"};
        validator.Validar(partial,new List<ReglaPerfilImportacion>(),false);
        Check(partial.AmbitoIntegridad=="NO_APLICA","partial normalization");
        partial.PoliticaCoincidencias="SOBRESCRIBIR";
        Check(validator.Validar(partial,new List<ReglaPerfilImportacion>(),false).Any(x=>x.Campo=="PoliticaCoincidencias"),"unknown matching policy");
        Check(new ConfiguracionPerfilImportacion().PoliticaCoincidencias=="PERMITIR","matching default");
        partial.ModoIntegridad="OTRO";
        Check(validator.Validar(partial,new List<ReglaPerfilImportacion>(),false).Any(x=>x.Campo=="ModoIntegridad"),"unknown integrity mode");
        var validExample=PerfilImportacionJson.Leer<EjemploPerfilImportacion>("{\"NombreCarpeta\":\"00125\",\"Expediente\":{}}");
        Check(validExample.Expediente.Count==0,"HTTP example without client classification accepted");
        foreach(var property in ResolvedorReglasPerfilImportacion.PropiedadesClasificacion){
            bool rejected=false;
            try { PerfilImportacionJson.Leer<EjemploPerfilImportacion>("{\"Expediente\":{\""+property+"\":\"forged\"}}"); }
            catch(PerfilImportacionException ex){rejected=ex.Codigo=="CONFIGURACION_INVALIDA";}
            Check(rejected,"HTTP classification keys rejected before service");
        }
        string serialized = PerfilImportacionJson.Escribir(new ConfiguracionPerfilImportacion {NombreVisible="Órdenes"});
        Check(serialized.All(c=>c<128),"ASCII escaped JSON");
        Check(PerfilImportacionJson.Leer<ConfiguracionPerfilImportacion>(serialized).NombreVisible=="Órdenes","unicode roundtrip");
        foreach(string invalid in new[] {"{\"Esquema\":1,\"Esquema\":2}","{\"Esquema\":1,\"esquema\":2}",
            "{\"Esquema\":1.2}","{\"Esquema\":\"1\"}","{\"SQL\":\"delete\"}","{} {}","null"}) {
            bool rejected=false;
            try { PerfilImportacionJson.Leer<ConfiguracionPerfilImportacion>(invalid); } catch(PerfilImportacionException) { rejected=true; }
            Check(rejected,"closed JSON schema");
        }
    }
    static void ImportDateRuleCases() {
        var resolver=new ResolvedorReglasPerfilImportacion();
        Func<ReglaPerfilImportacion> rule=()=>new ReglaPerfilImportacion{DestinoTipo="CAMPO_EXPEDIENTE",DestinoRef="FECHA_INICIAL",FuenteTipo="IMPORTACION",TipoValor="FECHA",FormatoFecha="yyyy-MM-dd",LongitudMaxima=10};
        var valid=rule();Check(resolver.ValidarEstructura(new List<ReglaPerfilImportacion>{valid}).Count==0,"DOC128 source structure");
        foreach(var mutate in new Action<ReglaPerfilImportacion>[] {r=>r.DestinoTipo="INDICE_GABINETE",r=>r.DestinoRef="FECHA_FINAL",r=>r.TipoValor="TEXTO",r=>r.EtapaResolucion="TRAS_EXPEDIENTE",r=>r.Extraccion="SEGMENTO",r=>r.FormatoFecha="yyyyMMdd",r=>r.LongitudMaxima=11,r=>r.ValorConstante="",r=>r.PropiedadExpediente="FECHA_INICIAL",r=>r.Separador="-",r=>r.Posicion=1,r=>r.QuitarExtension=true,r=>r.Proveedor=new FuenteProveedorIndices()}) {
            var invalid=rule();mutate(invalid);Check(resolver.ValidarEstructura(new List<ReglaPerfilImportacion>{invalid}).Count>0,"DOC128 incompatible structure admitted");
        }
        foreach(var date in new[]{"2024-02-29","1000-01-01","9999-12-31","2025-04-01"}) {
            var result=resolver.Resolver(new List<ReglaPerfilImportacion>{valid},new EjemploPerfilImportacion{FechaInicialImportacion=date,NombreCarpeta="ABRIL 2025"});
            Check(result.Incidencias.Count==0&&result.Valores.Single().Valor==date&&result.Valores.Single().FuenteTipo=="IMPORTACION"&&result.Valores.Single().TipoValor=="FECHA","DOC128 civil date or source changed");
        }
        valid.RecortarEspacios=true;
        foreach(var date in new string[]{null,"","2023-02-29","0999-12-31","2025-4-01","2025-04-01T00:00:00Z"," 2025-04-01","2025-04-01 "})
            Check(resolver.Resolver(new List<ReglaPerfilImportacion>{valid},new EjemploPerfilImportacion{FechaInicialImportacion=date}).Incidencias.Count>0,"DOC128 absent/noncanonical date accepted");
        foreach(var value in new[]{"42","true","{}","[]"}) {
            bool rejected=false;try{PerfilImportacionJson.Leer<RaizManifiestoImportacionSolicitud>("{\"fechaInicialImportacion\":"+value+"}");}catch(PerfilImportacionException){rejected=true;}Check(rejected,"DOC128 closed date type accepted "+value);
        }
        var dto=PerfilImportacionJson.Leer<RaizManifiestoImportacionSolicitud>("{\"fechaInicialImportacion\":\"2024-02-29\"}");Check(dto.fechaInicialImportacion=="2024-02-29","DOC128 typed root round-trip");
        Check(!PerfilImportacionJson.Escribir(new RaizManifiestoImportacionSolicitud()).Contains("fechaInicialImportacion"),"DOC128 null date emitted");
        Console.WriteLine("DOC-128 restricted source, exact civil dates, leap years and closed optional DTO: passed");
    }
    static void ImportDateCompatibilityCases() {
        var version=new VersionPerfilImportacion{Configuracion=new ConfiguracionPerfilImportacion{NombreVisible="Compatibilidad sintética",AmbitoIntegridad="EXPEDIENTE"},Reglas=new List<ReglaPerfilImportacion>{new ReglaPerfilImportacion{DestinoTipo="CAMPO_EXPEDIENTE",DestinoRef="FECHA_INICIAL",FuenteTipo="CONSTANTE",TipoValor="FECHA",FormatoFecha="yyyy-MM-dd",ValorConstante="2024-02-29"}}};
        var snapshot=new SnapshotPerfilImportacionOperativa{PerfilId="4",VersionId="5",NumeroVersion=1,Configuracion=version.Configuracion,Reglas=version.Reglas,Huella=BitConverter.ToString(PerfilImportacionJson.Huella(version)).Replace("-","").ToLowerInvariant()};
        var manifest=new ManifiestoImportacionCarpetas{Raices=new List<RaizManifiestoImportacion>{new RaizManifiestoImportacion{IdCliente="r1",SeleccionId="s1",Nombre="ABRIL 2025"}},Archivos=new List<ArchivoManifiestoImportacion>{new ArchivoManifiestoImportacion{IdCliente="a1",RaizIdCliente="r1",Nombre="ejemplo.pdf",RutaRelativa="ABRIL 2025/ejemplo.pdf",Bytes="100",UltimaModificacionLocal="0"}}};
        var plan=new PlanImportacionCarpetas{Contexto=new ContextoImportacionCarpetas{UsuarioRef="1",AmbitoRef="2",NivelRef="7",RutaCanonica="/7",SelloDestino="fixture",PuedeImportar=true},Snapshot=snapshot,Manifiesto=manifest,Resultado=new ResultadoPreparacionImportacion(),EsquemaDoc=1,Estado="BLOQUEADO",CreadoUtc="2026-01-01T00:00:00Z",ExpiraUtc="2026-01-01T01:00:00Z"};
        var docs=new Dictionary<string,string>{{"perfil",PerfilImportacionJson.Escribir(version)},{"publicacionHash",snapshot.Huella},{"raices",PerfilImportacionJson.Escribir(manifest.Raices)},{"manifiesto",PerfilImportacionJson.Escribir(manifest)},{"plan1",PerfilImportacionJson.Escribir(plan)},{"plan1Hash",BitConverter.ToString(PerfilImportacionJson.HuellaPlan(plan))},{"ejemplo",PerfilImportacionJson.Escribir(new EjemploPerfilImportacion())},{"estadoSinRaices",PerfilImportacionJson.Escribir(new EstadoPreparacionPlanResultado{preparacionId="77",revision=1,estado="BORRADOR"})}};
        plan.EsquemaDoc=2;
        docs.Add("plan2",PerfilImportacionJson.Escribir(plan));docs.Add("plan2Hash",BitConverter.ToString(PlanSegmentadoImportacionJson.HuellaPlan(plan)));docs.Add("inventario2Hash",PlanSegmentadoImportacionJson.HuellaInventario(manifest));docs.Add("fragmentos2",PerfilImportacionJson.Escribir(PlanSegmentadoImportacionJson.Fragmentar(plan)));docs.Add("recuperacion2",PlanSegmentadoImportacionJson.DocumentoRecuperacion(plan));
        var fixture=System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"doc128-compatibilidad.json");
        var expected=Newtonsoft.Json.JsonConvert.DeserializeObject<Dictionary<string,string>>(System.IO.File.ReadAllText(fixture));
        Check(expected.Count==docs.Count,"DOC128 compatibility fixture count");
        foreach(var item in docs)Check(expected[item.Key]==item.Value,"DOC128 old JSON/hash changed: "+item.Key);
        Console.WriteLine("DOC-128 historical profile, roots, examples, states, plan1/2, fragments and hashes: passed");
    }
    static void CanonicalDateLengthCases() {
        var method=typeof(ResolvedorReglasPerfilImportacion).GetMethod("ValidarValorResuelto",BindingFlags.Static|BindingFlags.NonPublic);
        Func<ReglaPerfilImportacion,string,string> validate=(rule,value)=>(string)method.Invoke(null,new object[]{rule,value});
        var ruleDate=new ReglaPerfilImportacion{DestinoTipo="CAMPO_EXPEDIENTE",DestinoRef="FECHA_INICIAL",FuenteTipo="CARPETA",TipoValor="FECHA",FormatoFecha="yyyyMMdd",LongitudMaxima=8};
        var before=PerfilImportacionJson.Escribir(ruleDate);var resolver=new ResolvedorReglasPerfilImportacion();
        var resolved=resolver.Resolver(new List<ReglaPerfilImportacion>{ruleDate},new EjemploPerfilImportacion{NombreCarpeta="20091219"});
        Check(resolved.Incidencias.Count==0&&resolved.Valores.Single().Valor=="2009-12-19","DOC120 compact source date must resolve to canonical date");
        Check(validate(ruleDate,resolved.Valores.Single().Valor)==null,"DOC120 canonical date must not inherit compact source length8");
        foreach(var value in new[]{"200912190","2009-12-19"})Check(resolver.Resolver(new List<ReglaPerfilImportacion>{ruleDate},new EjemploPerfilImportacion{NombreCarpeta=value}).Incidencias.Any(e=>e.Codigo=="LONGITUD_EXCEDIDA"),"DOC120 original source length guard was relaxed");
        foreach(var value in new[]{"20091219","2009/12/19","2009-2-19","2023-02-29","0001-01-01"})Check(validate(ruleDate,value)=="FECHA_INVALIDA","DOC120 invalid/noncanonical resolved date accepted");
        Check(validate(ruleDate,"2009-12-19x")=="LONGITUD_EXCEDIDA","DOC120 resolved date must be exactly canonical length");
        Check(validate(ruleDate,null)=="VALOR_REQUERIDO","DOC120 required canonical date accepts null");
        Check(validate(ruleDate,"2024-02-29")==null,"DOC120 canonical leap day rejected");
        Check(PerfilImportacionJson.Escribir(ruleDate)==before&&ruleDate.LongitudMaxima==8&&ruleDate.FormatoFecha=="yyyyMMdd","DOC120 validation changes published input rule");
        var text=new ReglaPerfilImportacion{DestinoTipo="CAMPO_EXPEDIENTE",DestinoRef="NOMBRE",FuenteTipo="CARPETA",TipoValor="TEXTO",LongitudMaxima=8};
        Check(validate(text,"123456789")=="LONGITUD_EXCEDIDA","DOC120 date fix relaxes non-date limits");
        ruleDate.FuenteTipo="PROVEEDOR";Check(validate(ruleDate,"2009-12-19")==null,"DOC120 resolved provider date rejected by input length");
        Console.WriteLine("DOC-120 canonical resolved dates preserve input length and immutable rules: passed");
    }
}
