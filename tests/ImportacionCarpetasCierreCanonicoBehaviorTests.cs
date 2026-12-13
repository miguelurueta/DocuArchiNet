using System;
using System.Data;
using System.Linq;

public static partial class ImportacionCarpetasBehaviorTests {
    static object Get(object target,string name){return RecoveryV2Fixture.Get(target,name);}
    static bool ClosedWithoutInvocation(object view){return (bool)RecoveryRepo("ClasificarCierreSinInvocacion",view);}
    public static void RunCierreCanonico() {
        using(var f=new RecoveryV2Fixture()) {
            f.EnablePrepared();f.Sql.State.Lot.DetencionSolicitada=true;f.Run();
            var before=f.Sql.State.Snapshot();var writes=f.Writes;
            Check(ClosedWithoutInvocation(f.View()),"DOC133 new prepared closure not recognized by shared editor classifier");
            foreach(var mutate in new Action<object>[] {
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[0]["actor_ref"]="999",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[1]["recurso_id"]="999",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows.RemoveAt(1),
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[2]["detalle_doc"]=((string)((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[2]["detalle_doc"]).Replace("\"Version\":1","\"Extra\":true,\"Version\":1"),
                v=>v.GetType().GetProperty("CreacionVerificada",System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.Public|System.Reflection.BindingFlags.NonPublic).SetValue(v,false,null),
                v=>((IntentoImportacionCarpetas)Get(Get(v,"Operacion"),"Intento")).Estado="INCIERTO"
            }) {var view=f.View();mutate(view);Check(!ClosedWithoutInvocation(view),"DOC133 incomplete or foreign prepared closure accepted");}
            Check(f.Sql.State.Snapshot()==before&&f.Writes==writes&&f.Sql.Flow.Writers==0,"DOC133 closure classification mutated state");
        }
        using(var f=new RecoveryV2Fixture(false,false)) {
            var s=f.Sql.State;
            var result=new ResultadoEfectoImportacion{Estado="RECHAZADO",Codigo="RESERVA_CERRADA_SIN_INICIO",Expediente=s.Root.IdentidadExpediente,OrigenGabinete=s.Lot.Snapshot.Configuracion.OrigenGabinete,GabineteId="7",ValoresEfectivos=s.File.ValoresEfectivos};
            s.Attempt.Estado="RECHAZADO";s.Attempt.FinUtc="2026-12-09T20:00:00Z";s.Attempt.Resultado=result;s.Evidence=PerfilImportacionJson.Escribir(result);s.File.EstadoEfecto="NO_INICIADO";s.File.IntentoActivoId=null;
            Check(s.Journal.Rows.Count==1,"DOC133 legacy fixture already contains V2 invocation");
            var close=s.Journal.NewRow();close.ItemArray=(object[])s.Journal.Rows[0].ItemArray.Clone();close["accion"]="CERRAR_RESERVA_SIN_INICIO";close["codigo"]=result.Codigo;close["detalle_doc"]=s.Evidence;s.Journal.Rows.Add(close);
            Check(ClosedWithoutInvocation(f.View()),"DOC133 legacy reservation closure not recognized");
            foreach(var mutate in new Action<object>[] {
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[0]["actor_ref"]="999",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[1]["recurso_id"]="999",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[0]["accion"]="AUTORIZAR_INVOCACION_DOCUMENTAL",
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows.RemoveAt(0),
                v=>((DataTable)Get(Get(v,"Operacion"),"Diario")).Rows[1]["detalle_doc"]="{}"
            }) {var view=f.View();mutate(view);Check(!ClosedWithoutInvocation(view),"DOC133 forged legacy closure accepted");}
        }
        Console.WriteLine("DOC-133 canonical closures: legacy and prepared accepted; altered actor/resource/audit/start/invocation rejected; no database or writer");
    }
}
