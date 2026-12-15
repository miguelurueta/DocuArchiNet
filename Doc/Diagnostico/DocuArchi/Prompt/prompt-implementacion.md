# Prompt de implementación: búsqueda y navegación de Gabinetes a gran volumen

## ROL ESPERADO

Actúa como arquitecto de software y especialista en ASP.NET Web Forms, VB.NET, ASMX, JavaScript y MySQL. Implementa una corrección precisa y verificable del módulo `Docuarchi/WebFormDaPrincipal.aspx`, preservando sus funciones y la compatibilidad de los módulos que comparten sus bibliotecas.

Tu objetivo es que la búsqueda y navegación funcionen con un conjunto representativo de más de 4.500.000 registros, con consultas acotadas, contexto coherente y mensajes útiles. Debes demostrar la corrección con pruebas de integración, regresión y E2E realizadas desde la interfaz real del navegador. No cierres el trabajo con un diagnóstico, pruebas simuladas o una compilación exitosa solamente.

## 1. Contexto y límites de la evidencia

Repositorio principal: `D:\imagenesda\DocuachiNet\DocuArchiNet`.

Lee `AGENTS.md` y las instrucciones aplicables antes de trabajar. Conserva los cambios existentes; la carpeta principal es la fuente de verdad. Lee estos informes y sus evidencias locales:

- [Diagnóstico arquitectónico](diagnostico.md), en `Doc/Diagnostico/DocuArchi/Prompt/diagnostico.md`.
- [Revisión HTML/JavaScript y regresión](revision-html-js-regresion.md), en `Doc/Diagnostico/DocuArchi/Prompt/revision-html-js-regresion.md`.
- Reproducciones y metadatos referidos por ambos documentos. Sus artefactos de ejecución permanecen locales, excluidos de Git, en `.tmp/da-principal-diagnostico/`; si no están disponibles en otro checkout, reproduce las comprobaciones y documenta esa limitación.

La exploración se realizó sobre `main` en `117d55e3`. Verifica el estado actual y vuelve a comprobar los hallazgos frente al código vigente antes de editar. No uses números de línea antiguos como única evidencia.

La tabla local equivalente se llama `mercantil`. Se verificó MySQL 5.1.37/InnoDB y aproximadamente 2.306 filas según metadatos, con índices locales únicamente sobre ID. Producción tiene muchos más registros y puede tener otros índices, versión, estadísticas o configuración. No atribuyas a producción los metadatos locales ni extrapoles su rendimiento.

### RESTRICCIONES CRÍTICAS

No ejecutes E2E autenticadas, mutaciones, carga o DDL sobre un ambiente sin autorización explícita para ese ambiente y sus cuentas. Las autorizaciones de DOC-134 no se trasladan a este trabajo. Avanza con implementación y verificaciones independientes mientras precisas el alcance faltante. No almacenes credenciales, cookies, cadenas de conexión ni enlaces autenticados en Git o evidencias compartidas. Las consultas de control deben ser SELECT.

## PRECONDICIONES DE RUTAS

Continua exclusivamente en DOC-135, cambio OpenSpec `doc-135-docuarchi-actualizacion-consulta`, sin ejecutar opsxj:new otra vez. Antes de implementar, lee refinement.md, design.md, spec.md y tasks.md de ese cambio y el inventario previo de archivos exactos en design.md.

Las rutas aprobadas son: modelos en `Modelo/Docuarchi/ConsultaGabinete/GabineteQueryDefinition.vb`; DTOs en `DTOs/Docuarchi/ConsultaGabinete/GabineteQueryDtos.vb`; servicios en `Services/Docuarchi/ConsultaGabinete/GabineteQueryService.vb` y `GabineteExportService.vb`; repositorios en `Infrastructure/Repositories/Docuarchi/ConsultaGabinete/GabineteQueryRepository.vb`; adaptadores SQL/permisos/cursores en `Infrastructure/Docuarchi/ConsultaGabinete/`; servicio web en `webservice/WebServiceDocuarchi.asmx` y `webservice/WebServiceDocuarchi.asmx.vb`; descarga en `webservice/GabineteQueryExport.ashx` y su code-behind. El inventario completo incluye archivos JavaScript y pruebas exactos. No crear capas paralelas ni mover responsabilidades al code-behind de pagina.

