using System;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using System.Reflection;
using System.Data;
using Newtonsoft.Json.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    public static void RunIndicesCorreccion(){
        NombreSchemaFileCases("doc132-indices-schema.sql","Indices");
        int cases=0;Action<string,Action> run=(name,test)=>{test();cases++;Console.WriteLine("DOC132 indices "+name+": passed");};
        run("model_projection_keeps_original_name_and_historical_values",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);var before=PerfilImportacionJson.Escribir(file);
                file.IndicesAlmacenamiento=IndicesCreate(file,"COROLLA CROSS SEG");
                var values=ProyeccionValoresAlmacenamientoImportacion.Valores(file);
                Check(values.Single(v=>v.DestinoRef=="551").Valor=="COROLLA CROSS SEG","MODELO was not projected");
                Check(values.Single(v=>v.DestinoTipo=="TIPOLOGIA").Valor=="9","projection changed typology");
                Check(before==PerfilImportacionJson.Escribir(file)&&file.ValoresEfectivos.Single(v=>v.DestinoRef=="551").Valor=="COROLLA CROSS SEG'","historical indices changed");
                Check(CorreccionNombreImportacion.NombreEfectivo(file)==file.NombreOriginal,"projection renamed original implicitly");
                values.Clear();Check(file.ValoresEfectivos.Count>0,"projection aliases history");
            }
        });
        run("combined_projection_keeps_doc130_hash_and_automatic_name",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);
                file.ValoresEfectivos.Add(new ValorReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="92",FuenteTipo="ARCHIVO",TipoValor="TEXTO",Valor=file.NombreOriginal});
                file.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre(file.ArchivoId,1,"corregido.pdf",new List<string>{"92"});
                var oldHash=CorreccionNombreImportacion.HashReclamacion(file,new string('a',64));
                file.IndicesAlmacenamiento=IndicesCreate(file,"Vehículo Órdenes");
                var values=ProyeccionValoresAlmacenamientoImportacion.Valores(file);
                Check(values.Single(v=>v.DestinoRef=="92").Valor=="corregido.pdf"&&values.Single(v=>v.DestinoRef=="551").Valor=="Vehículo Órdenes","combined projection lost a value");
                Check(CorreccionNombreImportacion.HashReclamacion(file,new string('a',64))==oldHash,"indices changed inner DOC130 hash");
                Check(CorreccionIndicesImportacion.HashReclamacion(file,oldHash)!=oldHash,"indices were not bound to outer hash");
                var clone=CorreccionNombreImportacion.ClonarArchivo(file);clone.IndicesAlmacenamiento.Valores[0].Valor="tampered";
                CorreccionIndicesImportacion.Validar(file,file.IndicesAlmacenamiento);
                Rejected("CORRECCION_NO_PERMITIDA",()=>ProyeccionValoresAlmacenamientoImportacion.Valores(clone));
            }
        });
        run("descriptor_rejects_tampering_and_other_history",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);file.IndicesAlmacenamiento=IndicesCreate(file,"Correcto");
                file.IndicesAlmacenamiento.ArchivoId="999";Rejected("CORRECCION_NO_PERMITIDA",()=>ProyeccionValoresAlmacenamientoImportacion.Valores(file));
                file.IndicesAlmacenamiento=IndicesCreate(file,"Correcto");file.ValoresEfectivos[0].Valor="changed";
                Rejected("CORRECCION_NO_PERMITIDA",()=>ProyeccionValoresAlmacenamientoImportacion.Valores(file));
            }
        });
        run("duplicate_foreign_deferred_or_nontext_reference_rejected",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);var val=new ValorIndiceCorregidoImportacion{CapacidadHash=new string('c',64),DestinoRef="551",Valor="x"};
                Rejected("CORRECCION_NO_PERMITIDA",()=>CorreccionIndicesImportacion.Crear(file,1,new List<ValorIndiceCorregidoImportacion>{val,val}));
                val.DestinoRef="999";Rejected("CORRECCION_NO_PERMITIDA",()=>CorreccionIndicesImportacion.Crear(file,1,new List<ValorIndiceCorregidoImportacion>{val}));
                val.DestinoRef="551";var original=file.ValoresEfectivos.Single(v=>v.DestinoRef=="551");
                original.Diferido=true;Rejected("CORRECCION_NO_PERMITIDA",()=>IndicesCreate(file,"x"));original.Diferido=false;
                original.TipoValor="DECIMAL";Rejected("CORRECCION_NO_PERMITIDA",()=>IndicesCreate(file,"x"));original.TipoValor="TEXTO";
                file.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre(file.ArchivoId,1,"correcto.pdf",new List<string>{"551"});
                Rejected("CORRECCION_NO_PERMITIDA",()=>IndicesCreate(file,"x"));
            }
        });
        run("no_indices_preserves_previous_hash_and_projection",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);var original=CorreccionNombreImportacion.ValoresAlmacenamiento(file);
                Check(CorreccionIndicesImportacion.HashReclamacion(file,new string('b',64))==new string('b',64),"historical claim hash changed");
                Check(PerfilImportacionJson.Escribir(original)==PerfilImportacionJson.Escribir(ProyeccionValoresAlmacenamientoImportacion.Valores(file)),"historical projection changed");
            }
        });
        run("reservation_without_correction_keeps_hash_and_never_serializes_null",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);var hash=new string('b',64);var before=PerfilImportacionJson.Escribir(file);
                var request=new ReclamacionImportacionCarpetas{SolicitudHash=hash};
                RepositoryHelper("ValidarIndicesReserva",file,request,hash);
                RepositoryHelper("VincularIndicesReserva",null,null,file,"50",request);
                Check(before==PerfilImportacionJson.Escribir(file)&&f.Writers==0&&f.Checkpoints==0,"historical reservation mutated state or invoked writer");
                Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("ValidarIndicesReserva",file,new ReclamacionImportacionCarpetas{SolicitudHash=new string('c',64)},hash));
            }
        });
        run("reservation_rejects_one_sided_or_changed_correction_before_sql",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);var indices=IndicesCreate(file,"MODELOPRUEBA");var hash=new string('b',64);
                Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("ValidarIndicesReserva",file,new ReclamacionImportacionCarpetas{IndicesAlmacenamiento=indices,SolicitudHash=hash},hash));
                file.IndicesAlmacenamiento=indices;var request=new ReclamacionImportacionCarpetas{SolicitudHash=CorreccionIndicesImportacion.HashReclamacion(file,hash)};
                Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("ValidarIndicesReserva",file,request,hash));
                Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("VincularIndicesReserva",null,null,file,"50",request));
                request.IndicesAlmacenamiento=PerfilImportacionJson.Leer<IndicesAlmacenamientoImportacion>(PerfilImportacionJson.Escribir(indices));
                RepositoryHelper("ValidarIndicesReserva",file,request,hash);
                request.IndicesAlmacenamiento.Version++;
                Rejected("CONFLICTO_REVISION",()=>RepositoryHelper("ValidarIndicesReserva",file,request,hash));
                Check(f.Writers==0&&f.Checkpoints==0,"mismatched correction reached a writer/checkpoint");
            }
        });
        run("reception_fixture_requires_persisted_uncertainty_after_observed_return",()=>{
            using(var f=new SqlV2Fixture()){
                f.LostResponseStep="OBSERVAR";
                var result=RunBinding(f,StorageV2Binding(f.Flow.Adapter,f.Protocol,(ctx,id)=>ReceiptClone(f.State.Lot)));
                Check(result.Estado=="INCIERTO"&&f.Flow.Writers==1&&f.State.Lot.Estado=="EN_CURSO"&&f.State.File.EstadoEfecto=="EN_CURSO"&&f.State.Attempt.Estado=="EN_CURSO","lost internal observation ack fabricated persisted uncertainty");
            }
            using(var f=new SqlV2Fixture()){
                f.Flow.Mode="verify_false";
                var result=RunBinding(f,StorageV2Binding(f.Flow.Adapter,f.Protocol,(ctx,id)=>ReceiptClone(f.State.Lot)));
                Check(result.Estado=="INCIERTO"&&f.Flow.Writers==1&&f.State.Lot.Estado=="PENDIENTE_VERIFICACION"&&f.State.File.EstadoEfecto=="INCIERTO"&&f.State.Attempt.Estado=="INCIERTO","withheld confirmation did not persist the reception fixture state");
                Check(f.State.Journal.Rows.Cast<DataRow>().Count(r=>(string)r["accion"]=="OBSERVAR_RETORNO_DOCUMENTAL")==1,"persisted uncertainty lost durable return evidence");
            }
        });
        run("canonical_request_hash_orders_changes_but_keeps_values",()=>{
            var request=IndicesRequest();var context=new ContextoImportacionCarpetas{UsuarioRef="1",AmbitoRef="2",NivelRef="3",SelloDestino="destino"};
            request.cambios.Add(new CambioIndiceImportacion{capacidadEsperada=new string('c',64),destinoRef="99",valorAnteriorEsperado="previo",valorPropuesto="Órdenes"});
            var first=CorreccionIndicesImportacion.SolicitudHash(request,context);request.cambios.Reverse();
            Check(CorreccionIndicesImportacion.SolicitudHash(request,context)==first,"request order changed operation hash");
            request.cambios[0].valorPropuesto="Ordenes";Check(CorreccionIndicesImportacion.SolicitudHash(request,context)!=first,"request hash normalized accents");
            request.cambios[0].destinoRef="551";Rejected("CORRECCION_NO_PERMITIDA",()=>CorreccionIndicesImportacion.ValidarSolicitud(request));
        });
        run("closed_dto_refuses_foreign_fields",()=>{
            var json=PerfilImportacionJson.Escribir(IndicesRequest());
            PerfilImportacionJson.Leer<CorregirIndicesArchivoSolicitud>(json);
            var obj=JObject.Parse(json);obj["usuarioRef"]="another";
            Rejected("CONFIGURACION_INVALIDA",()=>PerfilImportacionJson.Leer<CorregirIndicesArchivoSolicitud>(obj.ToString()));
        });
        run("proposal_enforces_field_capacity_legacy_text_and_previous_value",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);var request=IndicesRequest();request.cambios[0].valorAnteriorEsperado="COROLLA CROSS SEG'";request.cambios[0].valorPropuesto="Vehículo Órdenes";
                var fields=IndicesFields(file);
                var descriptor=IndicesProposal(file,request,fields);Check(descriptor.Valores[0].Valor=="Vehículo Órdenes","Spanish text normalized");
                fields[0].charset="ascii";MessageFailure(()=>IndicesProposal(file,request,fields),"CONFIGURACION_INVALIDA","INDICE_INCOMPATIBLE");fields[0].charset="latin1";
                request.cambios[0].valorPropuesto="Sigue'";MessageFailure(()=>IndicesProposal(file,request,fields),"CONFIGURACION_INVALIDA","TEXTO_LEGACY_INVALIDO");
                request.cambios[0].valorPropuesto="";MessageFailure(()=>IndicesProposal(file,request,fields),"CONFIGURACION_INVALIDA","INDICE_INCOMPATIBLE");
                request.cambios[0].valorPropuesto="Correcto";request.cambios[0].valorAnteriorEsperado="otro";
                Rejected("CONFLICTO_REVISION",()=>IndicesProposal(file,request,fields));
                request.cambios[0].destinoRef="92";Rejected("CORRECCION_NO_PERMITIDA",()=>IndicesProposal(file,request,fields));
            }
        });
        run("catalog_filters_physical_protected_provider_and_changed_capacity",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);var shared=new CreationCatalogFixture();
                var rule=new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="551",FuenteTipo="ARCHIVO",TipoValor="TEXTO",LongitudMaxima=160};f.Lot.Snapshot.Reglas.Add(rule);
                f.Lot.Snapshot.Configuracion.HuellaOrigenGabinete=shared.Source.Lot.Snapshot.Configuracion.HuellaOrigenGabinete;f.Rehash();
                string physical="MODELO",type="varchar";int limit=160;
                var catalog=new PerfilImportacionCatalogAdapter("RA","DA",(origin,sql,args)=>{
                    if(!sql.Contains("SELECT d.id_detalle_gabinete"))return shared.Query(origin,sql,args);
                    Check(sql.StartsWith("SELECT ")&&origin=="DA"&&sql.Contains("ALMACENA_IMAGEN=1"),"editable fields bypassed authorized read");
                    return DocumentRow(new Dictionary<string,object>{{"id","551"},{"CAMPO",physical},{"ALEAS_CAMPO","Modelo"},{"IS_REQUIRED_BACKEND","1"},{"DATA_TYPE",type},{"COLUMN_TYPE",type=="varchar"?"varchar("+limit+")":"int(11)"},{"NUMERIC_PRECISION",DBNull.Value},{"NUMERIC_SCALE",DBNull.Value},{"CHARACTER_SET_NAME","utf8"},{"CHARACTER_MAXIMUM_LENGTH",limit}});
                });
                Func<List<CampoCorreccionIndiceImportacion>> read=()=>catalog.ConsultarCamposCorreccionIndices(f.Lot.Contexto,f.Lot.Snapshot,file);
                var fields=read();Check(fields.Count==1&&fields[0].etiqueta=="Modelo"&&CorreccionIndicesImportacion.HashValido(fields[0].capacidadHash),"authorized text field missing capacity seal");
                // Grabación140117: MODELO válido todavía requiere un nombre PDF válido.
                var originalName=file.NombreOriginal;var historicalBefore=PerfilImportacionJson.Escribir(file.ValoresEfectivos);
                file.IndicesAlmacenamiento=CorreccionIndicesImportacion.Crear(file,1,new List<ValorIndiceCorregidoImportacion>{new ValorIndiceCorregidoImportacion{DestinoRef="551",CapacidadHash=fields[0].capacidadHash,Valor="COROLLA CROSS SEG"}});
                foreach(var invalid in new[]{"225-COROLLA CROSS SEG'.pdf","225-COROLLA|CROSS.pdf"}){
                    file.NombreOriginal=invalid;ConfiguracionPerfilImportacionException rejected=null;
                    try{catalog.ValidarArchivoIndicesCorregidos(f.Lot.Contexto,f.Lot.Snapshot,file);}catch(ConfiguracionPerfilImportacionException e){rejected=e;}
                    string expected=invalid.Contains("'")?"TEXTO_LEGACY_INVALIDO":"NOMBRE_ARCHIVO_INVALIDO";
                    Check(rejected!=null&&rejected.Incidencias.Count==1&&rejected.Incidencias[0].Campo=="NOMBRE"&&rejected.Incidencias[0].Codigo==expected,"name cause lost behind generic configuration code: "+expected);
                    Check(f.Writers==0&&f.Checkpoints==0&&PerfilImportacionJson.Escribir(file.ValoresEfectivos)==historicalBefore,"invalid joint proposal changed history or wrote a document");
                }
                file.NombreOriginal=originalName;file.IndicesAlmacenamiento=null;
                var request=IndicesRequest();request.cambios[0].valorAnteriorEsperado="COROLLA CROSS SEG'";request.cambios[0].capacidadEsperada=fields[0].capacidadHash;
                limit=159;Rejected("CONFLICTO_REVISION",()=>IndicesProposal(file,request,read()));limit=160;
                physical="OTRO_CAMPO";Rejected("CONFLICTO_REVISION",()=>IndicesProposal(file,request,read()));
                file.IndicesAlmacenamiento=CorreccionIndicesImportacion.Crear(file,1,new List<ValorIndiceCorregidoImportacion>{new ValorIndiceCorregidoImportacion{DestinoRef="551",CapacidadHash=fields[0].capacidadHash,Valor="MODELO"}});
                var command=f.Prepare();Rejected("CONFLICTO_REVISION",()=>catalog.PrepararDatosAlmacenamiento(command));file.IndicesAlmacenamiento=null;
                foreach(var blocked in new[]{"NOMBRE","ID_SERIE","NOMBRETITULAR","TIPODOCUMENTO","ID","PAG"}){physical=blocked;Check(read().Count==0,"protected physical field exposed for editing: "+blocked);}
                physical="MODELO";type="int";Check(read().Count==0,"nontext physical field exposed");type="varchar";
                rule.FuenteTipo="CONSTANTE";Check(read().Count==0,"non-file rule exposed");rule.FuenteTipo="ARCHIVO";
                shared.Allowed=false;Rejected("ACCESO_DENEGADO",()=>read());
            }
        });
        run("decision_cas_one_winner_and_exact_ack_after_later_effect",()=>{
            using(var f=new DocumentPhaseFixture()){
                IndicesFile(f.Source);var view=IndicesView(f);var request=IndicesRequestFor(view);var descriptor=IndicesProposal(view.Base.Archivo,request,IndicesFields(view.Base.Archivo));
                var record=IndicesDecision(view,view,request,descriptor);
                Check(record.Indices.Version==1&&record.RevisionArchivo==request.revisionArchivoEsperada+1&&record.Nombre==null,"indices decision changed wrong revisions/name");
                var stale=ReceiptClone(view);stale.Base.Archivo.Revision++;
                Rejected("CONFLICTO_REVISION",()=>IndicesDecision(view,stale,request,descriptor));
                view.ResultadoOperacion=record;view.Base.Archivo.EstadoEfecto="COMPLETADO";view.Base.HistorialSinInicio=false;
                Check(IndicesDecision(view,view,request,null).SolicitudHash==record.SolicitudHash,"lost ack after later effect was not recognized");
                request.motivo="Otro motivo";Rejected("OPERACION_REUTILIZADA",()=>IndicesDecision(view,view,request,null));
            }
        });
        run("started_or_unknown_history_and_foreign_context_rejected",()=>{
            using(var f=new DocumentPhaseFixture()){
                IndicesFile(f.Source);var view=IndicesView(f);var request=IndicesRequestFor(view);var descriptor=IndicesProposal(view.Base.Archivo,request,IndicesFields(view.Base.Archivo));
                view.Base.HistorialSinInicio=false;Rejected("CORRECCION_NO_PERMITIDA",()=>IndicesDecision(view,view,request,descriptor));view.Base.HistorialSinInicio=true;
                view.Base.Archivo.EstadoEfecto="INCIERTO";Rejected("CORRECCION_NO_PERMITIDA",()=>IndicesDecision(view,view,request,descriptor));view.Base.Archivo.EstadoEfecto="NO_INICIADO";
                view.EsquemaDisponible=false;Rejected("ESQUEMA_NO_DISPONIBLE",()=>IndicesDecision(view,view,request,descriptor));view.EsquemaDisponible=true;
                view.Base.Lote.ControlArchivos=new CabeceraControlArchivosImportacion();Rejected("CORRECCION_NO_PERMITIDA",()=>IndicesDecision(view,view,request,descriptor));view.Base.Lote.ControlArchivos=null;
                var other=ReceiptClone(view.Base.Lote.Contexto);other.UsuarioRef="999";
                Rejected("ACCESO_DENEGADO",()=>RepositoryHelper("PrepararCorreccionIndices",other,view,view,request,descriptor,new List<string>(),DateTime.UtcNow));
            }
        });
        run("combined_service_confirmation_keeps_pdf_and_does_not_store",()=>{
            using(var f=new DocumentPhaseFixture()){
                var file=IndicesFile(f.Source);file.NombreOriginal="225-Modelo'.pdf";
                var bytes=File.ReadAllBytes(f.Source.Stage.PathFor("30"));var historical=PerfilImportacionJson.Escribir(file.ValoresEfectivos);
                var memory=new IndicesMemoryRepository{View=IndicesView(f)};var names=new NombreMemoryRepository{View=memory.View.Base};memory.Names=names;
                var service=IndicesService(f,memory,names);
                var read=service.ConsultarCorreccionIndices(new ConsultarCorreccionIndicesSolicitud{loteId="20",archivoId="30"});Check(read.elegible&&read.campos.Count==1&&memory.Writes==0,"indices query mutated or denied eligible file");
                var request=IndicesRequestFor(memory.View);
                Rejected("CONFIGURACION_INVALIDA",()=>service.CorregirIndicesArchivo(request));Check(memory.Writes==0,"indices alone persisted invalid filename");
                request.nombrePropuesto="225-Modelo.pdf";var result=service.CorregirIndicesArchivo(request);
                Check(result.versionNombre==1&&result.versionIndices==1&&memory.Writes==1&&names.Writes==0,"combined confirmation split commits");
                Check(memory.View.Base.Vigente.Nombre.Nombre==request.nombrePropuesto&&memory.View.Base.Archivo.IndicesAlmacenamiento.Valores[0].Valor=="COROLLA CROSS SEG","combined projection lost correction");
                Check(PerfilImportacionJson.Escribir(file.ValoresEfectivos)==historical&&File.ReadAllBytes(f.Source.Stage.PathFor("30")).SequenceEqual(bytes)&&file.NombreOriginal=="225-Modelo'.pdf","combined confirmation changed source");
                Check(f.Reservations==0&&f.Stops==0&&f.Source.Writers==0&&f.Source.Starts==0,"combined confirmation started documentary effect");
                var ack=service.CorregirIndicesArchivo(request);Check(ack.versionIndices==1&&memory.Writes==1,"same correction was written twice");
            }
        });
        run("bound_projection_is_immutable_in_command_and_recovery_copy",()=>{
            using(var f=new DocumentAdapterFixture()){
                var file=IndicesFile(f);file.IndicesAlmacenamiento=IndicesCreate(file,"Correcto");
                f.Lot.Snapshot.Reglas.Add(new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="551",FuenteTipo="ARCHIVO",TipoValor="TEXTO"});
                f.Lot.Snapshot.Huella=BitConverter.ToString(PerfilImportacionJson.Huella(new VersionPerfilImportacion{Configuracion=f.Lot.Snapshot.Configuracion,Reglas=f.Lot.Snapshot.Reglas})).Replace("-","").ToLowerInvariant();
                var binding=CorreccionIndicesImportacion.CrearVinculo(file,"50",new string('c',64));f.Attempt.SolicitudHash=binding.SolicitudHash;
                CorreccionIndicesImportacion.ValidarVinculo(file,binding);var command=f.Prepare();
                file.IndicesAlmacenamiento.Valores[0].Valor="tampered";
                Check(command.ValoresAlmacenamiento.Single(v=>v.DestinoRef=="551").Valor=="Correcto","command aliases mutable indices");
                var copy=command.Archivo;CorreccionIndicesImportacion.ValidarVinculo(copy,binding);
                binding.Valores.Single(v=>v.DestinoRef=="551").Valor="otra";Rejected("CORRECCION_NO_PERMITIDA",()=>CorreccionIndicesImportacion.ValidarVinculo(copy,binding));
                var view=new VistaReconciliacionImportacion{Lote=f.Lot,Raiz=f.Root,Archivo=copy,Intento=f.Attempt,Plan=new PlanImportacionCarpetas()};
                var recovery=PlanSegmentadoImportacionJson.ClonarReconciliacion(view);
                Check(recovery.Archivo.IndicesAlmacenamiento.Huella==copy.IndicesAlmacenamiento.Huella,"recovery copy dropped indices");
            }
        });
        run("v1_storage_uses_corrected_index_once_and_preserves_historical_pdf",()=>{
            using(var f=new DocumentAdapterFixture()){
                ConfigureIndicesStorage(f);var bytes=File.ReadAllBytes(f.Stage.PathFor("30"));f.ReloadAdapter();
                var result=f.Run();
                Check(result.Estado=="CONFIRMADO"&&result.ValoresEfectivos.Single(v=>v.DestinoRef=="91").Valor=="0007"&&f.Writers==1&&f.Starts==1&&f.Checkpoints==1,"V1 corrected index did not reach ordinary writer once");
                Check(f.FileRecord.ValoresEfectivos.Single(v=>v.DestinoRef=="91").Valor=="0007'"&&File.ReadAllBytes(f.Stage.PathFor("30")).SequenceEqual(bytes),"V1 corrected storage changed historical source");
                Rejected("CONFIGURACION_INVALIDA",()=>f.Run());Check(f.Writers==1,"V1 repeated completed writer");
            }
        });
        run("v2_storage_and_staging_bind_corrected_values_without_legacy_fallback",()=>{
            using(var f=new AdapterV2Fixture(ConfigureIndicesStorage)){
                var bytes=File.ReadAllBytes(f.Disk.Path);var result=f.Run();
                Check(result.Estado=="CONFIRMADO"&&result.ValoresEfectivos.Single(v=>v.DestinoRef=="91").Valor=="0007"&&f.Writers==1&&f.Starts==1&&f.Gates==1&&f.LegacyStarts==0&&f.LegacySaves==0,"V2 corrected projection lost protocol guarantees");
                Check((string)JObject.Parse(V2Json(f.Prepared))["Inicio"]["ValoresHash"]==CorreccionNombreImportacion.Huella(ProyeccionValoresAlmacenamientoImportacion.Valores(f.Disk.Source.FileRecord)),"V2 durable start used historical invalid index");
                Check(f.Disk.Source.FileRecord.ValoresEfectivos.Single(v=>v.DestinoRef=="91").Valor=="0007'"&&File.ReadAllBytes(f.Disk.Path).SequenceEqual(bytes),"V2 source changed");
            }
        });
        run("v2_recovery_uses_bound_index_even_with_lost_ack_without_writer",()=>{
            foreach(var lost in new[]{false,true})using(var f=new RecoveryV2Fixture(true,true,ConfigureIndicesStorage)){
                f.LostResponse=lost;var before=File.ReadAllBytes(f.Sql.Flow.Disk.Path);
                if(lost){bool withheld=false;try{f.Run();}catch(IOException error){withheld=error.Message=="SYNTHETIC_RECOVERY_RESPONSE_LOSS";}Check(withheld,"fixture did not withhold committed recovery acknowledgement");f.LostResponse=false;}
                var result=f.Run();
                Check(result.Resuelta&&result.Resultado.Estado=="CONFIRMADO"&&result.Resultado.ValoresEfectivos.Single(v=>v.DestinoRef=="91").Valor=="0007"&&f.Sql.Flow.Writers==0,"recovery replaced projected index or repeated writer");
                Check(f.Sql.State.File.ValoresEfectivos.Single(v=>v.DestinoRef=="91").Valor=="0007'"&&File.ReadAllBytes(f.Sql.Flow.Disk.Path).SequenceEqual(before),"recovery changed historical PDF/index");
                Check(f.Run().Repeticion&&f.Sql.Flow.Writers==0,"recovery acknowledgement replay mutated effect");
            }
        });
        Console.WriteLine("DOC132 indices contracts: "+cases+" passed; real projection/service/CAS/JSON/V1/V2/staging with persistence/catalog/writer doubles, no HTTP/SQL");
    }
    static ArchivoImportacionCarpetas IndicesFile(DocumentAdapterFixture f){
        var file=f.FileRecord;
        file.ValoresEfectivos.Add(new ValorReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="551",FuenteTipo="ARCHIVO",TipoValor="TEXTO",Valor="COROLLA CROSS SEG'"});
        return file;
    }
    static IndicesAlmacenamientoImportacion IndicesCreate(ArchivoImportacionCarpetas file,string value){return CorreccionIndicesImportacion.Crear(file,1,new List<ValorIndiceCorregidoImportacion>{new ValorIndiceCorregidoImportacion{CapacidadHash=new string('c',64),DestinoRef="551",Valor=value}});}
    static CorregirIndicesArchivoSolicitud IndicesRequest(){return new CorregirIndicesArchivoSolicitud{loteId="10",archivoId="30",revisionArchivoEsperada=2,revisionLoteEsperada=3,claveOperacion="indices-1",motivo="Corregir valor incompatible",cambios=new List<CambioIndiceImportacion>{new CambioIndiceImportacion{capacidadEsperada=new string('c',64),destinoRef="551",valorAnteriorEsperado="Modelo'",valorPropuesto="Modelo"}}};}
    static List<CampoCorreccionIndiceImportacion> IndicesFields(ArchivoImportacionCarpetas file){return new List<CampoCorreccionIndiceImportacion>{new CampoCorreccionIndiceImportacion{capacidadHash=new string('c',64),destinoRef="551",etiqueta="Modelo",tipo="TEXTO",longitudMaxima=160,obligatorio=true,charset="latin1",valorHistorico=file.ValoresEfectivos.Single(v=>v.DestinoRef=="551").Valor,valorEfectivo=ProyeccionValoresAlmacenamientoImportacion.Valores(file).Single(v=>v.DestinoRef=="551").Valor}};}
    static void ConfigureIndicesStorage(DocumentAdapterFixture f){
        var value=f.FileRecord.ValoresEfectivos.Single(v=>v.DestinoRef=="91");value.Valor="0007'";value.FuenteTipo="ARCHIVO";f.ExpectedHistoricalIndex="0007'";
        f.FileRecord.ValoresPlan=ReceiptClone(f.FileRecord.ValoresEfectivos);
        var rule=f.Lot.Snapshot.Reglas.Single(r=>r.DestinoRef=="91");rule.FuenteTipo="ARCHIVO";rule.ValorConstante=null;f.Rehash();
        f.FileRecord.IndicesAlmacenamiento=CorreccionIndicesImportacion.Crear(f.FileRecord,1,new List<ValorIndiceCorregidoImportacion>{new ValorIndiceCorregidoImportacion{CapacidadHash=new string('c',64),DestinoRef="91",Valor="0007"}});
        f.Attempt.SolicitudHash=CorreccionIndicesImportacion.HashReclamacion(f.FileRecord,new string('b',64));
    }
    static IndicesAlmacenamientoImportacion IndicesProposal(ArchivoImportacionCarpetas file,CorregirIndicesArchivoSolicitud request,List<CampoCorreccionIndiceImportacion> fields){
        try{return (IndicesAlmacenamientoImportacion)typeof(CoordinadorImportacionCarpetas).GetMethod("ProponerIndices",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{file,request,fields});}catch(TargetInvocationException e){throw e.InnerException;}
    }
    static VistaCorreccionIndicesImportacion IndicesView(DocumentPhaseFixture f){return new VistaCorreccionIndicesImportacion{Base=NombreView(f),EsquemaDisponible=true};}
    static CorregirIndicesArchivoSolicitud IndicesRequestFor(VistaCorreccionIndicesImportacion view){var r=IndicesRequest();r.loteId=view.Base.Lote.LoteId;r.archivoId=view.Base.Archivo.ArchivoId;r.revisionArchivoEsperada=view.Base.Archivo.Revision;r.revisionLoteEsperada=view.Base.Lote.Revision;r.versionIndicesEsperada=view.Vigente==null?0:view.Vigente.Indices.Version;r.versionNombreEsperada=view.Base.Vigente==null?0:view.Base.Vigente.Nombre.Version;r.cambios[0].valorAnteriorEsperado=IndicesFields(view.Base.Archivo)[0].valorEfectivo;r.cambios[0].valorPropuesto="COROLLA CROSS SEG";return r;}
    static CorreccionIndicesRegistroImportacion IndicesDecision(VistaCorreccionIndicesImportacion expected,VistaCorreccionIndicesImportacion actual,CorregirIndicesArchivoSolicitud request,IndicesAlmacenamientoImportacion proposal){return (CorreccionIndicesRegistroImportacion)RepositoryHelper("PrepararCorreccionIndices",actual.Base.Lote.Contexto,expected,actual,request,proposal,new List<string>(),new DateTime(2026,12,3,12,0,0,DateTimeKind.Utc));}
    static CoordinadorImportacionCarpetas IndicesService(DocumentPhaseFixture f,IndicesMemoryRepository memory,NombreMemoryRepository names){
        Action<ContextoImportacionCarpetas,SnapshotPerfilImportacionOperativa,ArchivoImportacionCarpetas> validate=(c,s,a)=>{
            try{typeof(ComandoAlmacenamientoCarpetas).GetMethod("ValidarNombreDocumento",BindingFlags.NonPublic|BindingFlags.Static).Invoke(null,new object[]{CorreccionNombreImportacion.NombreEfectivo(a)});foreach(var v in ProyeccionValoresAlmacenamientoImportacion.Valores(a))typeof(ComandoCreacionExpedienteImportacion).GetMethod("TextoLegacy",BindingFlags.NonPublic|BindingFlags.Static).Invoke(null,new object[]{v.Valor,v.DestinoTipo=="TIPOLOGIA"});}catch(TargetInvocationException e){throw e.InnerException;}
        };
        return new CoordinadorImportacionCarpetas(()=>f.Source.Lot.Contexto,f,n=>f.Source.Lot.Contexto,(c,s)=>{},names,(c,s,n)=>new List<string>(),validate,(l,a)=>new AlmacenStagingImportacion(f.Source.Stage.Receipt.Root,f.Source.Stage.Receipt.Limits,l,a,10,200),memory,(c,s,a)=>IndicesFields(a),validate);
    }
    sealed class IndicesMemoryRepository:ICorreccionIndicesImportacionRepository{
        public VistaCorreccionIndicesImportacion View;public NombreMemoryRepository Names;public int Writes;
        public VistaCorreccionIndicesImportacion ConsultarIndices(ContextoImportacionCarpetas c,string l,string a,string key){var clone=ReceiptClone(View);clone.Base.Archivo=CorreccionNombreImportacion.ClonarArchivo(View.Base.Archivo);return clone;}
        public CorreccionIndicesRegistroImportacion CorregirIndices(ContextoImportacionCarpetas c,VistaCorreccionIndicesImportacion expected,CorregirIndicesArchivoSolicitud request,IndicesAlmacenamientoImportacion proposal,List<string> fields,Action authorize){authorize();var record=(CorreccionIndicesRegistroImportacion)RepositoryHelper("PrepararCorreccionIndices",c,expected,View,request,proposal,fields,DateTime.UtcNow);if(View.ResultadoOperacion==null){Writes++;View.ResultadoOperacion=record;View.Vigente=record;View.Base.Archivo.IndicesAlmacenamiento=ReceiptClone(record.Indices);View.Base.Archivo.Revision=record.RevisionArchivo;View.Base.Lote.Revision=record.RevisionLote;if(record.Nombre!=null){View.Base.Vigente=record.Nombre;View.Base.Archivo.NombreAlmacenamiento=ReceiptClone(record.Nombre.Nombre);}if(Names!=null)Names.View=View.Base;}return ReceiptClone(record);}
    }
}
