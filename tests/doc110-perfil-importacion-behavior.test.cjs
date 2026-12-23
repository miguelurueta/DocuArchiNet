const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '..');
function run(command, args, cwd = root) {
  try { return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }); }
  catch (error) { throw new Error(`${error.stdout || ''}\n${error.stderr || ''}`); }
}
function compiler(name) {
  return run('powershell.exe', ['-NoProfile','-Command',`(Get-Command ${name} -ErrorAction Stop).Source`]).trim();
}
function compileBehaviorHarness(directory, laboratory = {}) {
    const dll = path.join(directory, 'PerfilImportacion.dll');
    const exe = path.join(directory, 'PerfilImportacionTests.exe');
    const json = path.join(root, 'packages/Newtonsoft.Json.13.0.2/lib/net45/Newtonsoft.Json.dll');
    // Execute the production exception boundary without running the writer's SQL/body.
    // The second namespace injects observer failures against the same extracted code.
    const writer = fs.readFileSync(path.join(root, 'workflow/ClassAlmacenamiento.vb'), 'utf8');
    const method = writer.match(/^    Function AlmacenamientoDocumentoProduccionDocumental\b[\s\S]*?^    End Function/m);
    assert.ok(method, 'shared writer method must be found');
    const boundary = method[0].match(/        Catch ex As Exception\r?\n(?:(?!        Catch ex As Exception)[\s\S])*?        End Try\r?\n    End Function$/);
    assert.ok(boundary, 'shared writer final exception boundary must be found');
    const probe = `Public Class SharedWriterCatchProbe\nPublic Shared Function AlmacenamientoDocumentoProduccionDocumental(failure As Exception) As String\nTry\nThrow failure\n${boundary[0]}\nEnd Class\n`;
    const probeFile = path.join(directory, 'SharedWriterCatchProbe.vb');
    fs.writeFileSync(probeFile, `Imports System\n${probe}\nNamespace WriterDiagnosticFailureProbe\n${probe}
Public Class DiagnosticoOperacionImportacion
Public Shared FailLookup As Boolean
Public Shared Calls As Integer
Public Shared Function CapturaActual() As Object
Calls += 1
If FailLookup Then Throw New Exception("PRIVATE_DIAGNOSTIC_LOOKUP")
Return New Object()
End Function
Public Shared Sub Registrar(ex As Exception, fase As String, Optional operacionId As String = Nothing, Optional punto As String = "ENTRADA")
Calls += 1
Throw New Exception("PRIVATE_DIAGNOSTIC_OBSERVER")
End Sub
End Class
End Namespace\n`);
    const source = [
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasTrabajoInterfaces.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/RecuperacionPreparadoImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/RevisionDocumentoImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ContinuidadSeguraImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/RestauracionDocumentoImportacion.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/CierreLoteImportacionDtos.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/CierreLoteImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioCierreLoteImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CierreLote.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCierreLoteImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/GuardiaRutaCierreLoteImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/LecturasCierreLoteImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.DocumentoExistente.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioRestauracionDocumentoImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RestauracionDocumento.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionRestauracionDocumentoImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioContinuidadSeguraImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionContinuidadSeguraImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.ExclusionRetorno.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.ExclusionRecepcion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ReclamacionRecepcion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/RecepcionProtegidaImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ReevaluacionValoresImportacion.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/ReevaluacionValoresDtos.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.ReevaluacionValores.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ReevaluacionValores.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/RecuperacionRecepcionImportacion.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/RecuperacionRecepcionDtos.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.Recuperacion.vb',
      'WebService/WebServiceImportacionCarpetas.RecuperacionRecepcion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ResultadoRecuperacionRecepcion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionRecepcion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ContinuidadSegura.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioRevisionDocumentoImportacion.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/RevisionDocumentoImportacionDtos.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionRevisionDocumentoImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.RevisionDocumento.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionPreparado.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionPreparado.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.RecuperacionPreparado.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Trabajo.vb',
      probeFile,
      'Modelo/ProduccionDocumental/ImportacionCarpetas/DiagnosticoPersistenteImportacion.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/DiagnosticoImportacionDtos.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/DiagnosticoOperacionImportacion.Persistencia.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/DiagnosticoOperacionImportacion.Tecnico.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.Diagnostico.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Diagnostico.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionDiagnosticoImportacion.vb',

      'Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionModels.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/NombreListadoDocumentalImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.NombreListado.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.NombreListado.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AsignacionNombreListadoImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorNombreListadoDocumental.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.CorreccionNombre.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCorreccionNombreImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionIndicesImportacion.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/CorreccionIndicesDtos.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ProyeccionValoresAlmacenamientoImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.CorreccionIndices.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCorreccionIndicesImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionIndices.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.CorreccionIndices.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreDtos.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ControlArchivoIndependienteImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/PreparacionSegmentadaImportacion.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/PreparacionSegmentadaDtos.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Preparacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/PlanSegmentadoImportacionJson.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Preparacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ConsultaFocal.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.Focal.vb',
      'webservice/WebServiceImportacionCarpetas.PreparacionSegmentada.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.PreparacionEsquema.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.PlanSegmentado.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/DocumentosAlmacenamientoV2Importacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasStagingV2Interfaces.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Recuperacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PersistenciaDocumentoV2Importacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.DocumentoV2.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/RecuperacionDocumentoV2Importacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionV2.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.RecuperacionV2.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ConsolidacionFocal.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Control.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Reanudacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consulta.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Verificacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ResultadoCreacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ControlFocal.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Barreras.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Valores.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionPerfilImportacionOperativa.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Barreras.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Staging.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Creacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reanudacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Consolidacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Causas.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/CausasConsolidacionImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Causas.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.ReanudacionLote.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reconciliacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Operaciones.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.Limpieza.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Limpieza.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionLimpiezaOriginalImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Limpieza.vb',
      'tests/Fixtures/ProduccionDocumental/Doc118ComposicionEscritoresStub.vb',
      'tests/Fixtures/ProduccionDocumental/Doc118PerdidaAcuseV2.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionDocumentoImportacion.vb',
      'webservice/WebServiceImportacionCarpetas.Composicion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/VerificadorReconciliacionImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionReconciliacionImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Reconciliacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consolidacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ReanudacionLote.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasContextAdapter.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasRequestGuard.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb',
      'generic_control/ImportacionCarpetasUpload.ashx.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorPerfilImportacionOperativa.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoCreacionExpedienteImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Documento.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorExpedienteImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Creacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasInterfaces.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/LimitesImportacionCarpetas.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Independiente.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb',
      'webservice/WebServiceImportacionCarpetas.asmx.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CanonizadorManifiestoImportacion.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/ProveedorIndicesModels.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/AdministracionProveedorModels.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/FuenteImportacionModels.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ReglasFuenteImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioFuenteImportacion.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/MetadatosFuenteImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlFuenteImportacionRepository.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioAdministracionProveedor.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/ValidadorAdministracionProveedor.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlAdministracionProveedorRepository.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/MySqlProveedorDatosIndices.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PoliticaFuentesProveedor.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/RestriccionTablasFuente.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/MetadatosProveedorIndices.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlProveedorIndicesRepository.vb',
      'Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionInterfaces.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ReglasProveedorIndices.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorProveedorIndices.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ValidadorPerfilImportacion.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionJson.vb',
      'Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb',
      'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlPerfilImportacionRepository.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionContextAdapter.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionRequestGuard.vb',
      'Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.vb',
      'DTOs/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionDtos.vb',
      'Infrastructure/Shared/Data/ModuleSessionConnectionStringResolver.vb'
    ];
    run(compiler('vbc.exe'), ['/nologo','/target:library','/optioncompare:Text',`/out:${dll}`,
      '/reference:System.dll','/reference:System.Core.dll','/reference:System.Data.dll','/reference:System.Data.DataSetExtensions.dll','/reference:System.Web.dll','/reference:System.Web.Services.dll','/reference:System.Web.Extensions.dll','/reference:System.Configuration.dll',
      `/reference:${path.join(root,'bin/MySql.Data.dll')}`,`/reference:${json}`,`/reference:${path.join(root,'itextshare/itextsharp.dll')}`, ...source, ...(laboratory.librarySources || [])]);
    fs.copyFileSync(json, path.join(directory, 'Newtonsoft.Json.dll'));
    fs.copyFileSync(path.join(root,'bin/MySql.Data.dll'), path.join(directory,'MySql.Data.dll'));
    fs.copyFileSync(path.join(root,'itextshare/itextsharp.dll'), path.join(directory,'itextsharp.dll'));
    run(compiler('csc.exe'), ['/nologo','/target:exe',...(laboratory.mainType ? ['/main:'+laboratory.mainType] : []),...(laboratory.testSources || []),`/out:${exe}`,`/reference:${dll}`,`/reference:${json}`,`/reference:${path.join(root,'bin/MySql.Data.dll')}`,`/reference:${path.join(root,'itextshare/itextsharp.dll')}`,
      'tests/ImportacionCarpetasDiagnosticoTecnicoBehaviorTests.cs',
      'tests/ImportacionCarpetasExclusionRecepcionBehaviorTests.cs',
      'tests/ImportacionCarpetasRecepcionCooperanteBehaviorTests.cs',
      'tests/ImportacionCarpetasRecuperacionRecepcionContractTests.cs',
      'tests/ImportacionCarpetasConfirmacionDecisionBehaviorTests.cs',
      'tests/ImportacionCarpetasConsultaCreacionBehaviorTests.cs',
      'tests/ImportacionCarpetasReevaluacionValoresTests.cs',
      'tests/ImportacionCarpetasRetornoConsultaDoc136Tests.cs',
      'tests/ImportacionCarpetasSqlDoc136Tests.cs',
      'tests/ImportacionCarpetasSqlValoresDoc136Tests.cs',
      'tests/ImportacionCarpetasSqlMatrizDoc136Tests.cs',
      'tests/ImportacionCarpetasRollbackDoc136Tests.cs',
      'tests/ImportacionCarpetasRecuperacionRecepcionBehaviorTests.cs',
      'tests/ImportacionCarpetasRecuperacionRecepcionHttpTests.cs',
      'tests/ImportacionCarpetasCausasBehaviorTests.cs',
      'tests/ImportacionCarpetasRevisionDocumentoBehaviorTests.cs',
      'tests/ImportacionCarpetasCierreCanonicoBehaviorTests.cs',
      'tests/ImportacionCarpetasContinuidadSeguraBehaviorTests.cs',
      'tests/ImportacionCarpetasContinuidadControlBehaviorTests.cs',
      'tests/ImportacionCarpetasRestauracionDocumentoBehaviorTests.cs',
      'tests/ImportacionCarpetasCierreLoteBehaviorTests.cs',
      'tests/ImportacionCarpetasCaracteresPreparacionBehaviorTests.cs',
      'tests/ImportacionCarpetasReturnReaderTests.cs',
      'tests/ImportacionCarpetasRecuperacionPreparadoIntegrationTests.cs',
      'tests/ImportacionCarpetasRestauracionDocumentoIntegrationTests.cs',
      'tests/ImportacionCarpetasRestauracionTextoMySqlTests.cs',
      'tests/ImportacionCarpetasFinalEvidenceTests.cs',
      '/reference:System.dll','/reference:System.Core.dll','/reference:System.Web.dll','/reference:System.Web.Services.dll','/reference:System.Data.dll','/reference:System.Xml.dll',
      'tests/ImportacionCarpetasRecuperacionPreparadoBehaviorTests.cs','tests/ImportacionCarpetasTrabajoBehaviorTests.cs','tests/ImportacionCarpetasNombreListadoBehaviorTests.cs','tests/ImportacionCarpetasDiagnosticoPersistenteBehaviorTests.cs','tests/ImportacionCarpetasCorreccionNombreSchemaTests.cs','tests/ImportacionCarpetasCorreccionNombreBehaviorTests.cs','tests/ImportacionCarpetasCorreccionIndicesBehaviorTests.cs','tests/PerfilImportacionReglasBehaviorTests.cs','tests/PerfilImportacionServiceBehaviorTests.cs',
      'tests/PerfilImportacionRequestGuardBehaviorTests.cs','tests/PerfilImportacionCatalogBehaviorTests.cs',
      'tests/PerfilImportacionMigrationBehaviorTests.cs','tests/ProveedorIndicesBehaviorTests.cs','tests/ProveedorIndicesReglasBehaviorTests.cs','tests/PoliticaFuentesProveedorBehaviorTests.cs',
      'Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/Doc110MigrationJson.cs',
      'tests/FuenteImportacionBehaviorTests.cs','tests/AdministracionProveedorBehaviorTests.cs','tests/ImportacionCarpetasBehaviorTests.cs','tests/ImportacionCarpetasPreparacionSegmentadaBehaviorTests.cs','tests/ImportacionCarpetasMensajesBehaviorTests.cs','tests/ImportacionCarpetasReanudacionBehaviorTests.cs', 'tests/ImportacionCarpetasReanudacionLoteBehaviorTests.cs','tests/ImportacionCarpetasMedicionBehaviorTests.cs','tests/ImportacionCarpetasIndependienteBehaviorTests.cs','tests/ImportacionCarpetasUltimoLoteBehaviorTests.cs','tests/ImportacionCarpetasDocumentosV2BehaviorTests.cs','tests/ImportacionCarpetasStagingV2BehaviorTests.cs','tests/ImportacionCarpetasAdaptadorV2BehaviorTests.cs','tests/ImportacionCarpetasPersistenciaV2BehaviorTests.cs','tests/ImportacionCarpetasRecuperacionV2BehaviorTests.cs','tests/ImportacionCarpetasRecuperacionHttpV2BehaviorTests.cs','tests/ImportacionCarpetasMatrizV2BehaviorTests.cs','tests/ImportacionCarpetasEnlaceV2BehaviorTests.cs','tests/ImportacionCarpetasPerdidaAcuseV2BehaviorTests.cs','tests/ImportacionCarpetasRepositoryIntegrationTests.cs','tests/ImportacionCarpetasSegmentedRepositoryIntegrationTests.cs','tests/PerfilImportacionBehaviorTestRunner.cs']);
    fs.copyFileSync(path.join(root,'tests/Fixtures/ProduccionDocumental/doc120-preparacion-esquema-sintetico.json'),path.join(directory,'doc120-preparacion-esquema-sintetico.json'));
    fs.copyFileSync(path.join(root,'tests/Fixtures/ProduccionDocumental/doc110-perfil-antes-proveedor.json'),path.join(directory,'doc110-perfil-antes-proveedor.json'));
    fs.copyFileSync(path.join(root,'tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc128-compatibilidad.json'),path.join(directory,'doc128-compatibilidad.json'));
    fs.copyFileSync(path.join(root,'tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc130-compatibilidad.json'),path.join(directory,'doc130-compatibilidad.json'));
    fs.copyFileSync(path.join(root,'tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc132-compatibilidad.json'),path.join(directory,'doc132-compatibilidad.json'));
    fs.copyFileSync(path.join(root,'Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/10-correccion-nombre-mysql51.sql'),path.join(directory,'doc130-schema.sql'));
    fs.copyFileSync(path.join(root,'Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/10-instalar-correccion-nombre-mysql51.sql'),path.join(directory,'doc130-schema-manual.sql'));
    fs.copyFileSync(path.join(root,'Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-correccion-indices-mysql51.sql'),path.join(directory,'doc132-indices-schema.sql'));
    fs.copyFileSync(path.join(root,'Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-diagnostico-persistente-mysql51.sql'),path.join(directory,'doc131-schema.sql'));
    fs.copyFileSync(path.join(root,'tests/Fixtures/ProduccionDocumental/doc111-esquema-instalado-mysql51.json'),path.join(directory,'doc111-esquema-instalado-mysql51.json'));
    return { exe };
}
module.exports = { compileBehaviorHarness };