Registrar cada .vb nuevo como Compile y assets/handlers como Content una sola vez en `GestionDocumental-Docuarchi.net.vbproj`; excluir evidencia y secretos. Todo archivo adicional requiere actualizar el inventario y revisar compatibilidad antes de crearlo. No ejecutar producto ni carga al completar solo refinamiento; los bloqueos de aceptacion B-01..B-03 permanecen explicitos en la matriz.

## 2. Recorrido que debes revisar de extremo a extremo

- `Docuarchi/WebFormDaPrincipal.aspx` y su code-behind.
- `js/Docuarchi/WebFormDaPrincipal.js`.
- `js/Docuarchi/JSOptionConsultaGabinete.js`.
- `js/Docuarchi/JSIndiceGabinete.js`.
- `webservice/WebServiceDocuarchi.asmx.vb`.
- `Docuarchi/ClassDaGabinete.vb`.
- `Docuarchi/Class_DETALLE_GABIENETE.vb`.
- `Defaul/conect.vb`.
- `js/java_general/ASMXClient.js`.
- `js/java_general/BootstrapTable.js`.
- `js/table_boo/table_boot_config.js`.
- Controladores de visor, versiones y detalle que realmente utiliza la página.

Inspecciona también el HTML renderizado, controles dinámicos, eventos, formularios, postbacks parciales y orden de dependencias. El análisis previo del ASPX estático no sustituye esa comprobación.

## 3. Defectos comprobados y riesgos que debes resolver

1. La búsqueda general y el autocompletado construyen OR de `LIKE '%valor%'` sobre múltiples campos. Hay valores concatenados a SQL y falta agrupación: `A OR B AND DBT <= 1` restringe únicamente el último término. Se reprodujeron SQL con apóstrofes sin parametrizar y búsqueda vacía convertida en `LIKE '%%'`.
2. La pantalla pagina en cliente un lote limitado a 5.000 filas. El endpoint no recibe criterios completos de paginación. `LIMIT` limita lo devuelto, no necesariamente lo examinado por MySQL.
3. El autocompletado puede recuperar 500 filas para mostrar 15 sugerencias. Reabrirlo acumula listeners: tres inicializaciones produjeron tres solicitudes para una sola entrada en una reproducción controlada.
4. Las respuestas no se validan contra gabinete y generación vigentes. Se reprodujo que una consulta antigua sobrescribe la nueva y que filas del gabinete A se aplican después de cambiar al B.
5. La selección alimenta indexación y eliminación. Una selección obsoleta, especialmente con paginación de servidor, puede enviar IDs que no pertenecen al contexto visible.
6. La acción `active_view_detail_row` depende de `Show_detail_registro_migracion` y `GABINETE_MIG`, ausentes del inventario local cargado por esta página. El callback aislado produjo ReferenceError; confirma el comportamiento en navegador antes de corregirlo.
7. La exportación obtiene los datos presentes en Bootstrap Table. Con paginación de servidor, esa memoria no representa todas las coincidencias.
8. ASMX utiliza sesión y el acceso SQL es síncrono. Evalúa la espera por sesión y la materialización/serialización del lote sin desactivar permisos ni asumir que cancelar fetch cancela la consulta SQL.
9. Hay imports duplicados y varias versiones de jQuery UI. Su existencia no acredita por sí sola una falla concreta; limpia únicamente dependencias cuyo impacto puedas verificar.

## 4. Diseño obligatorio y compatibilidad

### Consultas y seguridad

