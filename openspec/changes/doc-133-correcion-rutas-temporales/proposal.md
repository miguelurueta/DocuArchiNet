## Why

CORRECION-RUTAS-TEMPORALES. Ver detalle funcional completo del ticket en la seccion Jira Details.

## What Changes

- Se genera automaticamente una propuesta OpenSpec basada en el issue DOC-133.
- Se formaliza una propuesta OpenSpec inicial derivada del ticket Jira.
- Se captura el resumen y la descripcion del ticket como punto de partida para refinement posterior.
- Se deja lista una base coherente para continuar con design, specs y tasks.

## Jira Details

> Prompt 16 — Corrección de rutas temporales y recuperación verificable
> ROL ESPERADO
> Actúa como arquitecto de software y especialista en .NET Framework 4.6.1,  , WebForms, ASMX, JavaScript, MySQL 5.1, IIS y procesamiento documental con garantías frente a concurrencia.
> Analiza y diseña la corrección en el repositorio D:\\imagenesda\\DocuachiNet\\DocuArchiNet. Respeta AGENTS.md, las especificaciones vigentes y el flujo OpenSpec del repositorio.
> Alcance de esta ejecución
> Entrega una propuesta revisable con diseño, requisitos, criterios de aceptación y tareas atómicas. Esta ejecución autoriza exploración y documentación; no autoriza implementar código, desplegar, reiniciar IIS ni modificar datos operativos.
> Utiliza las habilidades OpenSpec aplicables. Comprueba primero si existe un cambio activo equivalente. No reabras ni alteres automáticamente cambios archivados, incluido DOC-132. Separa los hechos comprobados, las hipótesis y las decisiones propuestas.
> CONTEXTO: problema y evidencia inicial
> La importación genera copias temporales dentro de esta estructura:
> App_Data\ImportacionCarpetas\<contexto>\<lote>\<archivo>\trabajo\<GUID>\<nombre efectivo>La investigación previa del ambiente LOCAL identificó una ruta de 260 caracteres para el archivo 10213. Una reproducción con .NET Framework 4.6.1 aceptó 259 caracteres y produjo PathTooLongException con 260. El manejo actual convierte la excepción en un resultado incierto genérico.
> La última consulta disponible del 7 de diciembre de 2026 mostró:
> Lote 76, en curso y con detención solicitada.
> 
> Raíz 99, en estado INCIERTO, con expediente identificado.
> 
> Archivo 10213, recibido, con efecto EN_CURSO e intento activo 20163.
> 
> Intento 20163, checkpoint PREPARADO, sin autorización durable de invocación ni retorno registrado en la evidencia consultada.
> 
> Otros documentos del expediente ya almacenados.
> 
> Un evento de incertidumbre de la raíz anterior al intento 20163.
> 
> Estos identificadores son referencias del diagnóstico, nunca condiciones fijas de la solución. Trata su estado como evidencia histórica: no presupongas que continúa vigente. Antes de cualquier intervención posterior se necesita una lectura actual y acotada del ambiente autorizado.
> OBJETIVO E INVARIANTES
> Evitar rutas temporales incompatibles con el runtime y rechazar anticipadamente las que no puedan manejarse.
> 
> Diseñar una recuperación verificable para intentos detenidos antes de invocar el almacenamiento.
> 
> Corregir la consolidación de estados y la identificación del bloqueo en la interfaz.
> 
> RESTRICCIONES CRÍTICAS
> Conserva los originales retenidos, su contenido y referencias; los nombres efectivos autorizados; los documentos e índices ya confirmados; los snapshots y sus huellas; los permisos, revisiones, auditoría e idempotencia. No cambies las reglas de nombres introducidas por DOC-132.
> Mantén las plataformas y el escritor existentes. No modifiques workflow/ClassAlmacenamiento.vb ni funciones compartidas congeladas por D-RI-07. Revisa el diagnóstico y las restricciones de almacenamiento del repositorio; si posteriormente se autoriza implementación, ejecuta su verificador de congelamiento antes y después sin modificar el baseline para permitir diferencias. No cambies SII, carga individual ni radicación.
> Prevención del fallo de ruta
> Evalúa una raíz exclusiva para las copias de trabajo:
> <raíz de aplicación>\App_Data\ICWork\<GUID>\<nombre efectivo>Conserva el nombre efectivo que recibe el escritor; no lo sustituyas por un GUID ni recortes el nombre documental. No traslades los originales .bin ni cambies sus referencias históricas.
> Define:
> Validación de la ruta completa bajo las reglas efectivas de .NET Framework 4.6.1, antes de reservar un intento. No supongas que una raíz corta en esta instalación garantiza compatibilidad en todas.
> 
> Revalidación al materializar la copia, sin abrir una ventana de sustitución entre comprobación y uso.
> 
> Aislamiento y pertenencia de cada directorio de trabajo, permisos de la identidad de IIS, protección contra enlaces o puntos de reanálisis y control de espacio.
> 
> Responsabilidad y momento de limpieza, distinguiendo copias activas, abandonadas y consumidas. Nunca elimines originales, evidencia o archivos de otra ejecución.
> 
> Un error específico de ruta no admitida, compatible con los catálogos cerrados de diagnóstico y sin revelar rutas internas innecesarias al usuario.
> 
> No bases la solución únicamente en LongPathsEnabled, en añadir prefijos de ruta extendida ni en cambiar configuraciones globales. Si consideras una alternativa, demuestra su compatibilidad con todos los consumidores del escritor.
> Recuperación del intento existente
> Investiga las restricciones actuales para cerrar un intento PREPARADO: lote detenido, expediente con documentos, evidencia ligada a la época del proceso y consolidación que conserva INCIERTO. Las pruebas existentes protegen estas restricciones; identifica qué requisitos deben evolucionar y cuáles deben conservarse.
> Diseña una operación limitada a intentos cuya ausencia de invocación pueda demostrarse mediante el protocolo. No elimines globalmente los controles para hacer pasar el caso observado.
> La operación propuesta debe establecer:
> Lectura y validación completas del diario durable, su orden y su correspondencia con el intento, snapshot, contexto y original.
> 
> Ausencia de autorización de invocación y de retorno, junto con la demostración de que todos los caminos al escritor atraviesan la autorización durable.
> 
> Exclusión efectiva de ejecutores anteriores. Demuestra que un ejecutor rezagado no puede autorizar ni invocar después del cierre.
> 
> Revalidación tras reinicios o despliegues, comprobando identidad física, contenido, longitud, contexto y custodia del original. No ignores ni reemplaces silenciosamente la identidad de época.
> 
> Actualización transaccional condicionada por las revisiones y el intento activo, con guardas conservadas hasta el commit, rollback íntegro y auditoría durable.
> 
> Idempotencia ante solicitudes repetidas, respuestas perdidas y aparición de un intento posterior.
> 
> Conservación de la detención solicitada del lote y de todos los documentos existentes. No invoques el escritor durante la recuperación.
> 
> El resultado esperado, únicamente cuando la prueba sea suficiente, es cerrar el intento con EJECUCION_CERRADA_SIN_INVOCACION, liberar su referencia activa y dejar el efecto del archivo en NO_INICIADO. Reutiliza la semántica existente cuando corresponda; documenta cualquier extensión del contrato y su compatibilidad histórica.
> La ausencia de un documento por nombre, un conteo aislado o un hash coincidente no bastan como prueba. Los intentos AUTORIZADO sin retorno durable requieren un tratamiento distinto y conservador. Si no puedes demostrar una recuperación segura de la evidencia histórica, conserva el bloqueo y describe qué evidencia o procedimiento falta.
> No propongas desbloquear mediante UPDATE manual, borrar intentos, limpiar flags de detención, renombrar originales o repetir automáticamente el almacenamiento.
> Consolidación e interfaz
> Revisa tanto la consolidación focal como la integral. Determina la causa de cada incertidumbre antes de recalcular la raíz; distingue fallos de creación del expediente de estados propagados por sus archivos. No borres incertidumbres de otros intentos ni deduzcas una creación confirmada únicamente porque exista un identificador.
> La interfaz debe identificar el recurso y la fase realmente bloqueados. Evita atribuir un problema documental a la creación del expediente cuando la evidencia confirme que esta terminó.
> Define capacidades y motivos calculados por el servidor para las acciones disponibles. Distingue cerrar una reserva sin inicio, cerrar un intento preparado sin invocación y reconciliar un efecto incierto. No reutilices una acción con precondiciones incompatibles.
> Cerrar un intento no reanuda el lote ni inicia un nuevo guardado. No prometas liberar todo el lote 76 al resolver 20163: verifica las demás causas de bloqueo.
> PRECONDICIONES DE RUTAS
> Antes de editar código en una etapa posterior autorizada, inventariar en design.md los archivos exactos, clases, funciones, contratos y consumidores afectados, indicando responsabilidad, capa y condición existente/nuevo. Esta etapa debe entregar ese inventario, sin crear componentes operativos. Registrar explícitamente cualquier archivo VB, ASMX o recurso nuevo en GestionDocumental-Docuarchi.net.vbproj conforme al patrón existente, únicamente cuando se autorice implementación.
> Mantener las responsabilidades en sus capas: modelos en Modelo/ProduccionDocumental/ImportacionCarpetas/; DTOs en DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb; coordinación en Services/ProduccionDocumental/ImportacionCarpetas/; staging y adaptadores en Infrastructure/ProduccionDocumental/ImportacionCarpetas/; persistencia en Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/; interfaz y cliente en js/gestion/ImportacionCarpetas/. Revisar las entradas existentes webservice/WebServiceImportacionCarpetas.asmx y webservice/WebServiceImportacionCarpetas.asmx.vb y sus parciales. Conservar autorización, contratos y escritor, sin introducir otro endpoint para probar una capa interna.
> Fuentes prioritarias
> Verifica las rutas y consumidores actuales antes de diseñar:
> Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb y sus parciales de recuperación y limpieza.
> 
> Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb y el adaptador legacy.
> 
> Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.RecuperacionV2.vb.
> 
> Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionV2.vb y sus parciales de persistencia y consolidación.
> 
> Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb, consolidación y reanudación.
> 
> Entradas ASMX, contratos y JavaScript que seleccionan el bloqueo y ofrecen acciones de recuperación.
> 
> Pruebas de staging V2, persistencia V2, recuperación V2, corrección de nombres, reanudación y diagnóstico.
> 
> Especificaciones vigentes de almacenamiento, recuperación, diagnóstico y nombres documentales.
> 
> CRITERIOS DE ACEPTACIÓN Y PRUEBAS OBLIGATORIAS
> Diseña una matriz de pruebas que cubra:
> Rutas de 259 y 260 caracteres en el runtime objetivo, nombres en el máximo permitido y distintas longitudes de raíz de instalación. El rechazo anticipado no debe crear un intento activo.
> 
> Copia con nombre efectivo, contenido y longitud correctos; ausencia de cambios en originales y documentos confirmados.
> 
> Permisos insuficientes, espacio agotado, enlaces, sustituciones de directorio y limpieza concurrente.
> 
> Fallos antes y después de cada checkpoint; ninguna recuperación puede producir una segunda invocación.
> 
> Lote detenido, expediente con documentos previos y conservación de ambas condiciones tras cerrar el intento elegible.
> 
> Reinicio de aplicación, ejecutor anterior todavía vivo y original sustituido incluso por otro con los mismos bytes.
> 
> Permisos revocados, revisiones desactualizadas, diario incompleto o alterado, pérdida de guardas y rollback durante cada escritura.
> 
> Respuesta perdida, repetición de la recuperación e intento posterior, sin modificar el trabajo nuevo.
> 
> Incertidumbres ajenas al intento recuperado, consolidación focal e integral y diagnóstico correcto en la interfaz.
> 
> Regresión de los flujos AUTORIZADO, retorno observado, recuperación positiva y reglas de nombres de DOC-132.
> 
> No cambies expectativas de pruebas únicamente para aceptar menos garantías. No ejecutes E2E autenticado ni carga sin autorización explícita de ambiente y cuentas. No guardes ni imprimas credenciales, cookies o cadenas de conexión. Las consultas de control serán solo SELECT, acotadas y sin efectos.
> Compilación y contrato de ejecución E2E
> En una implementación posterior autorizada, compilar con MSBuild y la configuración real de GestionDocumental-Docuarchi.net.vbproj cuando cambie VB o el proyecto; registrar comando, configuración, resultado y advertencias. Para JavaScript modificado ejecutar node --check y las pruebas de comportamiento pertinentes. Mantener salidas de compilación aisladas del IIS activo. El arnés nativo complementa la compilación de la aplicación y no la sustituye. En esta entrega documental la compilación no aplica: registrar la justificación, sin atribuirle resultados de una compilación anterior.
> La E2E es parte integral del mismo cambio funcional futuro: código, pruebas, validación autorizada y evidencia saneada forman una unidad de entrega. Las tareas de prueba pertenecen a ese cambio, sin posponerlas a otra entrega independiente. Esta exigencia no amplía el alcance documental de la ejecución inicial.
> Reutilizar exclusivamente la infraestructura existente de tools/e2e: autenticación, configuración, validadores, reporteros, evidencias y utilidades. No crear login, arnés, proyecto Playwright, configuración ni .env paralelos. Extender sus contratos con compatibilidad y pruebas cuando el caso de recursos existentes lo requiera.
> Antes de autenticar o efectuar operaciones reales, leer AGENTS.md y tools/e2e/AGENT-RUNBOOK.md y obtener autorización explícita de ambiente, cuentas y datos descartables para los ensayos de laboratorio. La intervención posterior sobre 76/10213 exige su alcance propio de recurso existente, nunca una declaración de que el lote es descartable. Ninguna autorización histórica o este prompt concede esas ejecuciones. Usar secretos efímeros; no exponer, imprimir ni persistir credenciales, cookies, tokens o cadenas de conexión. Usar controles solo SELECT y conservar evidencia saneada, con datos de ejecución en ubicaciones excluidas de Git.
> Cubrir autorización y control de acceso, lectura sin mutación, escrituras autorizadas, concurrencia y regresión relacionada, conforme a la matriz de este documento. Separar el resultado de cada prueba local, integración real y recorrido E2E, con precondiciones, aserciones y efectos enumerados.
> Respetar los gates de seguridad y no habilitarlos arbitrariamente para probar. No introducir flags o listas de usuarios/grupos como activación de la experiencia moderna. No cerrar la implementación sin validación autorizada y evidencia requerida; registrar bloqueo explícito si falta ambiente, cuenta, recurso o autorización. Los mocks y simulaciones son evidencia local complementaria, no sustituyen una integración real pendiente ni permiten inventar aceptación. La propuesta documental puede completarse con estas ejecuciones futuras expresamente pendientes; no acredita capacidad operativa desplegada.
> Pruebas existentes que deben reutilizarse
> Antes de crear otra plataforma, revisa estas piezas y sus límites. Las rutas de la tabla son relativas a la raíz del repositorio. Reutilizar código y protocolos no reutiliza las concesiones, cuentas, IDs ni ventanas de aceptación históricas.
> Base existente
> Qué reutilizar
> Adaptación necesaria para este caso
> tools/e2e/tests/support/doc111-importacion-carpetas.cjs, createDriver, y tests/doc118-v2-driver.test.cjs 
> Transporte ASMX, CSRF, contrato cerrado de RecuperarDocumentoV2, correlación de respuestas y ausencia de retry automático. 
> Añadir un alcance propio para los recursos autorizados y las revisiones recién leídas. Conservar el rechazo de evidencia y rutas aportadas por el cliente. No reutilizar el recorrido REC completo, que puede crear y avanzar otros recursos. 
> tools/e2e/tests/support/doc118-v2-fault-conductor.cjs y tests/doc118-v2-fault-conductor.test.cjs 
> Aserciones Q1/PREPARADO: cierre sin invocación e historial idempotente; Q2/AUTORIZADO: bloqueo conservado; Q3/RETORNO_OBSERVADO: confirmación por IDs sin segundo escritor. 
> El conductor actual exige un recurso NO_INICIADO y genera el fallo mediante un nuevo AvanzarLote. El intento existente necesita una entrada separada que empiece leyendo su evidencia, sin armar un fallo ni almacenar primero. Un resultado local del conductor no acredita integración real: devuelve expresamente integrationPass=false. 
> tests/ImportacionCarpetasRecuperacionV2BehaviorTests.cs, ImportacionCarpetasStagingV2BehaviorTests.cs, ImportacionCarpetasPersistenciaV2BehaviorTests.cs e ImportacionCarpetasRecuperacionHttpV2BehaviorTests.cs 
> Guardas nativas, identidad del original, exclusión, CAS, checkpoint, permisos, rollback por escritura/consolidación e idempotencia. 
> Las pruebas actuales bloquean lote detenido, expediente no vacío y otra época. Agregar escenarios específicos de la extensión propuesta y sus rechazos; conservar las garantías de los caminos anteriores. Las transacciones y consultas simuladas de estas pruebas no equivalen a una integración MySQL ejecutada. 
> tests/ImportacionCarpetasRepositoryIntegrationTests.cs y ImportacionCarpetasSegmentedRepositoryIntegrationTests.cs 
> Patrón de integración con repositorio real, observadores de fallos, barreras de concurrencia, presupuestos y controles SELECT. 
> Cubren principalmente confirmación, preparación y reservas. Extender el patrón a las escrituras de recuperación y consolidación, sobre recursos de laboratorio autorizados. Sus entradas reales pueden mutar mediante el repositorio: no llamarlas sobre el lote 76 como si fueran consultas. 
> tests/doc120-recuperacion-interfaz.test.cjs y los soportes de navegador DOC-120 
> Confirmación/cancelación, doble clic, cierre durante respuesta pendiente, pausa conservada, acuse perdido o incompatible y separación entre recuperar y reintentar. 
> Estos casos usan servicios simulados y CerrarReservaSinInicio; no prueban la recuperación V2 de un intento PREPARADO. Reutilizar el arnés visual y añadir la capacidad/acción correcta y el estado de raíz INCIERTO con creación confirmada. 
> tests/doc120-diagnostico-bloqueo.test.cjs, tests/doc131-diagnostico-browser.test.cjs, tests/doc131-e2e-reuse.test.cjs y tools/e2e/tests/support/doc131-diagnostico.cjs 
> Correlación del diagnóstico, reapertura, cursores, sanitización y ausencia de efectos en consultas. 
> El lector histórico exige fixtures específicos, dos operaciones determinadas y, según versión, un único almacenamiento confirmado; sus snapshots tienen un límite de 1000 filas. Definir lectura focal o paginada con presupuesto explícito para el lote existente, sin ampliar silenciosamente los límites ni fabricar operaciones para satisfacer el fixture. 
> tools/e2e/tests/support/doc111-importacion-carpetas.cjs, createSelectControls/verifyKnownDocument, y tests/doc132-e2e-reuse.test.cjs 
> Correlación por IDs de documento/inventario, clasificación, metadatos, nombre efectivo, nombre de listado y control físico RA/DA. 
> El verificador actual exige exactamente un documento en todo el expediente; assertNoDocuments exige cero. Ambos supuestos son incompatibles con el expediente ya poblado. Diseñar comprobación por los IDs del resultado y conservación de documentos previos, sin inferir identidad por nombre ni relajar el control a un mero conteo. 
> tests/doc117-runtime-lease.test.cjs, tools/e2e/scripts/support/doc117-runtime-lease.cjs y laboratory-runtime-lease.cjs 
> Ensayo aislado de activación/restauración, dos respaldos, hashes, guardián por tiempo o muerte del propietario y rechazo de cambios externos. 
> Acreditan restauración de archivos en laboratorio, no reversión de datos ni compatibilidad de checkpoints después de restaurar un binario. Los manifiestos históricos están ligados a otro alcance y necesitan una propuesta propia antes de tocar IIS. 
> tests/doc132-reception-laboratory.test.cjs y tools/e2e/scripts/support/doc132-reception-runtime.cjs 
> Patrón de binding temporal, custodia del candidato y restauración en finally. 
> Sólo si una prueba de fallos necesita instrumentación. No desplegar el binding histórico ni provocar otra recepción en 10213. El caso de ruta larga debe reproducirse primero con archivos de laboratorio. 
> No confundas la revinculación de originales seleccionados en el navegador, cubierta por tests/doc120-originales-recuperacion-browser.test.cjs, con recuperar el original .bin retenido y el intento documental del servidor.
> Escenarios explícitos de integración, E2E y reversión
> La propuesta debe definir al menos los siguientes recorridos con precondiciones, pasos, aserciones, efectos máximos y evidencia final:
> Integración de la copia temporal: ejecutar el staging real en un directorio de laboratorio y el runtime objetivo con sus reglas de compatibilidad. Probar el límite de ruta, la validación antes de reservar, el nombre efectivo y la copia íntegra. Un PowerShell moderno que acepte la ruta no demuestra compatibilidad del proceso .NET Framework 4.6.1.
> 
> Integración transaccional de recuperación: usar repositorio/MySQL de laboratorio y guardas nativas; inyectar fallos entre escrituras, antes de consolidar y antes de commit. Comprobar atomicidad, ausencia de escritor, conservación de originales y documentos previos y rechazo de un ejecutor rezagado. Mantener separados los resultados con dobles y los resultados con base real.
> 
> E2E visual de diagnóstico y cierre: abrir el lote seleccionado, localizar el archivo concreto, mostrar la fase documental y ofrecer únicamente la acción autorizada por el servidor. Probar cancelación, confirmación, doble clic, HTTP 409, respuesta perdida, consulta posterior y reapertura. Cerrar el intento no debe recibir originales, reanudar ni almacenar automáticamente.
> 
> E2E de continuidad seleccionada: después del cierre elegible y de una consulta coherente, permitir un guardado explícito del archivo seleccionado si el servidor lo admite y esa operación está autorizada. Comprobar una sola invocación y un solo documento nuevo por sus IDs, con nombres/índices correctos y documentos anteriores intactos. No usar Continuar importación sobre todo el lote para probar un archivo.
> 
> Reinicio y evidencia histórica: en laboratorio, crear el checkpoint, reiniciar el proceso y ejercitar la revalidación propuesta. Probar tanto la recuperación permitida como el rechazo por identidad sustituida, evidencia incompleta o ejecutor anterior no excluido. Nunca fabricar estos negativos alterando el original real de 10213.
> 
> Reversión técnica del despliegue: ensayar copia del candidato, fallo de activación, restauración desde cada respaldo, muerte del propietario y vencimiento del guardián; verificar bytes/hashes, configuración y accesibilidad esperada. Si el candidato afecta más archivos que la DLL, inventariarlos y cubrirlos también. Después de restaurar, comprobar lectura de estados/checkpoints y compatibilidad del binario anterior.
> 
> Reversión y datos ya confirmados: distinguir rollback de una transacción fallida de restaurar una versión de aplicación después de un commit. La reversión de binarios no borra documentos ni deshace la auditoría de una recuperación confirmada. Si el binario anterior no puede interpretar la evidencia nueva, definir el punto a partir del cual no procede el downgrade y la alternativa de recuperación, antes del despliegue.
> 
> Aplicación posterior al lote 76 y archivo 10213
> El lote existente es el destinatario de la corrección operativa, no un recurso descartable para generar fallos. Primero validar la corrección en laboratorio. Para una aceptación real posterior:
> El modo mutable actual de createDriver exige discardable=true mediante assertAuthorizations. No declares el lote 76 descartable para satisfacer esa guarda. Diseña un modo explícito de intervención sobre recursos existentes, con autorización, operaciones, identidad, revisiones y presupuesto cerrados; reutiliza el transporte y conserva la exigencia de recursos descartables para las suites que generan fallos. Su modo readOnly sigue sin permitir recuperar ni almacenar.
> Releer ambiente, actor autorizado, pertenencia de lote/raíz/archivo/intento, revisiones, checkpoint, detención y demás causas de incertidumbre. El intento 20163 debe revalidarse: no seleccionarlo únicamente porque aparece en esta nota.
> 
> Preparar una ventana propia, con la identidad de la cuenta y los efectos concretos, sin heredar autorizaciones de DOC-118, DOC-131 o DOC-132. Revisar las advertencias vigentes de tools/e2e/AGENT-RUNBOOK.md; no reabrir ventanas consumidas ni reutilizar sus recursos.
> 
> Fijar para el cierre: cero perfiles, publicaciones, planes, lotes, expedientes, recepciones, correcciones de nombre/índices y documentos nuevos; como máximo una solicitud de cierre sobre el intento revalidado. El historial puede crecer con la auditoría esperada; los cambios de revisión y consolidación deben estar enumerados y explicados.
> 
> Tratar un posible almacenamiento posterior como una decisión separada, después de releer el estado: como máximo una solicitud y un documento nuevo para 10213, únicamente si fue autorizada y el servidor lo permite. No acortar ni corregir su nombre por conveniencia de la prueba.
> 
> Capturar huellas antes/después de los originales y de los documentos, índices y archivos ajenos al alcance. Usar consultas focales o paginadas con un presupuesto aprobado; no persistir filas privadas ni evidencia interna completa.
> 
> Detenerse ante el primer fallo inesperado o respuesta ambigua, conservar referencias y consultar antes de cualquier nueva operación. No declarar recuperado el lote completo si quedan otras causas de bloqueo.
> 
> Corte de revisión local, 7 de diciembre de 2026
> Se ejecutaron sin acceso a IIS, autenticación ni base operativa los siguientes ocho archivos: tests/doc118-v2-driver.test.cjs, tests/doc118-v2-fault-conductor.test.cjs, tests/doc131-e2e-reuse.test.cjs, tests/doc132-e2e-reuse.test.cjs, tests/doc117-runtime-lease.test.cjs, tests/doc120-e2e-visible.test.cjs, tests/doc120-diagnostico-bloqueo.test.cjs y tests/doc120-recuperacion-interfaz.test.cjs. Resultado: 118 pruebas aprobadas, cero fallos y cero omitidas. Incluyen Chromium con servicios simulados y ensayos de archivos aislados; no acreditan una E2E real ni una corrección aplicada sobre 76/10213.
> También se ejecutó tests/doc110-perfil-importacion-behavior.test.cjs: 2 pruebas aprobadas, con compilación y ejecución del arnés nativo en .NET Framework, sin conexión ni HTTP. Las comprobaciones de integración real con MySQL y la aceptación E2E sobre IIS permanecen sin ejecutar en esta revisión.
> DOCUMENTACIÓN TÉCNICA
> Ubicar y actualizar documentación existente de importación en Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/, sus directorios Diseno/, Exploracion/, Validacion/ y las especificaciones vigentes; evitar documentos paralelos del mismo propósito. Si falta un documento requerido, registrar su ausencia y la ruta propuesta antes de crearlo. Conservar antecedentes y distinguir evidencia histórica de resultados nuevos.
> En el diseño incluir una tabla de funciones propuestas o afectadas con función, ruta, ubicación, parámetros, responsabilidad y retorno, más sus consumidores y garantías. La documentación final de una implementación autorizada debe reflejar el contrato efectivo, estados, operación, despliegue, reversión y pruebas realmente ejecutadas. Mantener secretos, staging y datos de ejecución en ubicaciones locales excluidas de Git.
> ENTREGABLE FINAL
> Entrega:
> Diagnóstico trazable al código, separando evidencia histórica y comprobaciones nuevas.
> 
> Alternativas, decisión arquitectónica recomendada y límites de seguridad de la recuperación.
> 
> Requisitos y escenarios OpenSpec, invariantes y transiciones de estado.
> 
> Contratos afectados y compatibilidad de evidencia, eventos y snapshots anteriores. No presupongas DDL; justifica cualquier cambio físico y prepara, si fuera necesario, SQL MySQL 5.1 para aplicación manual.
> 
> Tareas atómicas con área afectada, trazabilidad, complejidad y verificación, separando prevención, recuperación y presentación.
> 
> Matriz de pruebas y criterios de aceptación observables.
> 
> Estrategia de despliegue, recuperación y reversión que resuelva el tratamiento de intentos pertenecientes al proceso anterior antes de reiniciar o desplegar.
> 
> No presentes la propuesta como una implementación terminada ni como autorización para intervenir el lote. Explica por separado qué evita nuevos fallos y qué permite recuperar los ya existentes.

## Jira Metadata

- Tipo: Tarea
- Prioridad: Medium
- Labels: CORRECCION, RUTAS, TEMPORALES

## Capabilities

### New Capabilities
- `correcion-rutas-temporales`: Capacidad derivada del ticket Jira para continuar el refinamiento funcional en OpenSpec.

### Modified Capabilities
- 

## Impact

- Nueva propuesta inicial en `openspec/changes/<changeName>/proposal.md`.
- Impacto funcional pendiente de refinamiento en los siguientes artefactos OpenSpec.

## Perfil tecnologico

- Perfil de revision: legacy-webforms-vb (v1).
- Alcance: ASP.NET Web Forms, code-behind VB.NET/C# y JavaScript gradual.
- Este perfil orienta la revision tecnica; no reemplaza los requisitos funcionales ni arquitectonicos del ticket.
