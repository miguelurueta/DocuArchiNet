using System;
public static class PerfilImportacionBehaviorTestRunner {
    public static int Main(string[] args) {
        if(args.Length==1&&args[0]=="--doc130-only"){
            try{ImportacionCarpetasBehaviorTests.RunNombreCorreccion();return 0;}
            catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
        }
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
            ImportacionCarpetasBehaviorTests.Run();
            ImportacionCarpetasBehaviorTests.RunNombreCorreccion();
            ImportacionCarpetasBehaviorTests.RunDiagnosticoPersistente();
            Console.WriteLine("DOC-110 behavior tests: passed");
            return 0;
        } catch (Exception error) {
            Console.Error.WriteLine(error.Message);
            return 1;
        }
    }
}