if (require.main === module) test('DOC-110: reglas y configuración ejecutadas en .NET Framework sin conexión ni HTTP', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'doc110-behavior-'));
  try {
    const { exe } = compileBehaviorHarness(directory);
    const output=run(exe, [], directory);
    assert.match(output, /DOC-120 segmented repository guards: 16 passed; no database connection/);
    for(const line of output.split(/\r?\n/).filter(s=>s.startsWith('DOC120 independent local metrics ')))t.diagnostic(line);
    assert.match(output, /DOC-120 independent files: provenance, bounded target retention, missing siblings, own-file diagnostics and legacy default passed/);
    assert.match(output, /DOC-110 behavior tests: passed/);
    assert.match(output, /DOC-128 historical profile, roots, examples, states, plan1\/2, fragments and hashes: passed/);
    assert.match(output, /DOC-128 restricted source, exact civil dates, leap years and closed optional DTO: passed/);
    assert.match(output, /DOC-128 date preparation, persisted recovery, global distant-part guards, historical mode and ASMX wire: passed/);
    assert.match(output, /DOC-128 ASMX binding: controlled object\/array rejection, closed guard, authority and typed XML schema preserved; local only: passed/);
    assert.match(output, /DOC-120 contextual diagnostics: rules, creation, receipt, storage, privacy and trace listener passed/);
    assert.match(output, /DOC-120 canonical resolved dates preserve input length and immutable rules: passed/);
    assert.match(output, /DOC-120 creation accepts canonical dates from compact input without mutating confirmed resources: passed/);
    assert.match(output, /DOC-120 permanent resume fences the same attempt, validates preflight and rejects replay \(SQL\/writer doubles, real staging\): passed/);
    assert.match(output, /DOC-118 V2 internal document behavior cases: 19 passed; no execution capability/);
    assert.match(output, /DOC-118 V2 real staging behavior cases: 21 passed; synthetic child processes: 3 closed; no recovery activated/);
    assert.match(output, /DOC-118 V2 adapter behavior cases: 20 passed; persistence and writer doubles; no public activation/);
    assert.match(output, /DOC-118 V2 repository SQL behavior cases: 20 passed; transactional double; adapter integrated; no database connection/);
    assert.match(output, /DOC-118 V2 recovery behavior cases: 22 passed; real guard; SELECT and transaction doubles; zero writer/);
    assert.match(output, /DOC-118 V2 recovery HTTP behavior cases: 19 passed; synthetic HTTP; real guard; zero writer; no database connection/);
    assert.match(output, /DOC-118 V2 interleaving matrix cases: 12 passed; synthetic child processes: 2 closed; real guards; SQL doubles; no real runtime/);
    assert.match(output, /DOC-118 V2 storage binding cases: 12 passed; production composition compiled; server revision; SQL and writer doubles/);
    assert.match(output, /DOC-118 V2 acknowledgment loss cases: 12 passed; test-only decorator; native core and real guard; SQL and writer doubles/);
    assert.match(output, /DOC-111 contracts and limits: passed/);
    assert.match(output, /DOC-111 private streaming staging and retained copy: passed/);
    assert.match(output, /DOC-111 receipt ownership, replay, recovery and concurrency: passed/);
    assert.match(output, /DOC-111 multipart handler guards and private JSON: passed/);
    assert.match(output, /DOC-111 durable expected file record guards: passed/);
    assert.match(output, /DOC-111 exhaustive state dimensions and forbidden replay: passed/);
    assert.match(output, /DOC-111 documentary claim guards and stop signal \(local persistence double\): passed/);
    assert.match(output, /DOC-111 authorized read-only pages, private projection and CSV: passed/);
    assert.match(output, /DOC-120 creation readiness: full scope, partial policy, SELECT only and no effects: passed/);
    assert.match(output, /DOC-111 retention diagnosis preserves uncertain evidence \(read-only double\): passed/);
    assert.match(output, /DOC-111 known expedition relation rejects wrong scope \(synthetic SELECT records\): passed/);
    assert.match(output, /DOC-111 known expedition classification and optional subseries \(synthetic SELECT records\): passed/);
    assert.match(output, /DOC-111 immutable creation command from confirmed root values \(no effects\): passed/);
    assert.match(output, /DOC-111 shared creation catalogs verify exact IDs and reverse names \(synthetic SELECT records\): passed/);
    assert.match(output, /DOC-111 legacy creation compatibility rejects unsafe text and Integer overflow \(no effects\): passed/);
    assert.match(output, /DOC-111 legacy creation authority and effective RA connection \(synthetic session\/SELECT only\): passed/);
    assert.match(output, /DOC-111 approved production archive cycle requires exact unambiguous catalog row \(synthetic SELECT\): passed/);
    assert.match(output, /DOC-111 creation adapter starts once and preserves uncertain known IDs \(explicit doubles\): passed/);
    assert.match(output, /DOC-111 creation result checks destination classification cycle and effective values \(synthetic SELECT\): passed/);
    assert.match(output, /DOC-111 creation checkpoint idempotence scope and uncertainty \(synthetic SQL executor\): passed/);
    assert.match(output, /DOC-111 creation receipt barriers preserve inventory for EXPEDIENTE LOTE and partial \(synthetic metadata\): passed/);
    assert.match(output, /DOC-111 physical retained staging checked before creation reservation \(local PDF and reservation double\): passed/);
    assert.match(output, /DOC-111 coordinated single creation phase retained staging and durable replay \(local PDF and persistence\/writer doubles\): passed/);
    assert.match(output, /DOC-111 deferred values fixed once with provenance and preserved expedition \(provider and SQL doubles\): passed/);
    assert.match(output, /DOC-111 documentary adapter retains original consumes named copy and checkpoints once \(local PDF and writer SQL doubles\): passed/);
    assert.match(output, /DOC-111 documentary verification checks cabinet inventory incorporation names and fixed indices \(synthetic SELECT\): passed/);
    assert.match(output, /DOC-111 documentary catalogs map physical indices and reject automatic field conflicts \(synthetic SELECT\): passed/);
    assert.match(output, /DOC-111 coordinated document phase barriers retained unit durable replay and stop \(local PDF and persistence writer doubles\): passed/);
    assert.match(output, /DOC-111 shared receipt barrier covers storage across independent roots without changing inventory \(synthetic metadata\): passed/);
    assert.match(output, /DOC-111 consolidation requires full original inventory positive checkpoints and preserves uncertainty stop \(synthetic SQL\): passed/);
    assert.match(output, /DOC-111 reconciliation confirms only known uncertain evidence without replaying effects \(synthetic SELECT and SQL\): passed/);
    assert.match(output, /DOC-111 ASMX bounded phases stop and reconciliation reuse guard and safe projection \(synthetic HTTP and effect doubles\): passed/);
    assert.match(output, /DOC-111 cleanup retains recovery evidence and journals exact original removal \(local PDF and SQL doubles\): passed/);
    assert.match(output, /DOC-111 scoped SELECT page queries and closed filters \(synthetic records\): passed/);
    assert.match(output, /DOC-111 ASMX read\/export guard and typed responses \(synthetic HTTP\): passed/);
    assert.match(output, /DOC-111 manifest canonicalization and quotas: passed/);
    assert.match(output, /DOC-111 schema guards: passed/);
    assert.match(output, /DOC-111 plan storage guards: passed/);
    assert.match(output, /DOC-111 parametrized coincidence reader: passed/);
    assert.match(output, /DOC-111 confirmation revalidation and ASMX replay: passed/);
    assert.match(output, /DOC-115 altered retention and concurrent finite quota \(real disk, persistence double\): passed/);
    assert.match(output, /DOC-115 repository integration authorization guard \(no database\): passed/);
    assert.match(output, /DOC-111 operational authority: passed/);
    assert.match(output, /DOC-111 destination and cabinet authority: passed/);
    assert.match(output, /DOC-111 operational request guard: passed/);
    assert.match(output, /DOC-111 import\/admin capability matrix: passed/);
    assert.match(output, /DOC-111 published operational snapshots: passed/);
    assert.match(output, /DOC-111 operative shared catalogs: passed/);
    assert.match(output, /DOC-111 operative profile selection: passed/);
    assert.match(output, /DOC-111 operative provider authority: passed/);
    assert.match(output, /DOC-111 read-only opening: passed/);
    assert.match(output, /DOC-111 operational ASMX dispatcher: passed/);
    assert.match(output, /DOC-111 existing transport\/session capacity without appSettings: passed/);
    assert.match(output, /DOC-111 metadata preflight and typed deferred sources: passed/);
    assert.match(output, /DOC-111 service plan persistence and ASMX preparation: passed/);
  } finally {
    // Solo el directorio temporal creado por esta prueba, comprobado antes del borrado.
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir()));
    assert.ok(path.basename(directory).startsWith('doc110-behavior-'));
    fs.rmSync(directory, {recursive:true, force:true});
  }
});

