using System;
using System.IO;
using System.Linq;
using System.Globalization;

public static partial class ImportacionCarpetasBehaviorTests {
    sealed class Sql136ValuesFixture:IDisposable {
        public Sql136Fixture Source;public MySqlImportacionCarpetasRepository Repository;public VistaReevaluacionValoresImportacion View;public bool FailAudit;
        public Sql136ValuesFixture(){
            Sql136Stage="VALUES_PLAN";Source=new Sql136Fixture(false,s=>{s.Configuracion.FondoRef="1";s.Configuracion.InstrumentoRef="1";s.Configuracion.AreaRef="2";s.Configuracion.SerieRef="11";s.Configuracion.SubserieRef="22";s.Configuracion.TipoExpedienteRef="6";s.Configuracion.UnidadDocumentalRef="8";});
            Sql136Stage="VALUES_CONFIRM";Source.Confirm();Sql136Stage="VALUES_RECEIVE";
            // Escenario integral ya admitido por el módulo: recepción real por
            // repositorio y staging, sin activar el control focal del servicio.
            var claim=new ReclamacionImportacionCarpetas{LoteId=Source.Lot.LoteId,RecursoId=Source.FileRecord.ArchivoId,RecursoTipo="ARCHIVO",Fase="RECEPCION",RevisionEsperada=Source.FileRecord.Revision,TokenReclamacion=Guid.NewGuid().ToString("N"),EjecutorRef="WEB_"+Guid.NewGuid().ToString("N"),SolicitudHash=new string('a',64)};
            var attempt=Source.Repository.ReservarIntento(Source.Context,claim);
            Source.FileRecord=Source.Repository.ObtenerArchivo(Source.Context,Source.Lot.LoteId,Source.FileRecord.ArchivoId);
            var store=new AlmacenStagingImportacion(Source.Source.Root,Source.Source.Limits,Source.Lot,Source.FileRecord,10,200);
            using(var stream=new MemoryStream(Source.Source.Pdf)){var receipt=store.Recibir(Source.Context,attempt,stream,Source.FileRecord.BytesPrevistos);Source.FileRecord=Source.Repository.ConfirmarRecepcion(Source.Context,Source.Lot.LoteId,Source.FileRecord.ArchivoId,attempt.IntentoId,claim.TokenReclamacion,receipt);}
            Check(Source.Lot.ControlArchivos==null,"DOC136_VALUES_SQL_FIXTURE_REQUIRES_INTEGRAL_MODE");
            var identity=new IdentidadExpedienteImportacion{OrigenLogico="RA",NivelRef=Source.Context.NivelRef,ExpedienteId=(6000+UInt32.Parse(Source.Lot.LoteId)).ToString(CultureInfo.InvariantCulture),RelacionNivelId=(7000+UInt32.Parse(Source.Lot.LoteId)).ToString(CultureInfo.InvariantCulture)};
            Sql136Execute("INSERT IGNORE INTO remit_dest_interno(id_Remit_Dest_Int,Empresa_Gestion_Documental_id_empresa) VALUES(@actor,@company)","@actor",Source.Context.UsuarioRef,"@company",Source.Context.AmbitoRef);
            Sql136Execute("INSERT IGNORE INTO ra_pro_niveles(id_nivel,estado_nivel,remit_dest_interno_id_Remit_Dest_Int) VALUES(@level,1,@actor)","@level",Source.Context.NivelRef,"@actor",Source.Context.UsuarioRef);
            Sql136Execute("INSERT INTO expediente_archivo(ID_EXPEDIENTE,ID_EMPRESA_EXPEDIENTE,ID_USUARIO_GESTION,estado_expediente_electronico,ID_FONDO,id_instrumento,CODIGO_AREA_TRD,CODIGO_SERIE_TRD,CODIGO_SUB_SERIE_TRD,RA_TIP_EXPE_ID_TIPO_EXPEDIENTE,ID_TIPO_UNIDAD_DOCUMENTAL) VALUES(@id,@company,@actor,2,1,1,2,11,22,6,8)","@id",identity.ExpedienteId,"@company",Source.Context.AmbitoRef,"@actor",Source.Context.UsuarioRef);
            Sql136Execute("INSERT INTO ra_pro_niveles_has_expediente_archivo(id_registro,ra_pro_niveles_id_nivel,expediente_archivo_ID_EXPEDIENTE) VALUES(@id,@level,@exp)","@id",identity.RelacionNivelId,"@level",Source.Context.NivelRef,"@exp",identity.ExpedienteId);
            Sql136Execute("UPDATE ra_integracion_raiz SET estado='EXPEDIENTE_CONFIRMADO',identidad_expediente_doc=@identity,intento_activo_id=NULL,revision=revision+1 WHERE raiz_id=@root AND lote_id=@lot","@identity",PerfilImportacionJson.Escribir(identity),"@root",Source.FileRecord.RaizId,"@lot",Source.Lot.LoteId);
            var rejected=new ResultadoEfectoImportacion{Estado="RECHAZADO",Codigo="VALORES_INCOMPATIBLES",Expediente=identity};
            Sql136Execute("UPDATE ra_integracion_archivo SET estado_efecto='RECHAZADO',resultado_doc=@result,revision=revision+1 WHERE archivo_id=@file","@result",PerfilImportacionJson.Escribir(rejected),"@file",Source.FileRecord.ArchivoId);
            Sql136Execute("UPDATE ra_integracion_lote SET estado='EN_CURSO',revision=revision+1 WHERE lote_id=@lot","@lot",Source.Lot.LoteId);
            Sql136Stage="VALUES_REPOSITORY_READ";Repository=Sql136Repository((point,cn,tx)=>{Sql136Stage=point;if(point=="REEVALUACION_VALORES_AUDITADA"&&FailAudit)throw new InvalidOperationException("DOC136_SQL_VALUES_INJECTED_ROLLBACK");});View=Repository.ObtenerVistaReevaluacionValores(Source.Context,Source.Lot.LoteId,Source.FileRecord.ArchivoId);
        }
        public ReevaluarValoresArchivoSolicitud Request(){return new ReevaluarValoresArchivoSolicitud{loteId=Source.Lot.LoteId,archivoId=Source.FileRecord.ArchivoId,revisionLoteEsperada=View.Valores.Lote.Revision,revisionArchivoEsperada=View.Valores.Archivo.Revision,claveOperacion=Guid.NewGuid().ToString("N")};}
        public long Audits(){return Sql136Count("SELECT COUNT(*) FROM ra_integracion_evento WHERE lote_id=@lot AND accion='REEVALUAR_VALORES'","@lot",Source.Lot.LoteId);}
        public void Dispose(){Source.Dispose();}
    }