- Parametriza todos los valores de búsqueda general, avanzada y autocompletado mediante el proveedor de datos realmente utilizado. No reemplaces esta medida por quitar comillas, concatenar valores escapados o validar solo en JavaScript.
- Resuelve tablas, gabinete y campos en servidor usando metadatos autorizados. Los identificadores SQL no se parametrizan como valores: requieren una lista permitida derivada de configuración confiable. Valida también campo/dirección de orden, operadores, tamaños y cursores.
- Aplica `DBT <= 1` a todo el grupo de predicados correspondiente y conserva los demás controles de acceso. Determina con el dominio qué representa DBT; no inventes su significado.
- Separa criterios por tipo: igualdad de identificadores, números, fechas/rangos y texto. Prueba desde/hasta individual y conjuntamente, límites inclusivos, nulos y vacíos según el contrato existente.
- Documenta la semántica de `%`, `_`, apóstrofes y acentos. Parametrizar evita inyección, pero no convierte automáticamente comodines en caracteres literales.
- Rechaza en servidor la búsqueda general vacía o demasiado corta según el contrato definido. Si existe una función legítima de listar sin filtro, impleméntala como operación explícita, autorizada y paginada.
- No cambies silenciosamente una búsqueda por subcadena a igualdad, prefijo o búsqueda por palabras. Conserva los casos de negocio y presenta modos de búsqueda claros. Si la subcadena arbitraria sobre todo el volumen requiere otro índice de búsqueda o una evolución de infraestructura, explicita esa dependencia y no declares resuelto el rendimiento antes de medirla.

### Paginación y orden

- Introduce una consulta paginada específica de Gabinetes y un adaptador por instancia. Conserva los endpoints y contratos usados por otros consumidores, o añade una versión compatible.
- Define un DTO tipado con gabinete, filtros, orden permitido y tamaño máximo de página; devuelve filas y metadatos suficientes para navegar y distinguir vacío, fin de resultados y error.
- Propón páginas de 50/100 filas con un máximo validado en servidor. Usa orden determinista con ID como desempate. Para navegación profunda, evalúa cursor compatible con el orden elegido; no fuerces OFFSET creciente sobre millones sin medirlo.
- Define qué ocurre cuando el usuario cambia filtro, orden, tamaño o gabinete. Invalida el cursor previo. No incluyas un COUNT exacto por pulsación para acomodar un paginador; si la interfaz necesita totales o salto arbitrario, resuelve y mide ese requisito expresamente.
- Elimina el truncamiento silencioso de 5.000 coincidencias. La interfaz debe permitir recorrer el conjunto conforme al contrato de navegación, sin descargarlo completo al cliente.
- Preserva ID, DBT, ESTADO_FIRMA_DIGITAL y los metadatos necesarios para columnas, formatos, eventos y permisos, aunque no sean visibles.

### Contexto, eventos y experiencia de usuario

- Modela un contexto inmutable de consulta: gabinete, filtros, orden y generación. Cada operación debe comprobar que sigue vigente antes de modificar filas, mensajes, títulos, selección o spinner.
- General y avanzada deben coordinar su estado; el autocomplete debe disponer de identidad de solicitud y vinculación al mismo contexto para no invalidar accidentalmente una búsqueda válida.
- Invalida al cambiar gabinete/filtros, cerrar, reabrir o lanzar una consulta nueva. Descarta éxitos y errores antiguos. Un finally antiguo no debe ocultar el spinner de una consulta nueva.
- Inicializa el autocomplete de manera idempotente, con limpieza de listeners y temporizadores, debounce único y supresión de respuestas obsoletas. Aplica un límite real en backend antes de materializar resultados, sin perder arbitrariamente sugerencias válidas por deduplicación posterior.
- Implementa cancelación y plazos explícitos de interfaz donde corresponda. Maneja red, sesión expirada, timeout, permiso denegado, respuesta inválida y error de base de datos con mensajes accionables y un identificador de correlación, sin filtrar SQL ni secretos.
- Separa estados cargando, sin coincidencias, error y consulta cancelada. Evita doble envío por Enter y regresiones de foco, modales, postback, resize e iframe.

### Selección, detalle, acciones y exportación