if (require.main === module) test('DOC-111: columnas UPDATE de intentos corresponden al DDL operativo', () => {
  const ddl = fs.readFileSync(path.join(root, 'Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/02-carga-carpetas-mysql51.sql'), 'utf8');
  const table = ddl.match(/CREATE TABLE ra_integracion_intento\s*\(([\s\S]*?)\)\s*ENGINE=/i);
  assert.ok(table, 'Falta el contrato DDL de intentos');
  const columns = new Set([...table[1].matchAll(/^\s*(\w+)\s+(?:INT|VARCHAR|CHAR|BINARY|DATETIME|LONGTEXT)\b/gim)].map(m => m[1].toLowerCase()));
  let checked = 0;
  for (const name of ['MySqlImportacionCarpetasRepository.Control.vb', 'MySqlImportacionCarpetasRepository.ResultadoCreacion.vb', 'MySqlImportacionCarpetasRepository.Documento.vb', 'MySqlImportacionCarpetasRepository.DocumentoV2.vb', 'MySqlImportacionCarpetasRepository.RecuperacionV2.vb', 'MySqlImportacionCarpetasRepository.Reconciliacion.vb']) {
    const source = fs.readFileSync(path.join(root, 'Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas', name), 'utf8');
    for (const update of source.matchAll(/UPDATE ra_integracion_intento SET (.*?) WHERE /g)) {
      for (const assignment of update[1].split(',')) {
        const column = assignment.trim().split('=')[0].toLowerCase();
        assert.ok(columns.has(column), `Columna de intento fuera del DDL: ${column}`);
      }
      checked++;
    }
  }
  assert.ok(checked >= 2, 'No se contrastaron inicio y resultado de creación');
});