    static int RunDoc136ValuesSql(){
        Sql136Stage="VALUES_SCHEMA";
        // Sólo el laboratorio con marca DOC136 ya comprobada llega a este punto.
        // Tablas RA mínimas para la lectura real de relación, propietario y TRD.
        Sql136Execute("CREATE TABLE IF NOT EXISTS remit_dest_interno(id_Remit_Dest_Int INT PRIMARY KEY,Empresa_Gestion_Documental_id_empresa INT NOT NULL) ENGINE=InnoDB");
        Sql136Execute("CREATE TABLE IF NOT EXISTS ra_pro_niveles(id_nivel INT PRIMARY KEY,estado_nivel INT NOT NULL,remit_dest_interno_id_Remit_Dest_Int INT NOT NULL) ENGINE=InnoDB");
        Sql136Execute("CREATE TABLE IF NOT EXISTS ra_pro_permisos_niveles(ra_pro_niveles_id_nivel INT,remit_dest_interno_id_Remit_Dest_Int INT,estado_permiso INT,agregar_expediente INT) ENGINE=InnoDB");
        Sql136Execute("CREATE TABLE IF NOT EXISTS expediente_archivo(ID_EXPEDIENTE INT PRIMARY KEY,ID_EMPRESA_EXPEDIENTE INT,ID_USUARIO_GESTION INT,estado_expediente_electronico INT,ID_FONDO INT,id_instrumento INT,CODIGO_AREA_TRD INT,CODIGO_SERIE_TRD INT,CODIGO_SUB_SERIE_TRD INT,RA_TIP_EXPE_ID_TIPO_EXPEDIENTE INT,ID_TIPO_UNIDAD_DOCUMENTAL INT) ENGINE=InnoDB");
        Sql136Execute("CREATE TABLE IF NOT EXISTS ra_pro_niveles_has_expediente_archivo(id_registro INT PRIMARY KEY,ra_pro_niveles_id_nivel INT,expediente_archivo_ID_EXPEDIENTE INT) ENGINE=InnoDB");
        int count=0;Action<string,Action> run=(name,work)=>{Sql136Stage=name;work();count++;Console.WriteLine("DOC136_SQL_VALUES_PASS "+name);};
        run("fixed_checkpoint_has_audit_and_does_not_start_storage",()=>{using(var f=new Sql136ValuesFixture()){Sql136Stage="VALUES_CANDIDATE_"+(ReevaluacionValoresImportacion.Motivo(f.View)??"OK");var request=f.Request();var pdf=f.Source.Source.Completed().Single();var bytes=File.ReadAllBytes(pdf);var r=f.Repository.GuardarReevaluacionValores(f.Source.Context,f.View,request,new ResultadoEnsayoPerfilImportacion());var now=f.Repository.ObtenerVistaReevaluacionValores(f.Source.Context,request.loteId,request.archivoId);Check(r.estado=="FIJADOS"&&r.codigo=="VALORES_FIJADOS"&&now.Valores.Archivo.ValoresEfectivosFijados&&now.Valores.Archivo.EstadoEfecto=="NO_INICIADO"&&f.Audits()==1&&File.ReadAllBytes(pdf).SequenceEqual(bytes)&&Sql136Count("SELECT COUNT(*) FROM ra_integracion_intento WHERE lote_id=@lot AND fase='ALMACENAR'","@lot",request.loteId)==0,"DOC136_SQL_VALUES_CHECKPOINT_FAILED");}});
        run("new_rejection_is_audited_without_losing_reception",()=>{using(var f=new Sql136ValuesFixture()){var result=new ResultadoEnsayoPerfilImportacion();result.Incidencias.Add(new IncidenciaPerfilImportacion("INDICE:1","DATO_INVALIDO","Synthetic invalid value"));var r=f.Repository.GuardarReevaluacionValores(f.Source.Context,f.View,f.Request(),result);var now=f.Repository.ObtenerVistaReevaluacionValores(f.Source.Context,r.loteId,r.archivoId);Check(r.estado=="RECHAZADO"&&now.Valores.Archivo.EstadoRecepcion=="RECIBIDO"&&!now.Valores.Archivo.ValoresEfectivosFijados&&f.Audits()==1,"DOC136_SQL_VALUES_REJECTION_FAILED");}});
        run("audit_failure_rolls_back_values_and_revisions",()=>{using(var f=new Sql136ValuesFixture()){var before=PerfilImportacionJson.Escribir(f.View);f.FailAudit=true;try{f.Repository.GuardarReevaluacionValores(f.Source.Context,f.View,f.Request(),new ResultadoEnsayoPerfilImportacion());throw new Exception("DOC136_SQL_EXPECTED_ROLLBACK");}catch(PerfilImportacionException){}var now=f.Repository.ObtenerVistaReevaluacionValores(f.Source.Context,f.Source.Lot.LoteId,f.Source.FileRecord.ArchivoId);Check(before==PerfilImportacionJson.Escribir(now)&&f.Audits()==0,"DOC136_SQL_VALUES_ROLLBACK_FAILED");}});
        run("discarded_commit_reply_is_queried_and_replayed_once",()=>{using(var f=new Sql136ValuesFixture()){var request=f.Request();var result=f.Repository.GuardarReevaluacionValores(f.Source.Context,f.View,request,new ResultadoEnsayoPerfilImportacion());var read=f.Repository.ConsultarResultadoReevaluacionValores(f.Source.Context,new ConsultarResultadoReevaluacionValoresSolicitud{loteId=request.loteId,archivoId=request.archivoId,claveOperacion=request.claveOperacion});var replay=f.Repository.GuardarReevaluacionValores(f.Source.Context,f.View,request,null);Check(read.estado=="REGISTRADO"&&PerfilImportacionJson.Escribir(read.resultado)==PerfilImportacionJson.Escribir(result)&&PerfilImportacionJson.Escribir(replay)==PerfilImportacionJson.Escribir(result)&&f.Audits()==1,"DOC136_SQL_VALUES_REPLAY_FAILED");}});
        run("changed_revision_does_not_publish_values",()=>{using(var f=new Sql136ValuesFixture()){var r=f.Request();Sql136Execute("UPDATE ra_integracion_archivo SET revision=revision+1 WHERE archivo_id=@file","@file",r.archivoId);Rejected("CONFLICTO_REVISION",()=>f.Repository.GuardarReevaluacionValores(f.Source.Context,f.View,r,new ResultadoEnsayoPerfilImportacion()));Check(f.Audits()==0,"DOC136_SQL_VALUES_STALE_WROTE_AUDIT");}});
        run("documentary_history_disqualifies_reevaluation",()=>{using(var f=new Sql136ValuesFixture()){Sql136Execute("UPDATE ra_integracion_intento SET fase='ALMACENAR' WHERE lote_id=@lot","@lot",f.Source.Lot.LoteId);var now=f.Repository.ObtenerVistaReevaluacionValores(f.Source.Context,f.Source.Lot.LoteId,f.Source.FileRecord.ArchivoId);Check(!now.HistorialSinInicio&&ReevaluacionValoresImportacion.Motivo(now)=="OPERACION_DOCUMENTAL_REGISTRADA"&&f.Audits()==0,"DOC136_SQL_VALUES_HISTORY_IGNORED");}});
        Console.WriteLine("DOC136_SQL_VALUES_CASES="+count);return 0;
    }
}
