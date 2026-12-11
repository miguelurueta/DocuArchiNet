using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Reflection;

public static partial class ImportacionCarpetasBehaviorTests {
    static ReglaPerfilImportacion CharacterIndex(string value){return new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="99",FuenteTipo="CONSTANTE",ValorConstante=value,TipoValor="TEXTO",LongitudMaxima=160};}
    static List<IncidenciaPerfilImportacion> CreationTextCheck(CreationCatalogFixture f,Func<string,string,object[],DataTable> query=null){
        return new PerfilImportacionCatalogAdapter("RA","DA",query??f.Query).ValidarTextosCatalogosPreparacion(f.Source.Context,f.Source.Lot.Snapshot.Configuracion,f.Source.Root.ValoresPlan,true);
    }
    sealed class CatalogWithoutTextPort : IPerfilImportacionCatalogosOperativos {
        readonly OperativeCatalogPort inner=new OperativeCatalogPort();
        public List<IncidenciaPerfilImportacion> ValidarOperativo(ContextoImportacionCarpetas c,ConfiguracionPerfilImportacion x,List<ReglaPerfilImportacion> r){return inner.ValidarOperativo(c,x,r);}
        public List<IncidenciaPerfilImportacion> ValidarValoresOperativos(ContextoImportacionCarpetas c,ConfiguracionPerfilImportacion x,List<ValorReglaPerfilImportacion> v){return inner.ValidarValoresOperativos(c,x,v);}
        public bool NivelCompatibleOperativo(ContextoImportacionCarpetas c,ConfiguracionPerfilImportacion x,string n){return inner.NivelCompatibleOperativo(c,x,n);}
        public Dictionary<string,string> ClasificacionOperativa(ContextoImportacionCarpetas c,ConfiguracionPerfilImportacion x){return inner.ClasificacionOperativa(c,x);}
    }
    static void PreparationCharacterCases(){
        int count=0;Action<string,Action> run=(name,body)=>{body();count++;Console.WriteLine("DOC133 initial characters "+name+": passed");};
        foreach(ushort schema in new ushort[]{1,2}){
            run("schema "+schema+" complete filename rejects discarded apostrophe",()=>{
                var f=new SegmentedServiceFixture();f.Profile.Value.Configuracion.NombreListadoDocumental=new ConfiguracionNombreListadoDocumental{Modo="SEGMENTOS",Separador="-",Posiciones=new List<int>{1},QuitarExtension=true};SealPreparationProfile(f);
                var request=PreparationRequest(f,"prefijo'-FACTURA.pdf");var before=PerfilImportacionJson.Escribir(request);var plan=f.Calculation.CalcularPlan(request,schema);
                Check(!plan.Resultado.PuedeConfirmar&&plan.Resultado.Incidencias.Any(i=>i.ArchivoIdCliente=="a0"&&i.Codigo=="NOMBRE_ARCHIVO_INVALIDO")&&plan.Resultado.Elementos.Single(e=>e.Ambito=="ARCHIVO").NombreListadoDocumental=="FACTURA","A short extracted target admitted the incompatible original");
                Check(PerfilImportacionJson.Escribir(request)==before&&f.Repo.Writes==0,"Initial quote rejection changed or imported its original");
            });
            run("schema "+schema+" resolved constants reject legacy characters",()=>{
                foreach(var value in new[]{"O'Brien",@"a\b","a\tb","a\nb","a\rb","a\u007fb","a\u0085b","a\0b","a😀b"}){
                    var f=new SegmentedServiceFixture();f.Profile.Value.Reglas.Add(CharacterIndex(value));SealPreparationProfile(f);
                    var before=PerfilImportacionJson.Escribir(f.Profile.Value);
                    if(value.Any(c=>c=='\0'||char.IsSurrogate(c)))MessageFailure(()=>f.Calculation.CalcularPlan(PreparationRequest(f,"ok.pdf"),schema),"CONFIGURACION_INVALIDA","CARACTER_NO_REPRESENTABLE");
                    else {var plan=f.Calculation.CalcularPlan(PreparationRequest(f,"ok.pdf"),schema);Check(!plan.Resultado.PuedeConfirmar&&plan.Resultado.Incidencias.Any(i=>i.Campo=="INDICE_GABINETE:99"&&i.Codigo=="TEXTO_LEGACY_INVALIDO"),"Resolved text was accepted without checking legacy compatibility");}
                    Check(PerfilImportacionJson.Escribir(f.Profile.Value)==before&&f.Repo.Writes==0,"Resolved rejection sanitized its source or wrote a plan");
                }
            });
            run("schema "+schema+" valid punctuation is preserved exactly",()=>{
                foreach(var value in new[]{"Órdenes & Ñandú","O’Brien","Asunto \"copia\"","a|b;%()"}){
                    var f=new SegmentedServiceFixture();f.Profile.Value.Reglas.Add(CharacterIndex(value));SealPreparationProfile(f);
                    var plan=f.Calculation.CalcularPlan(PreparationRequest(f,"Órdenes & O’Brien.pdf"),schema);
                    Check(plan.Resultado.PuedeConfirmar&&plan.Resultado.Elementos.Single(e=>e.Ambito=="ARCHIVO").Valores.Single(v=>v.DestinoRef=="99").Valor==value,"Valid text was rejected or automatically rewritten");
                }
            });
            run("schema "+schema+" only consumed folder segments are checked",()=>{
                var f=new SegmentedServiceFixture();foreach(var rule in f.Profile.Value.Reglas.Where(r=>r.FuenteTipo=="CARPETA")){rule.Extraccion="SEGMENTO";rule.Separador="-";rule.Posicion=1;}
                SealPreparationProfile(f);var request=PreparationRequest(f,"ok.pdf");request.raices[0].nombre="O'Brien-SEGURO";request.archivos[0].rutaRelativa=request.raices[0].nombre+"/ok.pdf";
                Check(f.Calculation.CalcularPlan(request,schema).Resultado.PuedeConfirmar,"Discarded folder segment was globally prohibited");
                request.raices[0].nombre="SEGURO-O'Brien";request.archivos[0].rutaRelativa=request.raices[0].nombre+"/ok.pdf";
                var blocked=f.Calculation.CalcularPlan(request,schema);Check(!blocked.Resultado.PuedeConfirmar&&blocked.Resultado.Incidencias.Any(i=>i.Ambito=="RAIZ"&&i.Campo=="CAMPO_EXPEDIENTE:NOMBRE"&&i.Codigo=="TEXTO_LEGACY_INVALIDO"),"Consumed folder value escaped initial validation");
            });
        }
        run("root incompatibility follows partial expedition and lot policy",()=>{
            foreach(var policy in new[]{"PARCIAL","EXPEDIENTE","LOTE"}){
                var f=new SegmentedServiceFixture();f.Profile.Value.Configuracion.ModoIntegridad=policy=="PARCIAL"?"PARCIAL_PERMITIDO":"COMPLETO_OBLIGATORIO";f.Profile.Value.Configuracion.AmbitoIntegridad=policy=="PARCIAL"?"NO_APLICA":policy;SealPreparationProfile(f);
                var request=PreparationRequest(f,"ok.pdf");request.raices[0].nombre="O'Brien";request.archivos[0].rutaRelativa="O'Brien/ok.pdf";request.raices.Add(new RaizManifiestoImportacionSolicitud{seleccionId="s2",idCliente="r2",nombre="SANA"});request.archivos.Add(new ArchivoManifiestoImportacionSolicitud{idCliente="a1",raizIdCliente="r2",nombre="ok.pdf",rutaRelativa="SANA/ok.pdf",bytes="7",ultimaModificacionLocal="0"});
                var plan=f.Calculation.CalcularPlan(request);Check(plan.Resultado.UnidadesElegibles.SequenceEqual(policy=="LOTE"?new string[0]:new[]{"r2"})&&plan.Manifiesto.Archivos.Count==2,"Character rejection changed integrity policy or discarded inventory");
            }
        });
        run("provider text is validated after resolution without rewriting",()=>{
            var f=new SegmentedServiceFixture();var rule=CharacterIndex(null);rule.FuenteTipo="PROVEEDOR";rule.Proveedor=new FuenteProveedorIndices{ProveedorId="7",VersionId="8",Propiedad="valor",Clave=new ClaveProveedorIndices{FuenteTipo="CONSTANTE",ValorConstante="0001",TipoValor="TEXTO"}};f.Profile.Value.Reglas.Add(rule);SealPreparationProfile(f);
            var port=new OperativeProviderPort{Value=new ProveedorIndicesVersion{ProveedorId="7",VersionId="8",AmbitoRef=f.Identity.AmbitoRef,Activo=true,Estado="PUBLICADA",TipoClave="TEXTO",Propiedades=new List<PropiedadProveedorIndices>{new PropiedadProveedorIndices{Nombre="valor",Tipo="TEXTO"}}}};
            var engine=new DeferredProviderEngine{Value="O'Brien"};var provider=new CoordinadorProveedorIndices(port,engine);var profiles=new AdaptadorPerfilImportacionOperativa(f.Profile,f.Catalog,provider.ValidarOperativo);
            var service=new ServicioPreparacionImportacion(level=>f.Identity,profiles,new LimitesImportacionCarpetas(10,2000,1000,1000000,786432,TimeSpan.FromMinutes(10),TimeSpan.FromHours(1)),()=>{},f.Catalog,provider,(c,p,m,r)=>new List<IncidenciaImportacionCarpetas>(),validarArchivo:ValidatePreparationName);
            var blocked=service.CalcularPlan(PreparationRequest(f,"ok.pdf"));Check(!blocked.Resultado.PuedeConfirmar&&blocked.Resultado.Incidencias.Any(i=>i.Campo=="INDICE_GABINETE:99"&&i.Codigo=="TEXTO_LEGACY_INVALIDO")&&engine.Value=="O'Brien","Provider quote was accepted or sanitized");
            engine.Value="O’Brien & Órdenes";Check(service.CalcularPlan(PreparationRequest(f,"ok.pdf")).Resultado.PuedeConfirmar&&engine.Calls==2,"Valid provider output was rejected or re-read during a calculation");
        });
        run("deferred and known optional null values retain their contract",()=>{
            var f=new SegmentedServiceFixture();f.Catalog.Classification=new Dictionary<string,string>{{"SUBSERIE_NOMBRE",null}};
            f.Profile.Value.Reglas.Add(new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="98",FuenteTipo="EXPEDIENTE",PropiedadExpediente="NOMBRE",EtapaResolucion="TRAS_EXPEDIENTE",TipoValor="TEXTO"});
            f.Profile.Value.Reglas.Add(new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="99",FuenteTipo="EXPEDIENTE",PropiedadExpediente="SUBSERIE_NOMBRE",EtapaResolucion="TRAS_EXPEDIENTE",TipoValor="TEXTO"});SealPreparationProfile(f);
            var plan=f.Calculation.CalcularPlan(PreparationRequest(f,"ok.pdf"));var values=plan.Resultado.Elementos.Single(e=>e.Ambito=="ARCHIVO").Valores;
            Check(plan.Resultado.PuedeConfirmar&&values.Single(v=>v.DestinoRef=="98").Diferido&&values.Single(v=>v.DestinoRef=="98").Valor==null&&!values.Single(v=>v.DestinoRef=="99").Diferido&&values.Single(v=>v.DestinoRef=="99").Valor==null,"Deferred or optional null was fabricated or rejected");
        });
        run("accepted punctuation still respects actual field charset",()=>{
            var f=new SegmentedServiceFixture();f.Profile.Value.Reglas.Add(CharacterIndex("O’Brien & Órdenes"));SealPreparationProfile(f);var field=new OpcionPerfilImportacion{Tipo="TEXTO",Longitud=160,Charset="latin1",Requerida=true};
            f.Catalog.ValidateValues=values=>values.Where(v=>v.DestinoTipo=="INDICE_GABINETE"&&!PerfilImportacionCatalogAdapter.ValorCompatible(field,v.Valor)).Select(v=>new IncidenciaPerfilImportacion("INDICE_GABINETE:"+v.DestinoRef,"VALOR_INDICE_INVALIDO","Synthetic field metadata")).ToList();
            Check(f.Calculation.CalcularPlan(PreparationRequest(f,"ok.pdf")).Resultado.PuedeConfirmar,"Representable cp1252 text was globally prohibited");field.Charset="ascii";Check(!f.Calculation.CalcularPlan(PreparationRequest(f,"ok.pdf")).Resultado.PuedeConfirmar,"ASCII capacity was bypassed for admitted punctuation");
        });
        run("creation catalog names are checked through existing SELECT",()=>{
            foreach(var key in new[]{"ORGANIGRAMA","FONDO","AREA","SERIE","SUBSERIE","UNIDAD_DOCUMENTAL","GABINETE"}){
                var f=SafeCreationCatalog();if(key=="SUBSERIE")f.Source.Lot.Snapshot.Configuracion.SubserieRef="12";f.Names[key]="O'Brien";var before=PerfilImportacionJson.Escribir(new{f.Source.Lot,f.Names});
                var errors=CreationTextCheck(f);Check(errors.Any(i=>i.Campo=="CATALOGO:"+key+"_NOMBRE"&&i.Codigo=="TEXTO_LEGACY_INVALIDO"&&!i.Mensaje.Contains("O'Brien"))&&PerfilImportacionJson.Escribir(new{f.Source.Lot,f.Names})==before,"Catalog text escaped validation or was changed: "+key);
            }
        });
        run("responsible name and identification are checked by resolved ID",()=>{
            foreach(var field in new[]{"nombre","identificacion"}){
                var f=SafeCreationCatalog();Func<string,string,object[],DataTable> query=(origin,sql,p)=>{var table=f.Query(origin,sql,p);if(sql.Contains("IDENTIFICACION AS identificacion"))table.Rows[0][field]="O'Brien";return table;};
                var errors=CreationTextCheck(f,query);Check(errors.Any(i=>i.Campo=="CATALOGO:RESPONSABLE_"+(field=="nombre"?"NOMBRE":"IDENTIFICACION")&&i.Codigo=="TEXTO_LEGACY_INVALIDO")&&f.ResponsibleReads==1,"Responsible field quote was not checked by resolved identity");
            }
        });
        run("resolved documentary type description is checked separately from its code",()=>{
            string description="O'Brien";int reads=0;var catalog=new PerfilImportacionCatalogAdapter("RA","DA",(origin,sql,p)=>{reads++;Check(sql.StartsWith("SELECT ")&&sql.Contains("LIMIT @limite")&&p.Contains("9"),"Type text lookup changed identity or performed effects");return DocumentRow(new Dictionary<string,object>{{"id","9"},{"nombre",description}});});
            var f=SafeCreationCatalog();var values=new List<ValorReglaPerfilImportacion>{new ValorReglaPerfilImportacion{DestinoTipo="TIPOLOGIA",DestinoRef="TIPO_DOCUMENTAL",TipoValor="REFERENCIA",Valor="9"}};
            Check(catalog.ValidarTextosCatalogosPreparacion(f.Source.Context,f.Source.Lot.Snapshot.Configuracion,values,false).Single().Campo=="CATALOGO:TIPOLOGIA_NOMBRE","Type description quote escaped validation");description="Órdenes & O’Brien \"copia\"";Check(catalog.ValidarTextosCatalogosPreparacion(f.Source.Context,f.Source.Lot.Snapshot.Configuracion,values,false).Count==0&&reads==2&&values[0].Valor=="9","Type description was globally prohibited or replaced its ID");
        });
        run("actual catalog results block the corresponding preparation resource",()=>{
            var source=SafeCreationCatalog();source.Names["SERIE"]="O'Brien";string description="Contrato";
            var catalog=new PerfilImportacionCatalogAdapter("RA","DA",(origin,sql,p)=>sql.Contains("FROM tipo_doc_series")?DocumentRow(new Dictionary<string,object>{{"id","9"},{"nombre",description}}):source.Query(origin,sql,p));
            var f=new SegmentedServiceFixture();f.Profile.Value.Configuracion.HuellaOrigenGabinete=source.Source.Lot.Snapshot.Configuracion.HuellaOrigenGabinete;var type=f.Profile.Value.Reglas.Single(r=>r.DestinoTipo=="TIPOLOGIA");type.ValorConstante="9";type.TipoValor="REFERENCIA";SealPreparationProfile(f);
            f.Catalog.ValidateCatalogTexts=(values,root)=>catalog.ValidarTextosCatalogosPreparacion(f.Identity,f.Profile.Value.Configuracion,values,root);
            var plan=f.Calculation.CalcularPlan(PreparationRequest(f,"ok.pdf"));Check(!plan.Resultado.PuedeConfirmar&&plan.Resultado.Incidencias.Single().Campo=="CATALOGO:SERIE_NOMBRE"&&plan.Resultado.Incidencias.Single().Ambito=="RAIZ","Actual root catalog rejection was not tied to its resource");
            source.Names["SERIE"]="Serie";description="O'Brien";plan=f.Calculation.CalcularPlan(PreparationRequest(f,"ok.pdf"));Check(!plan.Resultado.PuedeConfirmar&&plan.Resultado.Incidencias.Single().Campo=="CATALOGO:TIPOLOGIA_NOMBRE"&&plan.Resultado.Incidencias.Single().ArchivoIdCliente=="a0"&&f.Repo.Writes==0,"Actual file catalog rejection did not prevent import");
        });
        run("catalog cache is bounded and unused type labels remain admissible",()=>{
            var f=SafeCreationCatalog();f.Names["TIPO_EXPEDIENTE"]="O'Brien";var catalog=new PerfilImportacionCatalogAdapter("RA","DA",f.Query);catalog.IniciarLecturasPreparacion(f.Source.Context,f.Source.Lot.Snapshot);
            Check(catalog.ValidarTextosCatalogosPreparacion(f.Source.Context,f.Source.Lot.Snapshot.Configuracion,f.Source.Root.ValoresPlan,true).Count==0,"Unused expedition type label added a new restriction");int reads=f.Reads;
            for(int i=0;i<100;i++)Check(catalog.ValidarTextosCatalogosPreparacion(f.Source.Context,f.Source.Lot.Snapshot.Configuracion,f.Source.Root.ValoresPlan,true).Count==0,"Repeated compatible catalog changed result");
            Check(f.Reads==reads,"Repeated roots re-read identical catalog metadata");catalog.IniciarLecturasPreparacion(f.Source.Context,f.Source.Lot.Snapshot);catalog.ValidarTextosCatalogosPreparacion(f.Source.Context,f.Source.Lot.Snapshot.Configuracion,f.Source.Root.ValoresPlan,true);Check(f.Reads>reads,"Another preparation reused stale catalog values");
        });
        run("missing catalog text capability blocks preparation",()=>{
            var f=new SegmentedServiceFixture();var catalog=new CatalogWithoutTextPort();var service=new ServicioPreparacionImportacion(level=>f.Identity,new AdaptadorPerfilImportacionOperativa(f.Profile,catalog,null),new LimitesImportacionCarpetas(10,2000,1000,1000000,786432,TimeSpan.FromMinutes(10),TimeSpan.FromHours(1)),()=>{},catalog,new CoordinadorProveedorIndices(new OperativeProviderPort(),new DeferredProviderEngine()),(c,p,m,r)=>new List<IncidenciaImportacionCarpetas>(),validarArchivo:ValidatePreparationName);
            var plan=service.CalcularPlan(PreparationRequest(f,"ok.pdf"));Check(!plan.Resultado.PuedeConfirmar&&plan.Resultado.Incidencias.All(i=>i.Codigo=="CAPACIDAD_NO_DISPONIBLE")&&plan.Resultado.Incidencias.Count==2,"Absent catalog capability produced a false positive");
        });
        run("catalog failures block without leaking details and authority remains enforced",()=>{
            var f=SafeCreationCatalog();var unavailable=new PerfilImportacionCatalogAdapter("RA","DA",(origin,sql,p)=>{throw new PerfilImportacionException("CAPACIDAD_NO_DISPONIBLE","PRIVATE_CATALOG_DETAIL");});
            var errors=unavailable.ValidarTextosCatalogosPreparacion(f.Source.Context,f.Source.Lot.Snapshot.Configuracion,f.Source.Root.ValoresPlan,true);Check(errors.Single().Codigo=="CATALOGO_NO_DISPONIBLE"&&!errors[0].Mensaje.Contains("PRIVATE"),"Catalog failure leaked technical details or advertised success");
            f.Source.Context.PuedeImportar=false;Rejected("ACCESO_DENEGADO",()=>CreationTextCheck(f));
        });
        run("segmented sealing retains quote rejection with no import dependencies",()=>{
            var f=new SegmentedServiceFixture();f.FirstFileName="O'Brien.pdf";var result=f.Run();Check(!result.puedeConfirmar&&f.Repo.Plan.Manifiesto.Archivos.Count==1000&&f.Repo.Plan.Resultado.Incidencias.Single().ArchivoIdCliente=="a0"&&f.Repo.Plan.Estado=="BLOQUEADO","Segmented quote rejection was lost before confirmation");
        });
        run("public catalog fields are closed and do not expose private values",()=>{
            Check(DiagnosticoOperacionImportacion.CampoSeguro("CATALOGO:SERIE_NOMBRE")=="CATALOGO:SERIE_NOMBRE"&&DiagnosticoOperacionImportacion.CampoSeguro("CATALOGO:PRIVATE_VALUE")=="seleccion","Catalog diagnostic accepts an unbounded field");
            var response=new RespuestaPerfilImportacion();DiagnosticoOperacionImportacion.Publicar(response,new ConfiguracionPerfilImportacionException(new List<IncidenciaPerfilImportacion>{new IncidenciaPerfilImportacion("CATALOGO:SERIE_NOMBRE","TEXTO_LEGACY_INVALIDO","PRIVATE_CATALOG_VALUE")}));
            Check(response.incidencias.Single().Campo=="CATALOGO:SERIE_NOMBRE"&&!response.incidencias.Single().Mensaje.Contains("PRIVATE"),"Public catalog diagnostics lost the bounded field or exposed a value");
        });
        Check(count==21,"Initial character matrix changed");Console.WriteLine("DOC133 initial character review: 21 passed; native validators and catalog/provider doubles; no business IO");
    }
}
