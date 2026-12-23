using System;
public static class PerfilImportacionBehaviorTestRunner {
    public static int Main(string[] args) {
        if(args.Length==3&&args[0]=="--doc136-rollback-readers"){try{ImportacionCarpetasBehaviorTests.RunDoc136RollbackReaders(new[]{args[1],args[2]});return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
        if(args.Length==1&&args[0]=="--doc136-isolated-sql-matrix")return ImportacionCarpetasBehaviorTests.RunDoc136SqlFromStdin(false,true);
        if(args.Length==1&&args[0]=="--doc136-v2-decisions-only"){try{ImportacionCarpetasBehaviorTests.RunDoc136V2Decisions();return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
        if(args.Length==1&&args[0]=="--doc136-isolated-sql-values")return ImportacionCarpetasBehaviorTests.RunDoc136SqlFromStdin(true);
        if(args.Length==1&&args[0]=="--doc136-values-only"){try{ImportacionCarpetasBehaviorTests.RunDoc136ValuesReevaluation();return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
        if(args.Length==1&&args[0]=="--doc136-creation-query-only"){try{ImportacionCarpetasBehaviorTests.RunDoc136CreationQuery();return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
        if(args.Length==1&&args[0]=="--doc136-isolated-sql")return ImportacionCarpetasBehaviorTests.RunDoc136SqlFromStdin();
        if(args.Length==1&&args[0]=="--doc136-confirmation-decision-only"){try{ImportacionCarpetasBehaviorTests.RunDoc136ConfirmationDecisions();return 0;}catch(Exception ex){Console.Error.WriteLine(ex);return 1;}}
        if(args.Length==1&&args[0]=="--doc133-text-matrix-guards"){
            try{ImportacionCarpetasBehaviorTests.RunDoc133TextMatrixGuards();return 0;}catch(Exception){Console.Error.WriteLine("DOC133_TEXT_GUARDS_FAILED");return 1;}
        }
        if(args.Length==1&&args[0]=="--doc133-final-evidence-stdin")return ImportacionCarpetasBehaviorTests.RunFinalEvidenceDecoder();
        if(args.Length==1&&args[0]=="--doc133-final-evidence-fixture"){
            Console.OutputEncoding=new System.Text.UTF8Encoding(false);Console.WriteLine(ImportacionCarpetasBehaviorTests.FinalEvidenceFixtureJson());return 0;
        }
        if(args.Length==1&&args[0]=="--doc133-final-evidence-tests"){
            try{ImportacionCarpetasBehaviorTests.RunFinalEvidenceCodecCases();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc133-restoration-integration-guards"){
            try{ImportacionCarpetasBehaviorTests.RunRestorationIntegrationGuards();return 0;}catch(Exception){Console.Error.WriteLine("DOC133_REPAIR_GUARDS_FAILED");return 1;}
        }
        if(args.Length>1&&args[0]=="--doc133-lot-closure-readers"){
            try{ImportacionCarpetasBehaviorTests.RunCierreLoteReaders(System.Linq.Enumerable.ToArray(System.Linq.Enumerable.Skip(args,1)));return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc133-lot-closure-only"){
            try{ImportacionCarpetasBehaviorTests.RunCierreLote();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length>0&&args[0]=="--doc133-continuity-child")return ImportacionCarpetasBehaviorTests.RunContinuidadChild(args);
        if(args.Length==1&&args[0]=="--doc133-restoration-only"){
            try{ImportacionCarpetasBehaviorTests.RunRestauracionDocumento();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc133-review-only"){
            try{ImportacionCarpetasBehaviorTests.RunRevisionDocumento();ImportacionCarpetasBehaviorTests.RunCierreCanonico();ImportacionCarpetasBehaviorTests.RunContinuidadSegura();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length>0&&args[0]=="--doc133-readers")return ImportacionCarpetasBehaviorTests.RunReturnReaders(args);
        if(args.Length>0&&args[0]=="--doc133-continuity-readers")return ImportacionCarpetasBehaviorTests.RunContinuityReturnReaders(args);
        if(args.Length>0&&args[0]=="--doc133-restoration-readers")return ImportacionCarpetasBehaviorTests.RunRestorationReturnReaders(args);
        if(args.Length==1&&args[0]=="--doc133-integration-guards"){
            try{ImportacionCarpetasBehaviorTests.RunPreparedIntegrationGuards();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc133-causal-only"){
            try{ImportacionCarpetasBehaviorTests.RunCausasConsolidacion();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==3&&args[0]=="--doc133-reconciliation-binary"&&(args[2]=="STRICT"||args[2]=="LEGACY")){
            try{ImportacionCarpetasBehaviorTests.RunReconciliationBinary(args[1],args[2]=="STRICT");return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length>0&&args[0]=="--doc133-prepared-child")return ImportacionCarpetasBehaviorTests.RunPreparadoChild(args);
        if(args.Length==1&&args[0]=="--doc133-prepared-only"){
            try{ImportacionCarpetasBehaviorTests.RunRecuperacionPreparado();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc133-work-only"){
            try{ImportacionCarpetasBehaviorTests.RunTrabajoPrivado();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc132-indices-only"){
            try{ImportacionCarpetasBehaviorTests.RunIndicesCorreccion();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc132-pipeline-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreListadoPipeline();return 0;}catch(Exception error){Console.Error.WriteLine(error.ToString());return 1;}
        }
        if(args.Length==1&&args[0]=="--doc132-journal-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreListadoDiario();return 0;}catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length==1&&args[0]=="--doc132-interruptions-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreListadoInterrupciones();return 0;}catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length==1&&args[0]=="--doc132-assignment-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreListadoAsignacion();return 0;}catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length==1&&args[0]=="--doc132-capacity-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreListadoCapacidad();return 0;}catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length==1&&args[0]=="--doc132-target-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreListadoObjetivo();return 0;}catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length==1&&(args[0]=="--doc132-profile-only"||args[0]=="--doc132-plan-only")){
            try{if(args[0]=="--doc132-profile-only")ImportacionCarpetasBehaviorTests.RunNombreListadoPerfil();else ImportacionCarpetasBehaviorTests.RunNombreListadoPlan();return 0;}
            catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length==1&&(args[0]=="--doc132-characterization-only"||args[0]=="--doc132-contract-only")){
            try{if(args[0]=="--doc132-characterization-only")ImportacionCarpetasBehaviorTests.RunNombreListadoCaracterizacion();else ImportacionCarpetasBehaviorTests.RunNombreListadoContrato();return 0;}
            catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length==1&&args[0]=="--doc130-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreCorreccion();return 0;}
            catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
        if(args.Length>0&&args[0]=="--doc136-receipt-recovery-http-only"){try{ImportacionCarpetasBehaviorTests.RunRecuperacionRecepcionHttpDoc136();return 0;}catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
        if(args.Length>0&&args[0]=="--doc136-receipt-recovery-only"){try{ImportacionCarpetasBehaviorTests.RunRecuperacionRecepcionDoc136();return 0;}catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
        if(args.Length>0&&args[0]=="--doc136-recovery-contracts-only"){try{ImportacionCarpetasBehaviorTests.RunContratosRecuperacionRecepcionDoc136();return 0;}catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
        if(args.Length>0&&args[0]=="--doc136-cooperative-reception-only"){try{ImportacionCarpetasBehaviorTests.RunRecepcionCooperanteDoc136();return 0;}catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
        if(args.Length>0&&args[0]=="--doc136-reception-guard-only"){try{ImportacionCarpetasBehaviorTests.RunExclusionRecepcionDoc136();return 0;}catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
        if(args.Length>0&&args[0]=="--doc136-diagnostics-only"){try{ImportacionCarpetasBehaviorTests.RunDiagnosticoTecnicoDoc136();return 0;}catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
        if(args.Length>0&&args[0]=="--doc131-only"){try{ImportacionCarpetasBehaviorTests.RunDiagnosticoPersistente();return 0;}catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}}
        if(args.Length>0)return ImportacionCarpetasBehaviorTests.RunStagingV2Child(args);
        try {
            PerfilImportacionReglasBehaviorTests.Run();
            PerfilImportacionServiceBehaviorTests.Run();
            PerfilImportacionRequestGuardBehaviorTests.Run();
            PerfilImportacionCatalogBehaviorTests.Run();
            PerfilImportacionMigrationBehaviorTests.Run();
            ProveedorIndicesBehaviorTests.Run();
            ProveedorIndicesReglasBehaviorTests.Run();
            PoliticaFuentesProveedorBehaviorTests.Run();
            AdministracionProveedorBehaviorTests.Run();
            FuenteImportacionBehaviorTests.Run();
            ImportacionCarpetasBehaviorTests.RunTrabajoPrivado();
            ImportacionCarpetasBehaviorTests.RunRecuperacionPreparado();
            ImportacionCarpetasBehaviorTests.RunCausasConsolidacion();
            ImportacionCarpetasBehaviorTests.RunRevisionDocumento();
            ImportacionCarpetasBehaviorTests.RunCierreCanonico();
            ImportacionCarpetasBehaviorTests.RunContinuidadSegura();
            // Los guards que resuelven el workspace usan --doc133-integration-guards.
            ImportacionCarpetasBehaviorTests.Run();
            ImportacionCarpetasBehaviorTests.RunNombreCorreccion();
            ImportacionCarpetasBehaviorTests.RunIndicesCorreccion();
            ImportacionCarpetasBehaviorTests.RunDiagnosticoPersistente();
            ImportacionCarpetasBehaviorTests.RunDiagnosticoTecnicoDoc136();
            ImportacionCarpetasBehaviorTests.RunExclusionRecepcionDoc136();
            ImportacionCarpetasBehaviorTests.RunRecepcionCooperanteDoc136();
            ImportacionCarpetasBehaviorTests.RunContratosRecuperacionRecepcionDoc136();
            ImportacionCarpetasBehaviorTests.RunRecuperacionRecepcionDoc136();
            ImportacionCarpetasBehaviorTests.RunRecuperacionRecepcionHttpDoc136();
            ImportacionCarpetasBehaviorTests.RunDoc136ConfirmationDecisions();
            ImportacionCarpetasBehaviorTests.RunDoc136CreationQuery();
            ImportacionCarpetasBehaviorTests.RunDoc136ValuesReevaluation();
            ImportacionCarpetasBehaviorTests.RunDoc136V2Decisions();
            ImportacionCarpetasBehaviorTests.RunNombreListadoCaracterizacion();
            ImportacionCarpetasBehaviorTests.RunNombreListadoContrato();
            ImportacionCarpetasBehaviorTests.RunNombreListadoPerfil();
            ImportacionCarpetasBehaviorTests.RunNombreListadoPlan();
            ImportacionCarpetasBehaviorTests.RunNombreListadoObjetivo();
            ImportacionCarpetasBehaviorTests.RunNombreListadoCapacidad();
            ImportacionCarpetasBehaviorTests.RunNombreListadoAsignacion();
            ImportacionCarpetasBehaviorTests.RunNombreListadoInterrupciones();
            ImportacionCarpetasBehaviorTests.RunNombreListadoDiario();
            ImportacionCarpetasBehaviorTests.RunNombreListadoPipeline();
            Console.WriteLine("DOC-110 behavior tests: passed");
            ImportacionCarpetasBehaviorTests.RunRestauracionDocumento();
            ImportacionCarpetasBehaviorTests.RunCierreLote();
            return 0;
        } catch (Exception error) {
            Console.Error.WriteLine(error.Message);
            return 1;
        }
    }
}
