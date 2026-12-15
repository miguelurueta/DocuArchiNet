<!-- opsxj:refinement-traceability version=1 artifact=tasks decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14 -->
# Plan atomico DOC-135

Ninguna tarea de producto se marca por haber descrito su implementacion. Refinamiento tecnico y pruebas de caracterizacion son evidencia de plan/baseline; aceptacion real exige la matriz completa. Dependencias: grupos 1→2→3→4→5/6→7; grupo 8 requiere datos/alcance autorizados y precede cierre de 9. Las correcciones urgentes no equivalen al alcance completo en una hora.

## 1. Caracterizacion y contratos

- [ ] 1.1 Conservar baseline, inventario de consumidores y origen DA/RA sin secretos. Archivos: `design.md; 01-ResumenTecnico.md; 02-ImpactoUI.md`. Origen: D-01, RQ-01. Verificacion: codigo actual y cuatro contratos globales cotejados; distinguir destinos posibles de destinos efectivos.
- [ ] 1.2 Crear casos que reproduzcan DBT/OR, comillas, vacio y validacion de identificadores con constructor productivo. Archivos: `tests/DocuarchiConsultaGabineteBehaviorTests.cs; tests/doc135-consulta-gabinete.behavior.test.cjs`. Origen: D-02, RQ-02. Verificacion: casos detectan SQL inseguro sin ejecutar ataques sobre datos de negocio.
- [ ] 1.3 Caracterizar respuestas tardias, doble inicializacion, detalle y contrato de seleccion/exportacion. Archivos: `tests/doc135-consulta-gabinete-ui.test.cjs; 06-MatrizValidacion.md`. Origen: D-05, RQ-05. Verificacion: pruebas fallan ante la causa caracterizada, sin copiar logica de producto.
- [x] 1.4 Validar refinamiento, inventario de rutas, DTO, escenarios y origen de tareas. Archivos: `refinement.md; design.md; spec.md; tasks.md`. Origen: D-14, RQ-14. Verificacion: opsxj:refine -- DOC-135 --sync PASS (15 comprobaciones), OpenSpec estricto PASS y revision tecnica del prompt sin bloqueantes ni mayores; sin acreditar implementacion o aceptacion.

## 2. Contexto y consulta segura

- [ ] 2.1 Implementar contexto por solicitud y adaptador de identidad/permisos/metadatos del gabinete. Archivos: `Modelo/Docuarchi/ConsultaGabinete/GabineteQueryDefinition.vb; Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryAuthorizationAdapter.vb`. Origen: D-01, RQ-01. Verificacion: usuario con A permitido/B denegado y dos pestanas no heredan permiso ajeno.
- [ ] 2.2 Implementar constructor parametrizado con lista permitida y DBT aplicado al grupo completo. Archivos: `Infrastructure/Docuarchi/ConsultaGabinete/GabineteQuerySqlBuilder.vb`. Origen: D-02, RQ-02. Verificacion: parametros tipados, campos/orden rechazados y apostrofes sin SQL roto.
- [ ] 2.3 Normalizar modos, terminos y filtros por tipo, extremos aislados y rangos inclusivos. Archivos: `Modelo/Docuarchi/ConsultaGabinete/GabineteQueryDefinition.vb; Services/Docuarchi/ConsultaGabinete/GabineteQueryService.vb`. Origen: D-03, RQ-03. Verificacion: matriz de texto, Unicode, comodines, enteros, ceros iniciales y DATE/DATETIME pasa.
- [ ] 2.4 Implementar repositorio DA por contexto con MySqlCommand y recursos dispuestos. Archivos: `Infrastructure/Repositories/Docuarchi/ConsultaGabinete/GabineteQueryRepository.vb; Defaul/conect.vb`. Origen: D-01, RQ-01. Verificacion: listado/autocomplete comparten destino autorizado y no cambian conexiones globales.
- [ ] 2.5 Adaptar las consultas antiguas de Gabinetes al plan seguro preservando su DTO y consumidores. Archivos: `Docuarchi/ClassDaGabinete.vb; webservice/WebServiceDocuarchi.asmx.vb`. Origen: D-02, RQ-02. Verificacion: contrato anterior y filtros validos equivalentes salvo defectos expresamente corregidos.

