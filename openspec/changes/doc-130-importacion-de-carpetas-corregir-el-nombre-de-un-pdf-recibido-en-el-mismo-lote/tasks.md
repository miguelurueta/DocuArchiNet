<!-- opsxj:refinement-traceability version=1 artifact=tasks decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Tareas DOC-130

Implementación local: 31/33 tareas completas; E2E real y cierre integral abiertos. S/M indican complejidad relativa. Las rutas abreviadas pertenecen al componente descrito en design.md y al inventario único. No ejecutar DDL o E2E reales por el mero marcado de esta lista.

## 1. Contratos y persistencia

- [x] 1.1 [S] Capturar fixtures sintéticos de plan y evidencia V2 anteriores a ampliar contratos. Área/archivos: `tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc130-compatibilidad.json (nuevo)`. Origen: D-01, RQ-01. Verificación: Las huellas y representaciones base permiten comparar el recorrido sin corrección.
- [x] 1.2 [M] Definir modelos de corrección y proyección documental separados del original. Área/archivos: `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb (nuevo)`. Origen: D-01, RQ-01. Verificación: Serialización de Archivo/plan históricos permanece idéntica cuando no existe corrección.
- [x] 1.3 [M] Entregar migración y guía de instalación parcial de las dos tablas. Área/archivos: `Sql/10-correccion-nombre-mysql51.sql y 10-aplicacion-correccion-nombre.md (nuevos)`. Origen: D-11, RQ-11. Verificación: Revisión del SQL para MySQL 5.1, tipos, índices, repetición y cada estado de instalación parcial.
- [x] 1.4 [M] Persistir correcciones con CAS, clave y evento en una transacción. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb (nuevo)`. Origen: D-04, RQ-04. Verificación: Carrera de dos revisiones produce una sola versión/evento; fallo de auditoría revierte todo.
- [x] 1.5 [M] Resolver repetición idéntica y rechazo de clave con payload distinto. Área/archivos: `mismo parcial de repositorio de corrección`. Origen: D-04, RQ-04. Verificación: Repetición tras un cambio posterior devuelve su resultado sin sobrescribir la versión vigente.
- [x] 1.6 [M] Fijar vínculo del nombre al reservar el intento corregido. Área/archivos: `MySqlImportacionCarpetasRepository.Control.vb y nuevo parcial CorreccionNombre`. Origen: D-05, RQ-05. Verificación: Reserva y vínculo confirman juntos y la carrera con corrección solo admite un CAS.
- [x] 1.7 [S] Comprobar capacidad del esquema antes de ofrecer o escribir correcciones. Área/archivos: `nuevo parcial de repositorio CorreccionNombre`. Origen: D-11, RQ-11. Verificación: Esquema incompleto informa capacidad no disponible sin afectar archivos sin corrección.

## 2. Servicio y entrada

- [x] 2.1 [M] Implementar elegibilidad con historial y diario completos del archivo. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.CorreccionNombre.vb (nuevo)`. Origen: D-03, RQ-03. Verificación: RESERVADO, iniciado, incierto y confirmado se rechazan; cierre sin inicio probado y detenido elegible se aceptan.
- [x] 2.2 [M] Validar nombre y capacidad antes de confirmar una corrección. Área/archivos: `ComandoAlmacenamientoCarpetas.vb y PerfilImportacionCatalogAdapter.Documento.vb`. Origen: D-06, RQ-06. Verificación: Comillas, rutas, dispositivos, controles, charset/longitud y colisiones incompatibles no escriben.
- [x] 2.3 [M] Construir proyección documental limitada al NOMBRE automático comprobado. Área/archivos: `nuevo modelo CorreccionNombre y ComandoAlmacenamientoCarpetas.ValidarDatos`. Origen: D-07, RQ-07. Verificación: Tipología/otros índices/históricos intactos; gabinete sin NOMBRE compatible y mapeo ambiguo rechazado.
- [x] 2.4 [M] Componer autoridad operativa y revalidación para consulta/corrección. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCorreccionNombreImportacion.vb (nuevo)`. Origen: D-02, RQ-02. Verificación: Sesión, propietario, empresa, destino y permiso revocados se rechazan sin filtrar datos.
- [x] 2.5 [S] Definir DTOs cerrados de consulta y corrección. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreDtos.vb (nuevo)`. Origen: D-02, RQ-02. Verificación: Campos ajenos, revisiones/clave inválidas y payload excesivo se rechazan.
- [x] 2.6 [M] Exponer las dos operaciones mediante el guard operativo ASMX existente. Área/archivos: `webservice/WebServiceImportacionCarpetas.asmx.vb`. Origen: D-02, RQ-02. Verificación: Contrato y HTTP preservan el sobre; la mutación devuelve corrección y no efectos documentales.
- [x] 2.7 [M] Incorporar versión y huella solo a la reclamación corregida. Área/archivos: `CoordinadorImportacionCarpetas.Documento.vb`. Origen: D-05, RQ-05. Verificación: Preimagen histórica sin corrección idéntica; revisión obsoleta no puede reservar otro nombre.