- Define la selección entre páginas. Como base conservadora, usa selección de la página actual y límpiala al cambiar página o contexto; conserva otro comportamiento únicamente si está requerido y probado. Nunca conviertas implícitamente seleccionar una página en seleccionar todas las coincidencias.
- Usa ID estable y gabinete explícito, nunca el índice visual. Revalida permisos y pertenencia a gabinete en servidor para indexación, eliminación y demás acciones.
- Ninguna búsqueda, cancelación de diálogo o respuesta tardía debe generar mutaciones. Evita doble operación por doble clic o listeners repetidos y trata correctamente fallos parciales de lote.
- Resuelve detalle mediante una dependencia propia y contexto explícito. No importes el controlador completo de otra página para obtener una función global.
- Define y comunica el alcance real de exportación: página, seleccionados o todos los filtrados, según la función existente y el alcance acordado. No implementes modalidades innecesarias. Una exportación completa grande necesita un recorrido de servidor separado, permisos coherentes y lectura por bloques; no aumentes el límite del listado ni materialices millones de filas en un DataSet.

### Sesión, SQL e índices

- Inspecciona dependencias de sesión y conexión antes de modificar EnableSession. No uses Task.Run como solución a consultas costosas ni desactives autenticación para evitar esperas.
- Separa mediciones de espera, SQL, materialización, serialización, bytes y render. No registres términos sensibles ni contenidos de documentos.
- Obtén versión, motor, índices, tipos y EXPLAIN compatibles con el servidor objetivo. No presupongas herramientas modernas como EXPLAIN ANALYZE en MySQL 5.1.
- Diseña índices por consultas y selectividad verificadas. Entrega scripts separados, propósito, coste y reversión; no apliques DDL a producción sin autorización. No elimines índices existentes por considerarlos redundantes sin revisar dependencias.
- Si el objetivo sigue en MySQL 5.1/InnoDB, no propongas FULLTEXT sobre esa combinación como solución inmediata. Un índice B-tree convencional no resuelve por sí solo un comodín inicial.

### Bibliotecas compartidas

La revisión encontró referencias explícitas de ASMXClient en tres páginas, BootstrapTable en trece y table_boot_config en catorce. Repite el inventario, incluyendo cargas dinámicas relevantes.

Conserva comportamiento predeterminado, nombres globales, firmas y envoltorios ASMX existentes. Prefiere opciones por instancia y adaptadores de Gabinetes frente a cambios globales. Verifica los consumidores afectados de Workflow, Radicación, Producción, Correspondencia, Migración y Consulta Pública. Actualiza versiones de assets en los consumidores correspondientes si cambias una biblioteca compartida.

## 5. Pruebas obligatorias

Primero caracteriza el comportamiento actual y construye casos que detecten los defectos. Conserva evidencia antes/después. Las cuatro pruebas existentes de contrato global son una base y no acreditan este módulo completo.

### Integración con backend y base reales de prueba

Prueba ASMX, autorización, resolución de gabinete, parámetros y materialización con un motor compatible con el objetivo. Cubre:

- DBT aplicado a todas las ramas OR, gabinete permitido y acceso denegado.
- Apóstrofes, cadenas de intento de inyección, comodines, Unicode, números y fechas inválidas. No debe alterarse la estructura SQL ni ampliarse el acceso.
- Filtros generales/avanzados, combinaciones, valores vacíos y rangos.
- 0, 1, 50, 51, 5.000 y 5.001 coincidencias; navegación y orden deterministas sobre datos estables, sin duplicados ni omisiones.
- Cursores inválidos, reutilizados con otro contexto o fuera de permiso; tamaño y orden manipulados.
- Contrato nuevo y consumidores del contrato antiguo, incluyendo errores de sesión/red/backend y límites de respuesta.

### Regresión de interfaz y concurrencia

Usa respuestas controladas para reproducir A tardía después de B, consultas sucesivas en el mismo gabinete, error tardío, cerrar/reabrir y cambiar filtros/orden durante una petición. Comprueba que solo el contexto vigente modifica la interfaz y puede habilitar acciones.

