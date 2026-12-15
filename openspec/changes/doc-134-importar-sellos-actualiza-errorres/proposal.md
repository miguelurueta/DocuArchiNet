## Why

IMPORTAR-SELLOS-ACTUALIZA-ERRORRES. Ver detalle funcional completo del ticket en la seccion Jira Details.

## What Changes

- Se genera automaticamente una propuesta OpenSpec basada en el issue DOC-134.
- Se formaliza una propuesta OpenSpec inicial derivada del ticket Jira.
- Se captura el resumen y la descripcion del ticket como punto de partida para refinement posterior.
- Se deja lista una base coherente para continuar con design, specs y tasks.

## Jira Details

> Prompt 14 — Diagnóstico útil de consultas SII, ausencia de inscripciones y token vencido
> Actúa como desarrollador senior de   WebForms,   y JavaScript. Implementa una corrección focalizada en la importación moderna de documentos SII para que el usuario comprenda los resultados de una consulta y soporte pueda rastrear los fallos. Investiga primero el código vigente y crea un cambio OpenSpec nuevo, sin modificar cambios archivados ni inventar identificadores Jira.
> Lee AGENTS.md antes de actuar. La experiencia moderna es oficial: las referencias históricas a gates, usuarios piloto o vuelta al recorrido legacy en otros documentos no autorizan reintroducirlos. Conserva los cambios locales previos, especialmente los que ya existan en GestionDocumental-Docuarchi.net.vbproj.
> Objetivo y resultado visible
> Sustituir mensajes como No fue posible abrir la importación: SII_QUERY_PROVIDER_ERROR por resultados diferenciados, mensajes funcionales y una referencia de seguimiento cuando exista un fallo real.
> El usuario debe poder distinguir:
> Consulta válida con sellos disponibles.
> 
> Consulta válida sin inscripciones para la referencia solicitada.
> 
> Inscripciones existentes cuyos sellos no están disponibles o son ambiguos.
> 
> Token SII vencido o inválido durante la consulta.
> 
> Rechazo de SII, problemas de conexión, tiempo agotado y respuesta inválida.
> 
> La corrección incluye backend, contrato, adaptación JavaScript, estado del modal y diagnóstico. No basta con reemplazar una cadena en la pantalla.
> Evidencia de la exploración
> Se observaron estas respuestas reales del proveedor. Solo estos fragmentos funcionales se conservan como evidencia; los fixtures nuevos deben usar datos sintéticos.
> Sin resultados:
> {
>   "codigoerror": "9999",
>   "mensajeerror": "No se encontraron resultados para el radicado solicitado",
>   "inscripciones": []
> }Token vencido:
> {
>   "codigoerror": "9998",
>   "mensajeerror": "Token Expirado",
>   "inscripciones": []
> }También se comprobó una respuesta 0000, sin mensaje de error, con tres inscripciones. Cada una contenía un sello tipoanexo=505 y soportes 518 y 519. El listado de sellos debe conservar exclusivamente los anexos 505.
> Una consulta manual encontró la tabla de telemetría vacía y una única fila activa del proveedor INTEGRACIONSII. Esto no demuestra la causa de la ausencia de registros, ni permite concluir que la petición HTTP no ocurrió. No atribuirla a permisos, columnas o despliegue sin evidencia adicional.
> La exploración ejecutó 32 pruebas existentes, todas correctas, y dos reproducciones en memoria con módulos productivos: pérdida del mensaje/referencia de un error y pérdida del motivo de un resultado vacío. Esas pruebas describen el comportamiento anterior; no acreditan esta corrección ni una prueba contra el servidor.
> Evidencia visual adicional: resultados de otra tarea después de un error
> La grabación revisada el 15 de diciembre de 2026 muestra este recorrido:
> Hacia el segundo 13, la tarea A presenta una consulta exitosa con tres sellos y su recibo.
> 
> Hacia el segundo 23, se abre otra tarea B y la consulta falla con SII_QUERY_PROVIDER_ERROR, pero permanecen el recibo de A, el contador de tres documentos y sus mismas filas, con acciones de vista previa y preparación visibles.
> 
> Hacia el segundo 26, la mezcla de contexto y resultados continúa. La grabación no muestra que esas acciones hayan sido ejecutadas ni demuestra un almacenamiento incorrecto; sí acredita que los datos visibles no son un resultado válido de B.
> 
> El fallo exige corregir la pertenencia y vigencia de los resultados, además del texto de error. No conservar las filas antiguas como fallback cuando una nueva consulta falla. La grabación es evidencia del comportamiento actual, no una E2E automatizada aprobada de la futura corrección.
> Lecturas y puntos de intervención
> Backend:
> Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiExternalImportProviderClient.vb: QuerySealAsync, QueryItemsAsync, ResolveImageAsync y ObserveAsync.
> 
> Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiImportContractMapper.vb: MapQuery y normalización de la respuesta.
> 
> Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiImportProvider.vb: composición de la consulta y mapping.
> 
> Infrastructure/Workflow/ImportarServicioWeb/Http/ExternalImportHttpErrorMapper.vb.
> 
> Infrastructure/Workflow/ImportarServicioWeb/Http/ExternalServiceAttemptTelemetry.vb.
> 
> Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlExternalServiceTelemetryRepository.vb.
> 
> webservice/WebServiceImportarServicioWebModern.asmx.vb: QueryItems, FailureQuery, ErrorDto, whitelist y composición del recorder.
> 
> DTOs/Workflow/ImportarServicioWeb/ImportarServicioWebDtos.vb y modelos de telemetría.
> 
> Frontend:
> js/workflow/importar-servicio-web/importar-servicio-web-api.js.
> 
> js/workflow/importar-servicio-web/sii/importar-servicio-web-sii-contract-mapper.js.
> 
> js/workflow/importar-servicio-web/sii/importar-servicio-web-sii-adapter.js.
> 
> js/workflow/importar-servicio-web/importar-servicio-web-core.js.
> 
> js/workflow/importar-servicio-web/importar-servicio-web-ui.js.
> 
> Adaptadores ENLASE y presentación compartida que puedan verse afectados.
> 
> Problemas concretos que debes resolver:
> Cliente y mapper convierten 9999 en una excepción genérica antes de distinguir la respuesta sin resultados.
> 
> El DTO de error ya dispone de Codigo, MensajeVisible, ReferenciaTrazabilidad y EsReintentable, pero la cadena de adaptación pierde información.
> 
> El mapper JavaScript construye un Error únicamente con el código. El adaptador descarta ProviderResultCode; el core y el render usan mensajes genéricos.
> 
> La UI solo actualiza la lista en estados con resultados o completados: revisar limpieza al abrir otra tarea, al iniciar otra consulta y al terminar vacía o con error.
> 
> La telemetría repite el código interno como código de dependencia, escribe un diagnóstico común y silencia los fallos del recorder.
> 
> Reglas funcionales obligatorias
> 1. Clasificación explícita y compartida
> Centraliza la clasificación del resultado SII para evitar reglas incompatibles entre transporte, mapper y presentación.
> 
> Reconoce el caso conocido sin resultados solamente al combinar codigoerror=9999, el mensaje funcional aprobado y una propiedad inscripciones que sea un array vacío. Normaliza únicamente diferencias inocuas de espacios y mayúsculas; cualquier variante semántica nueva necesita evidencia y prueba.
> 
> Para 0000 con mensaje vacío y inscripciones: [], devuelve también una consulta vacía válida.
> 
> No conviertas todos los 9999 en listas vacías. Un rechazo diferente sigue siendo un error, aunque incluya inscripciones: [].
> 
> Si faltan propiedades requeridas, el JSON no es válido o inscripciones tiene un tipo incorrecto, conserva un error de contrato. No presentar una respuesta incompleta como una ausencia de documentos comprobada.
> 
> Si la respuesta contiene inscripciones, pero ninguna imagen 505 para alguna de ellas, informa que el sello no está disponible. Si hay varios sellos 505 donde se exige uno, informa la ambigüedad; no elijas el primero silenciosamente.
> 
> La clasificación de consulta vacía se aplica al listado. Si un recurso previamente seleccionado desaparece al descargar o ejecutar, mantén un fallo explícito; no lo conviertas en éxito vacío ni completes una importación inexistente.
> 
> Mantén separada la capacidad de sellos de la consulta de anexos ENLASE. No extiendas a ENLASE el significado de un mensaje de sellos sin caracterizar su contrato.
> 
> 2. Renovación acotada del token para consultar
> Trata 9998 como fallo del acceso temporal a SII, nunca como ausencia de inscripciones.
> 
> En el listado de sellos, permite una sola renovación: obtener token, consultar; si la consulta devuelve 9998, obtener otro token y repetir esa consulta una vez.
> 
> Máximo dos solicitudes de token y dos consultas de sellos por operación de listado. Una respuesta normal, vacía o con otro error no activa renovación.
> 
> Si falla la renovación o la segunda consulta también devuelve 9998, termina con un error funcional y referencia de seguimiento; no hay recursión ni bucle.
> 
> Conserva cancelación, límites de tiempo y contexto autorizado. Todas las llamadas adicionales deben tener telemetría y compartir la correlación de la operación.
> 
> Esta renovación no autoriza repetir ExecuteImportIntent, almacenamiento, creación de expedientes, relaciones, auditoría ni otros efectos. No envuelvas toda la importación en un reintento.
> 
> No añadas renovación automática a preview o descarga como consecuencia accidental de modificar un helper compartido. Cualquier ampliación de ese alcance requiere caracterización independiente.
> 
> 3. Contrato y mensajes de pantalla
> Conserva los contratos publicados. Reutiliza ProviderResultCode para identificar la consulta vacía y los campos existentes del DTO de error. Si necesitas campos aditivos, define su compatibilidad y cúbrelos con pruebas.
> 
> Preserva de extremo a extremo código estable, mensaje público, referencia y posibilidad de reintento. No reduzcas de nuevo todo a Error.message.
> 
> Usa un catálogo de mensajes controlados. No propagues directamente mensajeerror, excepciones, SQL ni cuerpos HTTP externos a la pantalla.
> 
> La referencia del recibo y el código de barras deben proceder del contexto resuelto por el servidor. El nombre externo radicado de consultarInformacionSello recibe el código de barras según el contrato vigente; esta corrección no cambia ese mapeo.
> 
> Ante una consulta vacía, muestra un aviso informativo, por ejemplo: SII no encontró inscripciones disponibles para el código de barras 12345678. No usar el prefijo de fallo ni un código técnico como mensaje principal.
> 
> Ante sellos faltantes, muestra: SII encontró inscripciones, pero no tienen un sello disponible. Ante ambigüedad, informa que el sello requiere revisión.
> 
> Ante renovación fallida, muestra: No fue posible renovar el acceso a SII. Intente nuevamente; si persiste, comunique la referencia de seguimiento a soporte.
> 
> Distingue acceso rechazado, tiempo agotado, conexión no disponible y respuesta inválida. Habilita reintento solo cuando corresponda.
> 
> Para errores desconocidos, conserva un fallback seguro con referencia. Los códigos técnicos pueden estar en un detalle de soporte; no deben ser la única explicación al usuario.
> 
> Actualiza tarea y recibo en el modal también al terminar sin resultados. Limpia filas, selecciones, modelos de preparación y vista previa de consultas anteriores; un resultado tardío de otra tarea o consulta no debe repoblar la pantalla actual.
> 
> Invalida resultados y acciones al iniciar cada consulta, incluso cuando se repita la misma tarea. No basta con limpiar el DOM al recibir el error: hay que invalidar también resultData, trustedRadicado, catálogo/selección de preparación y el modelo de lista del adaptador. Conserva intacta la lista de documentos ya almacenados de la tarea fuera del modal de importación.
> 
> Vincula cada consulta a un snapshot de tarea, proveedor, capacidad y generación de petición. Solo una respuesta vigente de ese contexto puede aportar recibo, filas y acciones. Al cerrar o cambiar de tarea, invalida la generación anterior; un callback tardío no debe actualizar el modal ni volver a habilitarlo.
> 
> radicado(control) no debe dar prioridad a un trustedRadicado obtenido para otra tarea o consulta. Si la respuesta vigente no confirma el recibo, usa únicamente una fuente actual y verificada o muestra un indicador de dato no disponible; nunca el recibo anterior.
> 
> Ante consulta pendiente, vacía o fallida, no deben existir filas antiguas operables. Los handlers de vista previa, selección y preparación también deben rechazar elementos de una generación invalidada, aunque se invoquen desde una referencia DOM conservada. No confiar solo en ocultar botones.
> 
> Una consulta vacía nunca habilita preparar/importar y no cambia tarea, documentos ni auditoría de negocio.
> 
> 4. Telemetría que permita diagnosticar
> Conserva por cada llamada: operación, resultado normalizado, código original SII cuando exista, código interno, tarea, referencia de negocio, correlación, duración y posibilidad de reintento.
> 
> Usa CodigoDependencia para el código SII original cuando corresponda, en lugar de repetir siempre el interno. Para fallos HTTP, conserva el estado disponible sin inventarlo.
> 
> Define y documenta cómo se contabiliza una consulta válida sin resultados: no es indisponibilidad del servicio. Debe poder distinguirse de los fallos y conservar el motivo normalizado.
> 
> Registra un motivo funcional controlado; no guardes el JSON original, mensajeerror sin clasificar, credenciales, tokens, cookies, conexiones, URLs firmadas ni datos personales.
> 
> Si falla la escritura SQL, deja un diagnóstico alternativo en la infraestructura local de eventos/trazas, con código catalogado y correlación. No muestres la excepción SQL al usuario ni registres su texto crudo. No reutilices identificadores de eventos de Login 2FA.
> 
> La falla de telemetría no debe cambiar el resultado del proveedor, repetir la llamada HTTP ni disparar otra importación. El diagnóstico alternativo debe ser de mejor esfuerzo y no crear fuentes de eventos privilegiadas en ejecución.
> 
> Comprueba el contrato de columnas y proveedor activo mediante consultas de control SELECT. No apliques DDL/DML ni cambies permisos para suponer resuelta la tabla vacía. Si falta una migración, identifica exactamente cuál y prepara la evidencia de la diferencia.
> 
> Pruebas nuevas obligatorias
> Utiliza respuestas sintéticas. No copies los payloads completos de la conversación: contienen URLs firmadas y datos personales. Prueba el clasificador   realmente compilado, el cliente con transporte simulado y el recorrido de los módulos JavaScript; las expresiones regulares sobre código no bastan para acreditar esta corrección.
> Caso
> Resultado que debe verificarse
> 9999 con mensaje conocido y array vacío 
> Estado informativo vacío; explicación específica y cero efectos de importación. 
> Otro 9999 con array vacío 
> Error, mensaje público seguro y referencia conservada. 
> Mensaje conocido pero inscripciones no vacías, ausentes o mal tipadas 
> No clasificar como vacío; rechazar contradicción/contrato inválido. 
> 0000 con cero, una y varias inscripciones 
> Estado vacío correcto o listado completo; solo sellos 505. 
> Inscripción sin sello 505, o con más de uno 
> Mensaje funcional de falta/ambigüedad; sin selección arbitraria. 
> Primer 9998 y segundo intento exitoso 
> Una renovación y éxito; conteo exacto de token/consulta. 
> 9998 seguido de otro 9998 o renovación fallida 
> Fin acotado con error; ninguna tercera consulta. 
> Token inicial fallido, timeout, cancelación o JSON inválido 
> Clasificación correcta; sin reintentos ajenos a la política. 
> Consulta vacía o normal sin 9998 
> Una petición de token y una consulta de sellos; sin llamadas por fila. 
> Error del servidor con mensaje, referencia y retry flag 
> La UI conserva los campos y presenta la explicación; no imprime solo el código. 
> Abrir tarea A con resultados y luego tarea B vacía o fallida 
> No quedan filas, selección, contexto o preview de A. 
> Reconsultar la misma tarea y fallar, o invocar un handler de una fila invalidada 
> Se descartan los resultados anteriores y no se abre preview/preparación ni se crea una intención con ellos. 
> Respuesta tardía de una consulta anterior 
> No sobrescribe el contexto ni los resultados actuales. 
> Falla del recorder SQL y del registro alternativo 
> Se conserva el resultado funcional; diagnóstico de mejor esfuerzo y cero repetición HTTP. 
> Contenido externo con HTML, scripts, tokens o URLs firmadas sintéticos 
> No se ejecuta HTML ni se expone contenido sensible en mensajes, evidencia o logs. 
> Elemento seleccionado que desaparece al descargar 
> Falla explícita; ninguna finalización exitosa o almacenamiento duplicado. 
> Recorrido ENLASE y consultas de preflight 
> Sin cambio semántico accidental ni llamadas SII adicionales. 
> Extiende o reutiliza las suites existentes de core, query contract, mapper, adapter, provider, HTTP, telemetría, UI y ENLASE. Mantén las invariantes de importar-servicio-web-query-no-extra-sii-calls.test.cjs y importar-servicio-web-preflight-no-sii-calls.test.cjs, documentando la excepción acotada de renovación tras 9998 únicamente en la consulta.
> Mantén .NET Framework 4.6.1 y las dependencias compatibles del repositorio. Ejecuta las pruebas pertinentes con node:test, los escenarios de comportamiento   Framework con dependencias simuladas y MSBuild del proyecto. Para la interfaz, usa el arnés local existente sin red real; verifica el texto y los controles visibles, no solo los estados internos. No introduzcas otro framework de pruebas ni un runner paralelo de autenticación.
> E2E obligatorias y criterio de cierre
> La entrega debe incluir y ejecutar pruebas E2E. Las pruebas unitarias, revisiones con expresiones regulares, contratos estáticos y reproducciones en memoria son complementarias; no sustituyen la evidencia de la aplicación operando desde el navegador.
> Infraestructura y niveles de evidencia
> Lee tools/e2e/AGENT-RUNBOOK.md y reutiliza la plataforma tools/e2e/scripts/run-workflow-e2e-platform.cjs, su registro de escenarios y el adaptador tools/e2e/scripts/adapters/importar-servicio-web-e2e-adapter.cjs. Extiéndelos de forma focalizada; no crees otro login, runner, proyecto Playwright ni almacén de secretos.
> 
> Usa Playwright/Chromium de tools/e2e y los assets productivos. La prueba debe abrir el modal mediante la acción normal del usuario y verificar mensajes, contexto, controles y limpieza de resultados en el DOM visible.
> 
> Distingue tres evidencias: integración local de navegador con respuestas simuladas; E2E completa con WebForms/ASMX y backend productivos frente a un stub SII controlado; smoke de lectura contra SII real en el ambiente autorizado. Cada informe debe identificar cuál se ejecutó.
> 
> Para demostrar la renovación 9998 y su conteo, la E2E completa debe recorrer navegador -> ASMX -> cliente HTTP productivo -> stub SII. Simular solamente la respuesta ASMX con page.route no demuestra la renovación del backend ni acredita esa E2E completa.
> 
> El stub de token/consulta solo puede usarse en un ambiente aislado autorizado, como dependencia externa de la composición productiva. No agregar endpoints de diagnóstico a producción, puertas por usuario ni ramas de negocio exclusivas de pruebas.
> 
> Usa escenarios de consulta/lectura. El escenario histórico import-sii-retry corresponde a ejecución: no lo reutilices para justificar un reintento de importación o almacenamiento en esta corrección.
> 
> Las E2E autenticadas requieren autorización explícita del ambiente, cuentas y recursos de prueba. No reutilices ventanas o autorizaciones históricas del runbook como autorización para una corrida nueva. La solicitud de estas pruebas no identifica por sí sola ese alcance.
> 
> Matriz mínima de E2E
> ID
> Recorrido desde la pantalla
> Aserciones obligatorias
> SII-DIAG-E2E-01 
> Abrir consulta con 0000 y varias inscripciones 
> Lista visible completa de sellos 505; soportes 518/519 excluidos; tarea y recibo correctos. 
> SII-DIAG-E2E-02 
> Abrir consulta con el 9999 conocido sin resultados 
> Aviso informativo específico, lista vacía, sin código técnico como explicación principal ni controles habilitados para importar. 
> SII-DIAG-E2E-03 
> Abrir consulta con 0000 y array vacío 
> Estado vacío informativo y contexto actualizado; cero preparación o ejecución. 
> SII-DIAG-E2E-04 
> Primer 9998, renovación y consulta exitosa 
> El usuario llega al listado; stub confirma exactamente dos tokens y dos consultas; ningún endpoint de ejecución invocado. 
> SII-DIAG-E2E-05 
> 9998 repetido o renovación fallida 
> Fin acotado, mensaje comprensible y referencia visible; cero tercer intento y cero ciclo de reconsulta automática. 
> SII-DIAG-E2E-06 
> Otro 9999, acceso rechazado, timeout o respuesta inválida 
> Cada variante tiene explicación y acción apropiadas; no se convierte en ausencia de inscripciones; no expone respuestas crudas. 
> SII-DIAG-E2E-07 
> Inscripción sin sello o con sellos ambiguos 
> Aviso funcional de falta/ambigüedad; no aparece una selección arbitraria o un documento importado. 
> SII-DIAG-E2E-08 
> Reproducir la grabación: A con tres sellos, cerrar, abrir B y fallar; repetir con B vacía, respuesta tardía de A y reconsulta fallida de la misma tarea 
> Desde el inicio de cada consulta desaparecen las tres filas y su contador; no se conserva el recibo de A ni una selección/preparación/preview anterior. No hay botones de filas antiguas operables; handlers invalidados tampoco hacen llamadas de preview, preflight o creación de intención. 
> SII-DIAG-E2E-09 
> Consulta con falla controlada de telemetría 
> El resultado funcional se conserva; diagnóstico alternativo verificable por correlación; no se repite HTTP ni se ejecutan mutaciones de negocio. 
> SII-DIAG-E2E-10 
> Abrir y cerrar el modal compartido de ENLASE 
> Continúan su contexto, estados y acciones correctos; sin heredar clasificación de sellos ni disparar importación/asignación. 
> Ejecuta las variantes de error de forma determinista con el stub SII y las dependencias aisladas autorizadas. No provoques expiraciones, fallas SQL o indisponibilidad deliberada en producción para cubrirlas. El smoke real debe comprobar al menos una referencia autorizada con sellos y otra sin resultados; acredita el 9998 real solo si existe una condición autorizada y reproducible, sin reemplazar la E2E controlada.
> Evidencia y condiciones para aprobar
> Por cada escenario, conserva resultado PASS, FAIL o BLOQUEADO, versión/commit del código, ambiente, nivel de evidencia y aserciones observadas. Solo marca PASS después de ejecutarlo.
> 
> Guarda capturas saneadas de los mensajes y controles, reporte del navegador, correlación y conteos por operación. No guardes HAR, trazas de red o logs sin sanear que contengan credenciales, tokens, cookies, documentos o URLs firmadas. El stub debe registrar contadores y metadatos seguros, no cuerpos sensibles.
> 
> Verifica con controles SELECT antes/después que no cambiaron tarea, documentos, expedientes ni auditoría de negocio. La telemetría de las consultas sí puede registrar nuevos intentos; no la confundas con una mutación de negocio prohibida.
> 
> Las E2E deben fallar si el mensaje vuelve a ser únicamente SII_QUERY_PROVIDER_ERROR, si otro 9999 se convierte en vacío, si hay un tercer intento, si quedan resultados de otra tarea o si se llama a CreateImportIntent/ExecuteImportIntent desde los escenarios de lectura.
> 
> Para SII-DIAG-E2E-08, conserva capturas saneadas antes/durante/después del cambio de tarea, verifica contador, recibo y ausencia de filas/acciones anteriores, y comprueba cero llamadas producidas por los handlers invalidados. No aceptes una aserción limitada a que cambió el identificador de tarea o apareció un mensaje de error.
> 
> No declares la corrección completamente cerrada solo con mocks o pruebas locales. Si falta autorización o infraestructura para la E2E completa o el smoke real, entrega el trabajo verificable e identifica esa validación como BLOQUEADA/PENDIENTE, con el motivo y alcance faltantes; no inventes resultados.
> 
> Límites y entrega
> No modificar ClassAlmacenamiento, los endpoints legacy, la política de duplicados/reimportación ni la persistencia documental para resolver mensajes de consulta.
> 
> No descargar los archivos ni abrir las URLs firmadas aportadas en la conversación.
> 
> No ejecutar llamadas reales a SII, E2E autenticadas, carga, despliegue o cambios en bases del ambiente sin el alcance y autorización correspondientes. Las pruebas locales simuladas sí forman parte de esta implementación.
> 
> Prepara y ejecuta las E2E obligatorias según la sección anterior dentro de la autorización disponible; registra el alcance autorizado sin publicar secretos y deja explícitas las validaciones reales bloqueadas.
> 
> Si agregas fuentes   o recursos JavaScript/CSS, inclúyelos explícitamente en el .vbproj, valida su publicación y actualiza las versiones de assets necesarias para evitar caché antigua. Preserva los cambios locales previos del proyecto.
> 
> Documenta la clasificación, los mensajes, el límite de renovación, el conteo de llamadas y el diagnóstico de telemetría. Distingue evidencia local, evidencia del ambiente y comprobaciones pendientes.
> 
> Entrega cambios en la carpeta principal, pruebas con resultados verificables y commit Git. Informa la sincronización con remoto; publica o fusiona únicamente dentro de la autorización de la sesión.
> 
> El informe final debe explicar qué ve ahora el usuario, qué se corrigió, cómo se probó y qué falta verificar en el ambiente, incluyendo la matriz E2E y sus resultados reales. No declares solucionado el almacenamiento de telemetría solo porque exista un fallback.

## Jira Metadata

- Tipo: Tarea
- Prioridad: Medium
- Labels: ACTUALIZACION, ERRORES, IMPORTACION, SELLOS

## Capabilities

### New Capabilities
- `importar-sellos-actualiza-errorres`: Capacidad derivada del ticket Jira para continuar el refinamiento funcional en OpenSpec.

### Modified Capabilities
- 

## Impact

- Nueva propuesta inicial en `openspec/changes/<changeName>/proposal.md`.
- Impacto funcional pendiente de refinamiento en los siguientes artefactos OpenSpec.