## 3. Contrato paginado y sugerencias

- [ ] 3.1 Crear DTOs aditivos y endpoint paginado sin doble serializacion de filas. Archivos: `DTOs/Docuarchi/ConsultaGabinete/GabineteQueryDtos.vb; webservice/WebServiceDocuarchi.asmx.vb`. Origen: D-04, RQ-04. Verificacion: contratos positivo/vacio/error, maximo de pagina y permisos verificados por HTTP real.
- [ ] 3.2 Implementar cursor protegido, hash de contexto, expiracion y keyset con nulos/desempate. Archivos: `Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryCursorProtector.vb; GabineteQuerySqlBuilder.vb`. Origen: D-04, RQ-04. Verificacion: manipulacion y reuso ajeno rechazados; 5001 coincidencias estables sin omision/duplicados.
- [ ] 3.3 Implementar sugerencias unicas con limites de SQL y endpoint aditivo. Archivos: `Infrastructure/Repositories/Docuarchi/ConsultaGabinete/GabineteQueryRepository.vb; webservice/WebServiceDocuarchi.asmx.vb`. Origen: D-06, RQ-06. Verificacion: minimo 4 y maximo 15, no materializar lote de 500 filas ni mezclar conexiones.
- [ ] 3.4 Implementar catalogo de errores, correlacion y presupuesto de consulta. Archivos: `Services/Docuarchi/ConsultaGabinete/GabineteQueryService.vb; webservice/WebServiceDocuarchi.asmx.vb`. Origen: D-11, RQ-11. Verificacion: sin ex.Message publico; timeout real y sesion expirada distinguidos del vacio.

## 4. Estado y listado de navegador

- [ ] 4.1 Implementar estado por instancia y generacion, cierre e invalidacion de callbacks/finally. Archivos: `js/Docuarchi/consulta-gabinete-state.js`. Origen: D-05, RQ-05. Verificacion: A/B, orden invertido, error tardio y cierre/reapertura conservan solo la generacion vigente.
- [ ] 4.2 Crear transporte ASMX local con contrato nuevo, errores y AbortController. Archivos: `js/Docuarchi/consulta-gabinete-client.js`. Origen: D-11, RQ-11. Verificacion: cancelacion no altera otra consulta y no modifica ASMXClient global.
- [ ] 4.3 Conectar tabla a navegacion siguiente/anterior, tamanos y orden de servidor. Archivos: `js/Docuarchi/consulta-gabinete-table.js; Docuarchi/WebFormDaPrincipal.aspx`. Origen: D-04, RQ-04. Verificacion: sin total inventado, truncamiento a 5000 ni cache ilimitada; ID estable.
- [ ] 4.4 Conectar general/avanzada al mismo contexto con modos y criterios tipados. Archivos: `js/Docuarchi/WebFormDaPrincipal.js; JSOptionConsultaGabinete.js`. Origen: D-03, RQ-03. Verificacion: Enter una sola consulta; restaurar filtros y rangos no arrastra valores.
- [ ] 4.5 Integrar autocomplete idempotente con limpieza de listeners/timers y contexto padre. Archivos: `js/Docuarchi/WebFormDaPrincipal.js; consulta-gabinete-state.js; consulta-gabinete-client.js`. Origen: D-06, RQ-06. Verificacion: 1/3/10 reaperturas y escritura rapida no multiplican peticiones ni pintan respuestas viejas.

## 5. Acciones y detalle