Reabre el autocomplete 1, 3 y 10 veces, escribe rápido y borra el término. Verifica un solo listener activo por evento previsto, solicitudes acotadas y ninguna respuesta vieja aplicada. Prueba los controles dinámicos, metadatos ocultos, inicialización/destrucción de tabla y compatibilidad de helpers.

### E2E desde la interfaz real del navegador

Reproduce el criterio usado en DOC-134: navegar por la aplicación auténtica, iniciar sesión con cuentas autorizadas y operar sus controles visibles. Las llamadas directas a ASMX, un DOM simulado o stubs de servicio son pruebas complementarias; no sustituyen esta aceptación.

Las E2E son parte integral del mismo cambio DOC-135: código, pruebas, validación autorizada y evidencia saneada forman la unidad de entrega. Reutilizar exclusivamente la infraestructura existente de `tools/e2e`, incluida autenticación, configuración, validadores, Playwright, controles y utilidades de evidencia. No crear login, arnés, proyecto Playwright ni configuración `.env` paralelos; agregar únicamente los casos y puntos de entrada específicos de esta capacidad, siguiendo los patrones existentes.

Antes de autenticar, leer `AGENTS.md` y `tools/e2e/AGENT-RUNBOOK.md`. Exigir ambiente, cuentas y datos descartables expresamente autorizados para DOC-135. Usar secretos efímeros; no exponer, imprimir ni persistir credenciales, cookies, tokens o cadenas de conexión. Registrar evidencia saneada y controles solo SELECT. Cubrir autorización y control de acceso, lectura sin mutación, escrituras autorizadas sobre fixtures, concurrencia y regresión relacionada.

Respetar la configuración y los feature flags/gates existentes, sin habilitarlos arbitrariamente ni agregar listas de usuarios/grupos como activación. No cerrar sin validación autorizada; si falta algún insumo, registrar bloqueo explícito. No sustituir esa aceptación con mocks, simulaciones o evidencia ficticia. La matriz E01..E16 del refinamiento es parte obligatoria del cierre.

Con el HTML, JavaScript y backend candidatos desplegados en el ambiente de prueba:

1. Abrir Gabinetes desde la navegación normal; realizar búsqueda general y avanzada con resultados y sin resultados; comprobar mensajes, foco y finalización de carga.
2. Cambiar gabinete, filtro y orden con solicitudes pendientes; repetir cierres y reaperturas; verificar que no aparecen filas ni acciones de otro contexto.
3. Usar autocomplete tras reaperturas y escritura rápida. Revisar la red para detectar duplicación, límites y respuestas tardías.
4. Recorrer páginas iniciales, intermedias y finales; ordenar por columnas permitidas y verificar IDs y selección.
5. Abrir visor, versiones y detalle antes y después de paginar/ordenar; comprobar gabinete, documento e iframe correctos.
6. Probar indexación y eliminación individual/lote exclusivamente con fixtures aisladas autorizadas. Cubrir confirmación, cancelación, permiso denegado, doble clic y fallo parcial. Verificar valores y estado, no solo mensajes.
7. Exportar según el alcance implementado y comprobar el archivo descargado: contenido, filas, columnas y permisos.
8. Recorrer funciones representativas de los demás módulos afectados por cambios compartidos.

Registra ruta recorrida, cuenta por alias no secreto, ambiente, versión/commit desplegado, datos de prueba, resultado esperado/obtenido y evidencia visual. Revisa consola y errores de red, justificando los que sean preexistentes o parte de una prueba negativa.

Realiza controles SELECT antes/después de los intervalos de consulta y de las acciones. Distingue cambios de preparación/navegación de las mutaciones propias del caso. Una consulta debe causar cero cambios de negocio; una acción autorizada debe causar únicamente los esperados. No confundas telemetría técnica permitida con cambios de documentos.

### Rendimiento y carga

Ejecuta en un ambiente autorizado con al menos 4,5 millones de registros sintéticos o anonimizados y distribuciones representativas, sin copiar indiscriminadamente producción. Incluye términos frecuentes, raros e inexistentes, identificadores, texto, rangos y concurrencia de varias sesiones. Añade peticiones simultáneas de la misma sesión para evaluar esperas.