## 3. Almacenamiento y recuperación

- [x] 3.1 [M] Usar nombre efectivo congelado en copia y escritor documental. Área/archivos: `AdaptadorDocumentoImportacion.vb, .ProtocoloV2.vb y .Legacy.vb`. Origen: D-08, RQ-08. Verificación: Copia, llamada y retorno usan el mismo nombre mientras hash/bytes originales permanecen iguales.
- [x] 3.2 [M] Comprobar nombre y valores proyectados en todos los destinos conocidos. Área/archivos: `PerfilImportacionCatalogAdapter.Documento.vb`. Origen: D-08, RQ-08. Verificación: Documento, inventario, incorporación y gabinete se verifican por sus IDs y proyección fijada.
- [x] 3.3 [M] Reconstruir el vínculo del intento para checkpoints y recuperación V2. Área/archivos: `MySqlImportacionCarpetasRepository.DocumentoV2.vb, AlmacenStagingImportacion.Recuperacion.vb, CoordinadorImportacionCarpetas.RecuperacionV2.vb`. Origen: D-05, RQ-05. Verificación: ValoresHash se compara contra la misma proyección; vínculo ausente/discrepante nunca toma el nombre actual.
- [x] 3.4 [M] Conservar nombre fijado en reconciliación y comprobación final. Área/archivos: `ComandoAlmacenamientoCarpetas.vb, MySqlImportacionCarpetasRepository.Reconciliacion.vb, VerificadorReconciliacionImportacion.vb`. Origen: D-08, RQ-08. Verificación: Recuperación/finalización del mismo intento confirma una sola vez el mismo archivo y mantiene totales.

## 4. Interfaz

- [x] 4.1 [S] Añadir transporte de consulta/corrección y mensajes públicos. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`. Origen: D-09, RQ-09. Verificación: No hay retry automático y el acuse incierto conserva su clasificación.
- [x] 4.2 [M] Implementar estado local de corrección y consulta por clave. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js`. Origen: D-09, RQ-09. Verificación: Doble clic, respuestas tardías, cambio de recurso y filtros no repiten ni mezclan operaciones.
- [x] 4.3 [M] Presentar edición accesible de nombre y motivo en el detalle existente. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js y .css`. Origen: D-09, RQ-09. Verificación: Original/efectivo y alcance sobre índices visibles, cancelación sin envío, teclado/foco/error y pantalla estrecha utilizables.
- [x] 4.4 [S] Preservar recuperación y continuaciones separadas tras corregir. Área/archivos: `ImportacionCarpetas.js y ImportacionCarpetasVista.js`. Origen: D-09, RQ-09. Verificación: DETENIDO sigue detenido; solo acción posterior usa Reanudar o Continuar según servidor.
- [x] 4.5 [S] Registrar archivos nuevos y versiones de recursos en el proyecto. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj y Gestion/WebFormProducionDocumental.aspx`. Origen: D-11, RQ-11. Verificación: Compile/Content y composición contienen las rutas nuevas, sin capas sin consumidor.

## 5. Verificación y cierre