- [ ] 5.1 Aplicar seleccion de pagina actual y guardas de contexto antes de confirmar acciones. Archivos: `js/Docuarchi/consulta-gabinete-state.js; JSIndiceGabinete.js; WebFormDaPrincipal.js`. Origen: D-07, RQ-07. Verificacion: paginar/ordenar/filtrar limpia; cancelar no solicita mutaciones; doble clic no duplica.
- [ ] 5.2 Revalidar permiso/gabinete/documentos en acciones afectadas sin cambiar reglas de negocio. Archivos: `webservice/WebServiceDocuarchi.asmx.vb; Services/Docuarchi/ConsultaGabinete/GabineteQueryService.vb`. Origen: D-07, RQ-07. Verificacion: IDs ajenos denegados; lote parcial informa por ID y no repite exitos.
- [ ] 5.3 Implementar detalle independiente y preservar visor/versiones por ID y metadatos. Archivos: `js/Docuarchi/consulta-gabinete-detail.js; WebFormDaPrincipal.js; js/versiondocumento/gestion_version_documento.js`. Origen: D-08, RQ-08. Verificacion: accion correcta tras ordenar/paginar; no ReferenceError ni controlador de Migracion importado.

## 6. Exportacion y convivencia

- [ ] 6.1 Implementar alcance visible y exportacion XLSX de pagina vigente. Archivos: `js/Docuarchi/consulta-gabinete-table.js; Docuarchi/WebFormDaPrincipal.aspx`. Origen: D-09, RQ-09. Verificacion: archivo descargado coincide con filas/columnas autorizadas y conserva formatos.
- [ ] 6.2 Implementar handler/servicio de filtrados por bloques y writer XLSX de memoria acotada. Archivos: `webservice/GabineteQueryExport.ashx; webservice/GabineteQueryExport.ashx.vb; Services/Docuarchi/ConsultaGabinete/GabineteExportService.vb; Infrastructure/Docuarchi/ConsultaGabinete/GabineteExportWriter.vb`. Origen: D-09, RQ-09. Verificacion: permiso, tipo de dato, encabezados, formulas, partes, errores/cuotas y limpieza demostrados.
- [ ] 6.3 Medir espera de sesion y tiempo/memoria de exportacion junto a consultas. Archivos: `tools/e2e/scripts/run-doc135-consulta-gabinete-load.cjs; 06-MatrizValidacion.md`. Origen: D-11, RQ-11. Verificacion: ninguna aceptacion de descarga larga sin cumplir presupuesto; bloqueo visible, sin desactivar autenticacion.
- [ ] 6.4 Verificar HTML real y resolver dependencias duplicadas estrictamente necesarias. Archivos: `Docuarchi/WebFormDaPrincipal.aspx; 02-ImpactoUI.md`. Origen: D-10, RQ-10. Verificacion: arranque, foco, postback, modales, resize y fallo de dependencia tienen comportamiento controlado.
- [ ] 6.5 Verificar cada consumidor de cualquier helper compartido cambiado. Archivos: `tests/bootstrap-table-global-contract.test.cjs; 02-ImpactoUI.md; 06-MatrizValidacion.md`. Origen: D-10, RQ-10. Verificacion: 3/13/14 referencias y cargas dinamicas revisadas; no cambiar defaults globales de tabla/exportacion.

## 7. Integracion y aceptacion