Antes de ejecutar, registra hardware, versión/configuración, perfiles de concurrencia, duración y presupuestos numéricos de aceptación para p95, errores, tamaño de respuesta y recursos. Si faltan, propón valores explícitos para acordarlos; no declares aceptable el rendimiento con criterios inventados después de medir.

Compara antes/después con la misma carga y datos. Reporta p50/p95, throughput, errores, consultas, filas examinadas/devueltas cuando el motor permita medirlas, bytes, memoria y tiempos por etapa. Separa caché fría/caliente cuando sea relevante. Las pruebas sobre la pequeña tabla local no acreditan escala de producción.

## 6. Secuencia y entrega

1. Verifica instrucciones, estado Git, contratos, consumidores y evidencias. Identifica lo comprobado, lo hipotético y lo pendiente de medición.
2. Presenta un diseño concreto: contrato paginado, semántica de búsqueda, estado de interfaz/selección, exportación, compatibilidad y mediciones. Avanza en decisiones reversibles autorizadas; pide únicamente información que no pueda obtenerse del repositorio o del ambiente permitido.
3. Implementa por pasos revisables: SQL seguro y agrupado; contexto y listeners; API/listado paginados; acciones/detalle/exportación; optimización guiada por planes.
4. Compila, ejecuta integración y regresión; después ejecuta E2E de navegador y carga con el alcance autorizado. Corrige fallos y vuelve a probar los recorridos afectados.
5. Entrega código en la carpeta principal, documentación, cambios de configuración/DDL separados, estrategia de reversión y matriz de pruebas con evidencia y limitaciones. Registra en Git los cambios del alcance autorizado y comunica el estado real de sincronización. No publiques, merges ni despliegues a producción por inferencia de este prompt.

## DOCUMENTACIÓN TÉCNICA

Ubicar y actualizar documentación existente en `Doc/Diagnostico/DocuArchi/Prompt/` y `Doc/Tecnica/Opsxj/doc-135-docuarchi-actualizacion-consulta/`. Mantener los siete documentos técnicos de DOC-135 y sus vínculos con decisiones, requisitos, tareas y casos. Si una referencia o evidencia no existe, registrar su ausencia y ruta requerida. Conservar el contexto Jira original como fuente histórica y actualizar los artefactos de diseño ante cualquier cambio de alcance.

## ENTREGABLE FINAL

La entrega debe incluir código de producto y pruebas del mismo cambio, documentación actualizada, scripts DDL/reversa separados cuando correspondan y evidencia reproducible de comandos y resultados. Exigir compilación MSBuild del proyecto y paquete aislado con hashes; pruebas unitarias de comportamiento productivo, integración real, regresión, E2E de navegador y QA manual verificable. Una tabla de evidencia debe identificar comando, fecha, candidato, resultado, referencia y limitaciones para cada nivel. El informe final debe distinguir implementación, pruebas aprobadas y bloqueos operativos.

## 7. CRITERIOS DE ACEPTACIÓN

- SQL parametrizado e identificadores autorizados; agrupación DBT verificada y permisos preservados.
- Paginación real sin truncamiento silencioso ni carga completa del universo en el navegador.
- Respuestas obsoletas descartadas; inicialización idempotente; selección y acciones ligadas al contexto correcto.
- Visor, versiones, detalle, indexación, eliminación y exportación conservan su contrato probado.
- Bibliotecas y módulos compartidos sin regresiones detectadas en la matriz correspondiente.
- Compilación, integración, regresión y E2E de navegador aprobadas sobre la misma versión candidata identificada.
- Rendimiento acreditado sobre volumen representativo contra presupuestos establecidos previamente.
- Evidencias reproducibles y sin secretos, con fallos y limitaciones expresos.

Si falta autorización o infraestructura para una prueba obligatoria, informa exactamente qué quedó implementado y verificado y qué aceptación sigue pendiente. No marques el trabajo completamente validado, no conviertas un bloqueo en un PASS y no prometas ausencia absoluta de regresiones.