- [x] 5.1 [M] Ampliar pruebas nativas de corrección y matriz de invariantes. Área/archivos: `tests/ImportacionCarpetasCorreccionNombreBehaviorTests.cs (nuevo) y PerfilImportacionBehaviorTestRunner.cs`. Origen: D-10, RQ-10. Verificación: Casos RQ-01–RQ-08 cubren rechazo, replay, proyección, reserva y confirmación; sin BD operativa.
- [x] 5.2 [M] Añadir pruebas cliente de corrección y regresión de recuperación. Área/archivos: `tests/doc130-correccion-nombre.test.cjs (nuevo); doc120-recuperacion-interfaz.test.cjs`. Origen: D-10, RQ-10. Verificación: RQ-09 cubierto con API controlada; filtros/recarga/acuse incierto no inician efectos.
- [x] 5.3 [M] Extender escenarios del conductor E2E existente para N01–N05. Área/archivos: `tools/e2e/tests/support/doc111-importacion-carpetas.cjs y doc117-almacenamiento.cjs; fixtures existentes`. Origen: D-10, RQ-10. Verificación: Validación local del protocolo rechaza ventanas sin autorización y no crea login/runner paralelo.
- [x] 5.4 [M] Ejecutar suites locales pertinentes y harness nativo de la implementación. Área/archivos: `tests; herramientas existentes de compilación net461`. Origen: D-10, RQ-10. Verificación: Resultados por escenario y logs saneados con SHA; fallos corregidos antes del cierre.
- [x] 5.5 [S] Compilar el proyecto completo y registrar resultado real. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj`. Origen: D-11, RQ-11. Verificación: MSBuild net461 con código nuevo incluido y errores/advertencias documentados.
- [ ] 5.6 [M] Ejecutar E2E-N01–N05 con autorización específica y controles SELECT. Área/archivos: `tools/e2e/AGENT-RUNBOOK.md e infraestructura existente`. Origen: D-10, RQ-10. Verificación: Evidencia real de lectura/corrección/carrera/recuperación/guardado único/regresión; primer fallo detiene sin retry.
- [x] 5.7 [M] Realizar QA visual de la ventana y continuación del lote. Área/archivos: `ventana moderna y fixtures existentes`. Origen: D-09, RQ-09. Verificación: Teclado, foco, error legible, detalle, filtros y pantalla estrecha verificados; no sustituye E2E real.
- [x] 5.8 [S] Actualizar guía, contratos y tabla de funciones finales. Área/archivos: `Diseno/; Validacion/; Doc/Tecnica/Opsxj del cambio`. Origen: D-12, RQ-12. Verificación: Cada función tiene ruta, ubicación, parámetros y retorno; evidencia distingue ejecutado de no ejecutado.
- [x] 5.9 [S] Revisar procedimiento de despliegue y retorno con vínculos existentes. Área/archivos: `guía SQL y documentación técnica`. Origen: D-11, RQ-11. Verificación: No se propone borrar tablas ni volver a lector incompatible tras registrar correcciones.
- [ ] 5.10 [S] Validar, registrar e informar la entrega y sincronización Git. Área/archivos: `artefactos OpenSpec y Git de la carpeta principal`. Origen: D-12, RQ-12. Verificación: Refinement/gobierno requeridos PASS con evidencia real, tareas completas y estado remoto comprobado antes de archivo.

## Continuación E2E — 2026-11-30

Preparación N03 posterior al lote63: manifiesto versión2 en el mismo CLI/spec, dos sesiones de cuenta141/empresa2, carrera y consulta tras entrega de acuse suprimida. 148/148 locales y `--check` PASS sin conexión; nueva ventana PENDING_AUTHORIZATION, con un lote/documento y tres versiones de corrección. La autorización anterior ya consumió su presupuesto. N01 otra cuenta/N04 recuperación/N05 histórico y 5.6/5.10 continúan abiertos. [Alcance y funciones](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-n03-preparacion-20261130.md).

Reutilizado el CLI/spec DOC111 mediante name-profile, controles DOC114, reapertura DOC119 y comprobador DOC117. 129/129 pruebas locales del soporte; subconjunto de un PDF preparado, sin conexiones, DDL ni despliegue. N01–N05 reales y cierre integral permanecen abiertos; 31/33. [Alcance ejecutable y límites](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-e2e-reutilizacion-20261130.md).