- [ ] 7.1 Preparar fixtures deterministas y controles SELECT en base real de prueba autorizada. Archivos: `tests/DocuarchiConsultaGabineteBehaviorTests.cs; tools/e2e/scripts/run-doc135-consulta-gabinete.cjs`. Origen: D-13, RQ-13. Verificacion: conjuntos 0/1/50/51/5000/5001, dos gabinetes y usuarios con permisos distintos; datos aislados.
- [ ] 7.2 Ejecutar integracion compilada/ASMX/base, incluidos contratos antiguos y negativos. Archivos: `tests/doc135-consulta-gabinete.behavior.test.cjs; 05-PruebasEvidencia.md`. Origen: D-13, RQ-13. Verificacion: SQL, parametros, paginacion, permisos y errores ejercitados realmente, sin omitir fallos.
- [ ] 7.3 Implementar recorridos E2E desde navegacion normal y controles visibles. Archivos: `tools/e2e/tests/doc135-consulta-gabinete.spec.cjs; tools/e2e/scripts/run-doc135-consulta-gabinete.cjs`. Origen: D-13, RQ-13. Verificacion: E01..E16 contienen aserciones de UI/red/datos y no solo llamadas directas ASMX.
- [ ] 7.4 Resolver B-01 con alcance explicito y ejecutar E01..E16 por navegador. Archivos: `tools/e2e/tests/doc135-consulta-gabinete.spec.cjs; 06-MatrizValidacion.md`. Origen: D-13, RQ-13. Verificacion: capturas saneadas, archivo XLSX, acciones sobre fixtures y controles por intervalo acreditan resultados.
- [ ] 7.5 Ejecutar regresion del listado y flujos vecinos realmente afectados. Archivos: `tests/bootstrap-table-global-contract.test.cjs; tests/doc135-consulta-gabinete-ui.test.cjs; tools/e2e/tests/doc135-consulta-gabinete.spec.cjs`. Origen: D-13, RQ-13. Verificacion: baseline diferenciada, sin skip ni relajacion de aserciones para obtener PASS.

## 8. Escala e indices

- [ ] 8.1 Resolver B-02 mediante metadatos/planes reales y perfil de carga previamente aprobado. Archivos: `06-MatrizValidacion.md; tools/e2e/scripts/run-doc135-consulta-gabinete-load.cjs`. Origen: D-12, RQ-12. Verificacion: version/motor/indices/collation, dataset y presupuestos numericos registrados sin credenciales.
- [ ] 8.2 Disenar y revisar indices por consultas medidas con reversa separada. Archivos: `Infrastructure/Repositories/Docuarchi/ConsultaGabinete/GabineteQueryRepository.vb; design.md; scripts SQL inventariados al disponer de planes`. Origen: D-12, RQ-12. Verificacion: cada propuesta tiene EXPLAIN compatible y coste; sin DDL productivo ni FULLTEXT incompatible.
- [ ] 8.3 Ejecutar carga antes/despues en 4,5 millones y varias/misma sesion. Archivos: `tools/e2e/scripts/run-doc135-consulta-gabinete-load.cjs; 06-MatrizValidacion.md`. Origen: D-12, RQ-12. Verificacion: p50/p95, errores, recursos, filas y bytes por modo; ninguna extrapolacion de la base pequena.
- [ ] 8.4 Resolver incumplimientos de subcadena u otros modos sin degradacion semantica encubierta. Archivos: `design.md; spec.md; 06-MatrizValidacion.md`. Origen: D-12, RQ-12. Verificacion: si requiere indice de busqueda/infraestructura, decision explicita y nueva evidencia antes de cerrar escala.

## 9. Build, piloto y cierre

- [ ] 9.1 Registrar fuentes/assets nuevos y compilar paquete aislado con referencias efectivas. Archivos: `GestionDocumental-Docuarchi.net.vbproj; 01-ResumenTecnico.md`. Origen: D-14, RQ-14. Verificacion: Compile/Content una vez; DLL y assets verificables; cero secretos o evidencia privada publicados.
- [ ] 9.2 Validar versionado de cache, despliegue candidato y reversion segura. Archivos: `Docuarchi/WebFormDaPrincipal.aspx; 07-DespliegueYRollback.md`. Origen: D-14, RQ-14. Verificacion: hashes/commit coinciden; piloto autorizado y rollback sin datos ni SQL vulnerable automatico.
- [ ] 9.3 Consolidar evidencia y comprobar puertas OPSXJ/OpenSpec del SHA final. Archivos: `01-ResumenTecnico.md a 07-DespliegueYRollback.md; opsxj-governance.json`. Origen: D-14, RQ-14. Verificacion: unit/build/integration/regression/e2e/manual_qa/performance/documentation verificables y sin B-01..B-03.
