using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Newtonsoft.Json.Linq;

// Amplía el harness existente. Sus dobles no acreditan transacciones MySQL reales.
public static partial class ImportacionCarpetasBehaviorTests {
    public static void RunNombreCorreccion(){
        NombreSchemaCases();
        int cases=0;Action<string,Action> run=(name,body)=>{body();cases++;Console.WriteLine("DOC130 "+name+": passed");};
        run("historical_canonical_contracts",()=>{
            var golden=JObject.Parse(File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"doc130-compatibilidad.json")));
            Func<string,string> text=n=>(string)golden[n]["canonical"];
            Check(PerfilImportacionJson.Escribir(PerfilImportacionJson.Leer<LoteImportacionCarpetas>(text("Lot")))==text("Lot"),"DOC130 lot representation changed");
            Check(PerfilImportacionJson.Escribir(PerfilImportacionJson.Leer<RaizImportacionCarpetas>(text("Root")))==text("Root"),"DOC130 root representation changed");
            Check(PerfilImportacionJson.Escribir(PerfilImportacionJson.Leer<ArchivoImportacionCarpetas>(text("FileRecord")))==text("FileRecord"),"DOC130 file representation changed");
            Check(PerfilImportacionJson.Escribir(PerfilImportacionJson.Leer<IntentoImportacionCarpetas>(text("Attempt")))==text("Attempt"),"DOC130 attempt representation changed");
            var plan=PerfilImportacionJson.Leer<PlanImportacionCarpetas>(text("Plan"));
            Check(PerfilImportacionJson.Escribir(plan)==text("Plan")&&Hex(PerfilImportacionJson.HuellaPlan(plan))==(string)golden["Plan"]["planHash"],"DOC130 historical plan/hash changed");
            Check(V2Json(V2("Leer",text("V2")))==text("V2"),"DOC130 historical V2 changed");
        });
        run("invalid_names_no_normalization",()=>{
            foreach(var name in new[]{"x'.pdf","x\".pdf","../x.pdf","a\\x.pdf","a/b.pdf","x.pdf ","x.pdf.","CON.pdf","aux.PDF","COM1.pdf","LPT².pdf","x\n.pdf","x.exe",new string('x',252)+".pdf"})
                Rejected("NOMBRE_ARCHIVO_INVALIDO",()=>CorreccionNombreImportacion.ValidarPropuesto(name));
            CorreccionNombreImportacion.ValidarPropuesto("225-Órdenes 000123.pdf");
            CorreccionNombreImportacion.ValidarPropuesto(new string('x',156)+".pdf");
            Rejected("NOMBRE_ARCHIVO_INVALIDO",()=>CorreccionNombreImportacion.ValidarPropuesto(new string('x',157)+".pdf"));
        });
        run("name_projection_preserves_original_and_typology",()=>{
            using(var f=new DocumentAdapterFixture()){
                f.FileRecord.ValoresEfectivos.Add(new ValorReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="92",Valor=f.FileRecord.NombreOriginal,TipoValor="TEXTO",FuenteTipo="ARCHIVO"});
                var before=PerfilImportacionJson.Escribir(f.FileRecord);
                f.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",1,"corregido.pdf",new List<string>{"92"});
                var values=CorreccionNombreImportacion.ValoresAlmacenamiento(f.FileRecord);
                Check(values.Single(v=>v.DestinoRef=="92").Valor=="corregido.pdf"&&values.Single(v=>v.DestinoTipo=="TIPOLOGIA").Valor=="9","DOC130 projection changed classification");
                Check(before==PerfilImportacionJson.Escribir(f.FileRecord),"DOC130 original JSON changed");
                values.Clear();Check(f.FileRecord.ValoresEfectivos.Count==3,"DOC130 projection aliases original values");
                var binding=CorreccionNombreImportacion.CrearVinculo(f.FileRecord,"50",new string('b',64));
                CorreccionNombreImportacion.ValidarVinculo(f.FileRecord,binding);
                binding.ValoresAlmacenamiento[0].Valor="bad";
                Rejected("CORRECCION_NO_PERMITIDA",()=>CorreccionNombreImportacion.ValidarVinculo(f.FileRecord,binding));
            }
        });
        run("projection_rejects_repurposed_mapping",()=>{
            using(var f=new DocumentAdapterFixture()){
                f.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",1,"corregido.pdf",new List<string>{"91"});
                Rejected("CORRECCION_NO_PERMITIDA",()=>CorreccionNombreImportacion.ValoresAlmacenamiento(f.FileRecord));
            }
        });
        run("model_index_551_with_apostrophe_rejects_rename_without_mutation",()=>{
            using(var f=new DocumentPhaseFixture()){
                var file=f.Source.FileRecord;
                file.NombreOriginal="225-ORDENES-0001-COROLLA CROSS SEG'.pdf";
                file.ValoresEfectivos.Add(new ValorReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="92",Valor=file.NombreOriginal,TipoValor="TEXTO",FuenteTipo="ARCHIVO"});
                file.ValoresEfectivos.Add(new ValorReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="551",Valor="COROLLA CROSS SEG'",TipoValor="TEXTO",FuenteTipo="ARCHIVO"});
                f.Source.Lot.Snapshot.Reglas.Add(new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="92",FuenteTipo="ARCHIVO",Extraccion="COMPLETO",TipoValor="TEXTO",LongitudMaxima=160});
                f.Source.Lot.Snapshot.Reglas.Add(new ReglaPerfilImportacion{DestinoTipo="INDICE_GABINETE",DestinoRef="551",FuenteTipo="ARCHIVO",Extraccion="SEGMENTO",Separador="-",Posicion=3,QuitarExtension=true,TipoValor="TEXTO",LongitudMaxima=160});
                f.Source.Lot.Snapshot.Huella=BitConverter.ToString(PerfilImportacionJson.Huella(new VersionPerfilImportacion{Configuracion=f.Source.Lot.Snapshot.Configuracion,Reglas=f.Source.Lot.Snapshot.Reglas})).Replace("-","").ToLowerInvariant();
                var repository=new NombreMemoryRepository{View=NombreView(f)};
                var before=PerfilImportacionJson.Escribir(repository.View);
                var pdf=File.ReadAllBytes(f.Source.Stage.PathFor("30"));
                int projectionChecks=0,originalOpens=0;
                var coordinator=new CoordinadorImportacionCarpetas(()=>f.Source.Lot.Contexto,f,n=>f.Source.Lot.Contexto,(c,s)=>{},repository,
                    (c,s,n)=>new List<string>{"92"},
                    (c,s,projected)=>{
                        projectionChecks++;
                        Check(CorreccionNombreImportacion.NombreEfectivo(projected)=="corregido.pdf","DOC132 proposed name was not projected");
                        var values=CorreccionNombreImportacion.ValoresAlmacenamiento(projected);
                        Check(values.Single(v=>v.DestinoRef=="92").Valor=="corregido.pdf","DOC132 automatic NOMBRE no longer follows corrected name");
                        var model=values.Single(v=>v.DestinoRef=="551");
                        Check(model.Valor=="COROLLA CROSS SEG'"&&model.TipoValor=="TEXTO","DOC132 rename silently changed MODELO");
                        // Catalog I/O is doubled; execute its real legacy text guard.
                        var guard=typeof(ComandoCreacionExpedienteImportacion).GetMethod("TextoLegacy",System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Static);
                        try{guard.Invoke(null,new object[]{model.Valor,false});}
                        catch(System.Reflection.TargetInvocationException error){throw error.InnerException;}
                    },
                    (l,a)=>{originalOpens++;throw new Exception("DOC132 invalid index reached retained original");});
                var request=NombreRequest(repository.View);
                CorreccionNombreImportacion.ValidarPropuesto(request.nombrePropuesto);
                MessageFailure(()=>coordinator.CorregirNombreArchivo(request),"CONFIGURACION_INVALIDA","TEXTO_LEGACY_INVALIDO");
                Check(projectionChecks==1&&repository.Writes==0&&repository.View.Vigente==null&&repository.View.ResultadoOperacion==null&&repository.View.Archivo.NombreAlmacenamiento==null&&file.NombreAlmacenamiento==null,"DOC132 rejected MODELO correction persisted a name");
                Check(PerfilImportacionJson.Escribir(repository.View)==before&&originalOpens==0&&File.ReadAllBytes(f.Source.Stage.PathFor("30")).SequenceEqual(pdf),"DOC132 rejected MODELO correction changed original/history/bytes");
                Check(f.Reservations==0&&f.Stops==0&&f.Source.Starts==0&&f.Source.Writers==0&&f.Source.Checkpoints==0,"DOC132 rejected MODELO correction started documentary effects");
            }
        });
        run("reconciliation_clone_keeps_private_binding",()=>{
            using(var f=new DocumentPhaseFixture()){
                f.Source.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",1,"corregido.pdf",new List<string>());
                var view=new VistaReconciliacionImportacion{Lote=f.Source.Lot,Raiz=f.Source.Root,Archivo=f.Source.FileRecord,Intento=new IntentoImportacionCarpetas(),Plan=f.Plan};
                var copy=PlanSegmentadoImportacionJson.ClonarReconciliacion(view);
                Check(CorreccionNombreImportacion.NombreEfectivo(copy.Archivo)=="corregido.pdf","DOC130 reconciliation drops private binding");
                copy.Archivo.NombreAlmacenamiento.Nombre="changed.pdf";
                Check(CorreccionNombreImportacion.NombreEfectivo(f.Source.FileRecord)=="corregido.pdf","DOC130 reconciliation aliases private binding");
            }
        });
        run("immutable_command_and_v2_name_binding",()=>{
            using(var f=new DocumentAdapterFixture()){
                f.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",1,"corregido.pdf",new List<string>());
                var command=f.Prepare();f.FileRecord.NombreAlmacenamiento.Nombre="changed.pdf";
                Check(command.NombreEfectivo=="corregido.pdf"&&command.Archivo.NombreOriginal==f.FileRecord.NombreOriginal,"DOC130 command name is mutable");
                command.Archivo.NombreAlmacenamiento.Nombre="again.pdf";
                Check(command.NombreEfectivo=="corregido.pdf","DOC130 getter leaks name reference");
                var doc=V2("Preparar",command,V2Original(f),Math.Max(1U,f.Lot.Revision));
                Check((string)JObject.Parse(V2Json(doc))["Inicio"]["ValoresHash"]==CorreccionNombreImportacion.Huella(command.ValoresAlmacenamiento),"DOC130 V2 uses another projection");
            }
        });
        run("claim_hash_binds_name_without_automatic_index",()=>{
            using(var f=new DocumentAdapterFixture()){
                f.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",1,"primero.pdf",new List<string>());
                var binding=CorreccionNombreImportacion.CrearVinculo(f.FileRecord,"50",new string('b',64));
                var first=binding.SolicitudHash;
                f.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",2,"segundo.pdf",new List<string>());
                Check(CorreccionNombreImportacion.HashReclamacion(f.FileRecord,new string('b',64))!=first,"DOC130 filename absent from reservation hash without NOMBRE");
                binding.Nombre=f.FileRecord.NombreAlmacenamiento;
                Rejected("CORRECCION_NO_PERMITIDA",()=>CorreccionNombreImportacion.ValidarVinculo(f.FileRecord,binding));
            }
        });
        run("corrected_copy_one_writer_same_bytes",()=>{
            using(var f=new DocumentAdapterFixture("corregido.pdf")){
                var original=PerfilImportacionJson.Escribir(f.FileRecord);
                f.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",1,"corregido.pdf",new List<string>());
                var result=f.Run();
                Check(result.Estado=="CONFIRMADO"&&f.Writers==1&&Path.GetFileName(f.CopyPath)=="corregido.pdf","DOC130 corrected copy was not confirmed once");
                Check(f.FileRecord.NombreOriginal==PerfilImportacionJson.Leer<ArchivoImportacionCarpetas>(original).NombreOriginal,"DOC130 original name overwritten");
            }
        });
        run("eligibility_preserves_stop_and_rejects_effects",()=>{
            using(var f=new DocumentPhaseFixture()){
                var v=NombreView(f);v.Lote.Estado="DETENIDO";v.Lote.DetencionSolicitada=true;
                Check(CorreccionNombreImportacion.MotivoBloqueo(v)==null,"DOC130 stopped lot cannot correct");
                var changes=new Action<VistaCorreccionNombreImportacion>[] {x=>x.EsquemaDisponible=false,x=>x.HayEscritoresOIncertidumbre=true,x=>x.HistorialSinInicio=false,x=>x.Archivo.IntentoActivoId="50",x=>x.Archivo.EstadoEfecto="INCIERTO",x=>x.Archivo.EstadoEfecto="COMPLETADO",x=>x.Raiz.IntentoActivoId="51",x=>x.Archivo.Resultado=new ResultadoEfectoImportacion(),x=>x.Archivo.EstadoRecepcion="PENDIENTE"};
                foreach(var change in changes){var c=ReceiptClone(v);change(c);Check(CorreccionNombreImportacion.MotivoBloqueo(c)!=null,"DOC130 incompatible effect accepted");}
            }
        });
        run("incompatible_projection_rejected_before_reservation",()=>{
            using(var f=new DocumentPhaseFixture()){
                int validations=0;f.Source.FileRecord.NombreAlmacenamiento=CorreccionNombreImportacion.CrearNombre("30",1,"corregido.pdf",new List<string>());
                var coordinator=new CoordinadorImportacionCarpetas(()=>f.Source.Lot.Contexto,f,n=>f.Source.Lot.Contexto,(c,s)=>{},(c,l,r)=>f.View(),(c,l,a)=>CorreccionNombreImportacion.ClonarArchivo(f.Source.FileRecord),(c,s)=>null,(l,a)=>new AlmacenStagingImportacion(f.Source.Stage.Receipt.Root,f.Source.Stage.Receipt.Limits,l,a,10,200),s=>f.Source.Adapter,(c,s,a)=>{validations++;throw new PerfilImportacionException("CONFIGURACION_INVALIDA","synthetic");});
                Rejected("CONFIGURACION_INVALIDA",()=>coordinator.AlmacenarArchivo("20","30",f.OriginalRevision,"corrected-preflight"));
                Check(validations==1&&f.Reservations==0&&f.Source.Writers==0,"DOC130 invalid projection consumed reservation or writer");
            }
        });
        run("cas_and_idempotent_result_after_later_revision",()=>{
            using(var f=new DocumentPhaseFixture()){
                var v=NombreView(f);var s=NombreRequest(v);var before=PerfilImportacionJson.Escribir(v);
                var record=NombreDecision(v,v,s);
                Check(record.Nombre.Version==1&&record.RevisionArchivo==v.Archivo.Revision+1&&before==PerfilImportacionJson.Escribir(v),"DOC130 decision mutates input");
                var newer=ReceiptClone(v);newer.Archivo.Revision++;newer.Lote.Revision++;
                Rejected("CONFLICTO_REVISION",()=>NombreDecision(v,newer,s));
                newer.ResultadoOperacion=record;newer.Archivo.EstadoEfecto="COMPLETADO";
                Check(NombreDecision(v,newer,s).Nombre.Version==1,"DOC130 replay consumes another revision");
                s.nombrePropuesto="other.pdf";Rejected("OPERACION_REUTILIZADA",()=>NombreDecision(v,newer,s));
            }
        });
        run("second_correction_same_revision_has_one_winner",()=>{
            foreach(bool secondWins in new[]{false,true})using(var f=new DocumentPhaseFixture()){
                var initial=NombreView(f);var first=NombreDecision(initial,initial,NombreRequest(initial));
                initial.Vigente=first;initial.Archivo.Revision=first.RevisionArchivo;initial.Lote.Revision=first.RevisionLote;
                var expected=ReceiptClone(initial);var a=NombreRequest(expected);a.claveOperacion="race-a";a.nombrePropuesto="race-a.pdf";
                var b=ReceiptClone(a);b.claveOperacion="race-b";b.nombrePropuesto="race-b.pdf";
                var winning=secondWins?b:a;var losing=secondWins?a:b;
                var record=NombreDecision(expected,expected,winning);var current=ReceiptClone(expected);
                current.Vigente=record;current.Archivo.Revision=record.RevisionArchivo;current.Lote.Revision=record.RevisionLote;
                Rejected("CONFLICTO_REVISION",()=>NombreDecision(expected,current,losing));
                Check(record.Nombre.Version==2&&record.Nombre.Nombre==winning.nombrePropuesto&&expected.Vigente.Nombre.Version==1,"DOC130 second correction changed winner/history");
            }
        });
        run("other_owner_same_company_cannot_read_or_correct",()=>{
            using(var f=new DocumentPhaseFixture()){
                var repository=new NombreMemoryRepository{View=NombreView(f)};var other=ReceiptClone(f.Source.Lot.Contexto);
                other.UsuarioRef=other.UsuarioRef=="1"?"2":"1";int destinationReads=0,originalOpens=0;
                var authority=new ControlRepository{Lot=f.Source.Lot,Root=f.Source.Root,File=f.Source.FileRecord};
                var coordinator=new CoordinadorImportacionCarpetas(()=>other,authority,n=>{destinationReads++;return f.Source.Lot.Contexto;},(c,s)=>{},repository,(c,s,n)=>new List<string>(),(c,s,a)=>{},(l,a)=>{originalOpens++;return null;});
                Check(other.AmbitoRef==f.Source.Lot.Contexto.AmbitoRef&&other.PuedeImportar,"DOC130 same-company fixture invalid");
                Rejected("ACCESO_DENEGADO",()=>coordinator.ConsultarCorreccionNombre(new ConsultarCorreccionNombreSolicitud{loteId="20",archivoId="30"}));
                Rejected("ACCESO_DENEGADO",()=>coordinator.CorregirNombreArchivo(NombreRequest(repository.View)));
                Check(repository.Reads==0&&repository.Writes==0&&destinationReads==0&&originalOpens==0&&authority.Reservations==0&&f.Source.Writers==0,"DOC130 other owner reached private data or effect");
            }
        });
        run("close_unstarted_correct_then_store_once",()=>{
            using(var f=new DocumentPhaseFixture()){
                var path=f.Source.Stage.PathFor("30");var bytes=File.ReadAllBytes(path);var originalName=f.Source.FileRecord.NombreOriginal;
                f.AfterReserve=()=>f.Allowed=false;f.Run();f.Allowed=true;f.AfterReserve=null;
                Check(f.Source.Attempt.Estado=="RESERVADO"&&f.Source.Attempt.Resultado==null&&f.Source.Starts==0&&f.Source.Writers==0,"DOC130 recovery fixture already started");
                f.Plan.Resultado.Elementos.Clear();f.Plan.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="RAIZ",RaizIdCliente=f.Source.Root.ClienteRaizId,Valores=ReceiptClone(f.Source.Root.ValoresPlan)});
                f.Plan.Resultado.Elementos.Add(new ValoresElementoImportacion{Ambito="ARCHIVO",RaizIdCliente=f.Source.Root.ClienteRaizId,ArchivoIdCliente=f.Source.FileRecord.ClienteArchivoId,Valores=ReceiptClone(f.Source.FileRecord.ValoresPlan)});
                Func<VistaReconciliacionImportacion> view=()=>new VistaReconciliacionImportacion{Lote=f.Source.Lot,Plan=f.Plan,Raiz=f.Source.Root,Archivo=f.Source.FileRecord,Intento=f.Source.Attempt};
                var repository=new NombreMemoryRepository{View=NombreView(f)};repository.View.HistorialSinInicio=false;int closeWrites=0,closeEvents=0;
                var names=new CoordinadorImportacionCarpetas(()=>f.Source.Lot.Contexto,f,n=>f.Source.Lot.Contexto,(c,s)=>{},repository,(c,s,n)=>new List<string>(),(c,s,a)=>{},(l,a)=>new AlmacenStagingImportacion(f.Source.Stage.Receipt.Root,f.Source.Stage.Receipt.Limits,l,a,10,200));
                Rejected("OPERACION_EN_CURSO",()=>names.CorregirNombreArchivo(NombreRequest(repository.View)));Check(repository.Writes==0,"DOC130 correction bypassed active reservation");
                var recovery=new CoordinadorImportacionCarpetas(()=>f.Source.Lot.Contexto,f,n=>f.Source.Lot.Contexto,(c,s)=>{},(c,l,i)=>PlanSegmentadoImportacionJson.ClonarReconciliacion(view()),v=>{throw new Exception("Unexpected documentary verification");},(v,r)=>{throw new Exception("Unexpected documentary save");},expected=>{
                    var result=(ResultadoEfectoImportacion)RepositoryHelper("PersistirCierreReservaSinInicio",expected,view(),1,0,0,new DateTime(2026,12,1,0,0,0,DateTimeKind.Utc),new Func<string,object[],int>((sql,args)=>{closeWrites++;Check(sql.StartsWith("UPDATE ra_integracion_")&&!sql.Contains("SET detencion_solicitada"),"DOC130 close changes document or stop");return 1;}),new Action<ResultadoEfectoImportacion>(r=>closeEvents++));
                    f.Source.Attempt.Estado="RECHAZADO";f.Source.Attempt.Resultado=ReceiptClone(result);f.Source.Attempt.FinUtc="2026-12-01T00:00:00Z";
                    f.Source.FileRecord.EstadoEfecto="NO_INICIADO";f.Source.FileRecord.IntentoActivoId=null;f.Source.FileRecord.Revision++;f.Source.Lot.Revision++;return result;
                });
                var closed=recovery.CerrarReservaSinInicio(new ReconciliarRecursoImportacionSolicitud{loteId="20",intentoId="50",revisionEsperada=f.Source.Lot.Revision});
                var oldAttempt=ReceiptClone(f.Source.Attempt);
                Check(closed.resuelta&&closed.codigo=="RESERVA_CERRADA_SIN_INICIO"&&closeWrites==3&&closeEvents==1&&f.Source.Starts==0&&f.Source.Writers==0,"DOC130 recovery did not close without effect");
                Check(oldAttempt.Estado=="RECHAZADO"&&oldAttempt.Resultado.Codigo=="RESERVA_CERRADA_SIN_INICIO"&&oldAttempt.Resultado.DocumentoId==null&&oldAttempt.Resultado.InventarioId==null&&File.ReadAllBytes(path).SequenceEqual(bytes),"DOC130 close fabricated document or changed original");
                Rejected("CORRECCION_NO_PERMITIDA",()=>names.CorregirNombreArchivo(NombreRequest(repository.View)));
                // History loading is a persistence double. Feed only the proof
                // produced above, not eligibility inferred from idle file state.
                repository.View.HistorialSinInicio=oldAttempt.EjecutorRef=="WEB_DOCUMENTO"&&oldAttempt.FinUtc!=null&&oldAttempt.Resultado.Codigo=="RESERVA_CERRADA_SIN_INICIO"&&closeEvents==1;
                var corrected=names.CorregirNombreArchivo(NombreRequest(repository.View));
                Check(corrected.versionCorreccion==1&&repository.Writes==1&&f.Source.Writers==0,"DOC130 correction resumed storage");
                // Persistence is a double: hydrate the saved descriptor before a
                // separately requested fresh attempt. The original stays on disk.
                f.Source.FileRecord.NombreAlmacenamiento=ReceiptClone(repository.View.Vigente.Nombre);
                var baseHash=new string('d',64);f.Source.Attempt=new IntentoImportacionCarpetas{IntentoId="51",LoteId="20",RaizId="40",ArchivoId="30",Fase="ALMACENAR",Estado="RESERVADO",EjecutorRef="WEB_DOCUMENTO",EsNuevaReserva=true,TokenReclamacion=new string('e',32),SolicitudHash=CorreccionNombreImportacion.HashReclamacion(f.Source.FileRecord,baseHash)};
                f.Source.FileRecord.EstadoEfecto="EN_CURSO";f.Source.FileRecord.IntentoActivoId="51";f.Source.FileRecord.Revision++;f.Source.Lot.Revision++;
                var binding=CorreccionNombreImportacion.CrearVinculo(f.Source.FileRecord,"51",baseHash);CorreccionNombreImportacion.ValidarVinculo(f.Source.FileRecord,binding);
                f.Source.ReloadAdapter(); // New request uses the corrected immutable staging descriptor.
                var stored=f.Source.Run();
                Check(stored.Estado=="CONFIRMADO"&&f.Source.Writers==1&&f.Source.Starts==1&&f.Source.Checkpoints==1&&f.Source.FileRecord.EstadoEfecto=="COMPLETADO"&&Path.GetFileName(f.Source.CopyPath)=="corregido.pdf","DOC130 recovered correction did not store exactly once");
                Check(f.Source.FileRecord.NombreOriginal==originalName&&File.ReadAllBytes(path).SequenceEqual(bytes)&&oldAttempt.Estado=="RECHAZADO"&&f.Source.Attempt.IntentoId=="51"&&binding.Nombre.Version==1&&f.Source.Root.IdentidadExpediente.ExpedienteId=="60"&&f.Source.Root.IdentidadExpediente.RelacionNivelId=="70","DOC130 recovery changed original/expedition or reused closed attempt");
            }
        });
        run("service_authority_and_correction_do_not_store_or_resume",()=>{
            using(var f=new DocumentPhaseFixture()){
                f.Source.Lot.Estado="DETENIDO";f.Source.Lot.DetencionSolicitada=true;
                var repository=new NombreMemoryRepository{View=NombreView(f)};bool allowed=true,validProjection=true;
                var coordinator=new CoordinadorImportacionCarpetas(()=>f.Source.Lot.Contexto,f,n=>f.Source.Lot.Contexto,(c,s)=>{if(!allowed)throw new PerfilImportacionException("ACCESO_DENEGADO","fixture");},repository,(c,s,n)=>new List<string>(),(c,s,a)=>{if(!validProjection)throw new PerfilImportacionException("CONFIGURACION_INVALIDA","fixture");Check(CorreccionNombreImportacion.NombreEfectivo(a)=="corregido.pdf","DOC130 preview lacks corrected name");},(l,a)=>new AlmacenStagingImportacion(f.Source.Stage.Receipt.Root,f.Source.Stage.Receipt.Limits,l,a,10,200));
                var read=coordinator.ConsultarCorreccionNombre(new ConsultarCorreccionNombreSolicitud{loteId="20",archivoId="30"});
                Check(read.elegible,"DOC130 eligible retained original rejected");
                var s=NombreRequest(repository.View);validProjection=false;Rejected("CONFIGURACION_INVALIDA",()=>coordinator.CorregirNombreArchivo(s));Check(repository.Writes==0&&f.Reservations==0,"DOC130 invalid historical index consumed correction/reservation");validProjection=true;var result=coordinator.CorregirNombreArchivo(s);
                Check(result.versionCorreccion==1&&repository.Writes==1&&f.Source.Writers==0&&f.Reservations==0&&f.Stops==0&&f.Source.Lot.DetencionSolicitada,"DOC130 correction starts documentary effect");
                allowed=false;Rejected("ACCESO_DENEGADO",()=>coordinator.ConsultarCorreccionNombre(new ConsultarCorreccionNombreSolicitud{loteId="20",archivoId="30"}));
                Check(repository.Writes==1,"DOC130 revoked permission wrote");
            }
        });
        Console.WriteLine("DOC130 correction behavior: "+cases+" passed; no HTTP or database connection");
    }
    static VistaCorreccionNombreImportacion NombreView(DocumentPhaseFixture f){return new VistaCorreccionNombreImportacion{Lote=f.Source.Lot,Raiz=f.Source.Root,Archivo=f.Source.FileRecord,EsquemaDisponible=true,HistorialSinInicio=true};}
    static CorregirNombreArchivoSolicitud NombreRequest(VistaCorreccionNombreImportacion v){return new CorregirNombreArchivoSolicitud{loteId=v.Lote.LoteId,archivoId=v.Archivo.ArchivoId,revisionArchivoEsperada=v.Archivo.Revision,revisionLoteEsperada=v.Lote.Revision,versionCorreccionEsperada=v.Vigente==null?0:v.Vigente.Nombre.Version,claveOperacion="correct-name-1",nombrePropuesto="corregido.pdf",motivo="Corregir nombre incompatible"};}
    static CorreccionNombreRegistroImportacion NombreDecision(VistaCorreccionNombreImportacion expected,VistaCorreccionNombreImportacion current,CorregirNombreArchivoSolicitud request){return (CorreccionNombreRegistroImportacion)RepositoryHelper("PrepararCorreccionNombre",current.Lote.Contexto,expected,current,request,new List<string>(),new DateTime(2026,11,30,12,0,0,DateTimeKind.Utc));}
    sealed class NombreMemoryRepository:ICorreccionNombreImportacionRepository {
        public VistaCorreccionNombreImportacion View;public int Reads,Writes;
        public VistaCorreccionNombreImportacion ConsultarCorreccion(ContextoImportacionCarpetas c,string l,string a,string key){Reads++;return ReceiptClone(View);}
        public CorreccionNombreRegistroImportacion CorregirNombre(ContextoImportacionCarpetas c,VistaCorreccionNombreImportacion expected,CorregirNombreArchivoSolicitud request,List<string> fields,Action authorize){authorize();var record=NombreDecision(expected,View,request);if(View.ResultadoOperacion==null){Writes++;View.ResultadoOperacion=record;View.Vigente=record;View.Archivo.Revision=record.RevisionArchivo;View.Lote.Revision=record.RevisionLote;}return ReceiptClone(record);}
    }
}
