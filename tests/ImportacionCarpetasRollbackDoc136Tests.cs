using System;
using System.IO;
using System.Linq;
using System.Reflection;
using Newtonsoft.Json;

public static partial class ImportacionCarpetasBehaviorTests {
    static object Rollback136Object(object value,Type type){return JsonConvert.DeserializeObject(PerfilImportacionJson.Escribir(value),type);}
    static object Rollback136Invoke(MethodInfo method,params object[] values){try{return method.Invoke(null,values);}catch(TargetInvocationException e){throw e.InnerException;}}
    static void Rollback136Denied(Action action){bool denied=false;try{action();}catch(Exception e){denied=e.GetType().Name=="PerfilImportacionException";}Check(denied,"DOC136_RETURN_ACCEPTED_INVALID_EVIDENCE");}
    public static void RunDoc136RollbackReaders(string[] paths){
        Check(paths.Length==2,"DOC136_RETURN_REQUIRES_TWO_ASSEMBLIES");
        foreach(var path in paths){
            var assembly=Assembly.Load(File.ReadAllBytes(Path.GetFullPath(path)));const string prefix="GestionDocumental_Docuarchi.net.";var repository=assembly.GetType(prefix+"MySqlImportacionCarpetasRepository",true);var flags=BindingFlags.Static|BindingFlags.Public|BindingFlags.NonPublic;
            Check(assembly.GetType(prefix+"IReclamacionRecepcionProtegidaRepository",true).IsAssignableFrom(repository),"DOC136_RETURN_MISSING_FENCING_PORT");
            var claim=repository.GetMethod("ValidarReclamacionRecepcionProtegida",flags);Check(claim!=null,"DOC136_RETURN_MISSING_FENCING_GUARD");
            using(var f=new ReceiptFixture()){
                var lot=ReceiptClone(f.Repository.Lot);var file=ReceiptClone(f.Repository.File);file.EstadoRecepcion="RECIBIENDO";file.IntentoActivoId="50";file.Revision=2;
                var attempt=new IntentoImportacionCarpetas{IntentoId="50",LoteId="20",RaizId="40",ArchivoId="30",Fase="RECEPCION",Estado="EN_CURSO",TokenReclamacion=new string('a',32),EjecutorRef="WEB_R1_"+new string('b',32)};
                Action validate=()=>Rollback136Invoke(claim,Rollback136Object(lot,claim.GetParameters()[0].ParameterType),Rollback136Object(file,claim.GetParameters()[1].ParameterType),Rollback136Object(attempt,claim.GetParameters()[2].ParameterType),"50",new string('a',32),2u);
                validate();attempt.EjecutorRef="WEB_OLD";Rollback136Denied(validate);attempt.EjecutorRef="WEB_R1_"+new string('b',32);file.Revision++;Rollback136Denied(validate);file.Revision--;attempt.TokenReclamacion=new string('c',32);Rollback136Denied(validate);
            }
            using(var f=new Doc136RecoveryFixture(1)){
                var request=f.Command("CERRAR_SIN_EFECTOS",new string('a',32));f.Service.RecuperarRecepcion(request);var record=f.Repository.RecoveryRecords[request.claveOperacion];var validator=repository.GetMethod("ValidarRegistroRecuperacionRecepcion",flags);
                Action validate=()=>Rollback136Invoke(validator,Rollback136Object(record,validator.GetParameters()[0].ParameterType),Rollback136Object(f.State.Lot,validator.GetParameters()[1].ParameterType),Rollback136Object(f.State.File,validator.GetParameters()[2].ParameterType),request.claveOperacion,record.SolicitudHash);
                validate();record.ContextoHash=new string('0',64);Rollback136Denied(validate);
            }
            foreach(var positive in new[]{false,true})using(var f=new RecoveryV2Fixture(positive)){
                if(!positive)f.EnablePrepared();f.Run();var reader=repository.GetMethod(positive?"LeerHistorialRecuperacionV2":"LeerHistorialPreparado",flags);var value=Rollback136Object(f.View(),reader.GetParameters()[0].ParameterType);var result=Rollback136Invoke(reader,value);Check(result!=null,"DOC136_RETURN_V2_RESULT_NOT_READ");
                var attempt=Get(Get(value,"Operacion"),"Intento");attempt.GetType().GetProperty("FinUtc").SetValue(attempt,null,null);Rollback136Denied(()=>Rollback136Invoke(reader,value));
            }
            {
                var f=new Doc136ValuesFixture();var request=f.Request();var result=f.Coordinator.ReevaluarValoresArchivo(request);var v=new VistaReevaluacionValoresImportacion{Valores=ReceiptClone(f.Source.View)};
                var record=new RegistroReevaluacionValoresImportacion{LoteId=request.loteId,RaizId=v.Valores.Raiz.RaizId,ArchivoId=request.archivoId,ClaveOperacion=request.claveOperacion,SolicitudHash=Doc136Fingerprint(request),ContextoHash=Doc136Fingerprint(v.Valores.Lote.Contexto),SnapshotHash=v.Valores.Lote.Snapshot.Huella,RevisionLoteAnterior=request.revisionLoteEsperada,RevisionArchivoAnterior=request.revisionArchivoEsperada,Resultado=result};var validator=repository.GetMethod("ValidarRegistroReevaluacionValores",flags);
                Action validate=()=>Rollback136Invoke(validator,Rollback136Object(record,validator.GetParameters()[0].ParameterType),Rollback136Object(v,validator.GetParameters()[1].ParameterType),request.claveOperacion);
                validate();record.RevisionArchivoAnterior++;Rollback136Denied(validate);
            }
            Console.WriteLine("DOC136_RETURN_BINARY_PASS R1_FENCING_RECEIPT_V2_PREPARED_VALUES");
        }
        RunCierreLoteReaders(paths);
        Console.WriteLine("DOC136_RETURN_READERS_CASES=2");
    }
}
