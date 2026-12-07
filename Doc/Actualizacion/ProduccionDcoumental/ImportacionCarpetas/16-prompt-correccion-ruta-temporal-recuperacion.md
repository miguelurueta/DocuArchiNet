# Prompt 16 — Corrección de rutas temporales y recuperación verificable

Actúa como arquitecto de software y especialista en .NET Framework 4.6.1, VB.NET, WebForms, ASMX, JavaScript, MySQL 5.1, IIS y procesamiento documental con garantías frente a concurrencia.

Analiza y diseña la corrección en el repositorio `D:\imagenesda\DocuachiNet\DocuArchiNet`. Respeta `AGENTS.md`, las especificaciones vigentes y el flujo OpenSpec del repositorio.

## Alcance de esta ejecución

Entrega una propuesta revisable con diseño, requisitos, criterios de aceptación y tareas atómicas. Esta ejecución autoriza exploración y documentación; no autoriza implementar código, desplegar, reiniciar IIS ni modificar datos operativos.

Utiliza las habilidades OpenSpec aplicables. Comprueba primero si existe un cambio activo equivalente. No reabras ni alteres automáticamente cambios archivados, incluido DOC-132. Separa los hechos comprobados, las hipótesis y las decisiones propuestas.

## Problema y evidencia inicial

La importación genera copias temporales dentro de esta estructura:

```text
App_Data\ImportacionCarpetas\<contexto>\<lote>\<archivo>\trabajo\<GUID>\<nombre efectivo>
```

La investigación previa del ambiente LOCAL identificó una ruta de 260 caracteres para el archivo `10213`. Una reproducción con .NET Framework 4.6.1 aceptó 259 caracteres y produjo `PathTooLongException` con 260. El manejo actual convierte la excepción en un resultado incierto genérico.

La última consulta disponible del 7 de diciembre de 2026 mostró:

- Lote `76`, en curso y con detención solicitada.
- Raíz `99`, en estado `INCIERTO`, con expediente identificado.
- Archivo `10213`, recibido, con efecto `EN_CURSO` e intento activo `20163`.
- Intento `20163`, checkpoint `PREPARADO`, sin autorización durable de invocación ni retorno registrado en la evidencia consultada.
- Otros documentos del expediente ya almacenados.
- Un evento de incertidumbre de la raíz anterior al intento `20163`.

Estos identificadores son referencias del diagnóstico, nunca condiciones fijas de la solución. Trata su estado como evidencia histórica: no presupongas que continúa vigente. Antes de cualquier intervención posterior se necesita una lectura actual y acotada del ambiente autorizado.

## Objetivos e invariantes

1. Evitar rutas temporales incompatibles con el runtime y rechazar anticipadamente las que no puedan manejarse.
2. Diseñar una recuperación verificable para intentos detenidos antes de invocar el almacenamiento.
3. Corregir la consolidación de estados y la identificación del bloqueo en la interfaz.

Conserva los originales retenidos, su contenido y referencias; los nombres efectivos autorizados; los documentos e índices ya confirmados; los snapshots y sus huellas; los permisos, revisiones, auditoría e idempotencia. No cambies las reglas de nombres introducidas por DOC-132.

Mantén las plataformas y el escritor existentes. No modifiques `workflow/ClassAlmacenamiento.vb` ni funciones compartidas congeladas por D-RI-07. Revisa el diagnóstico y las restricciones de almacenamiento del repositorio; si posteriormente se autoriza implementación, ejecuta su verificador de congelamiento antes y después sin modificar el baseline para permitir diferencias. No cambies SII, carga individual ni radicación.

## Prevención del fallo de ruta

Evalúa una raíz exclusiva para las copias de trabajo:

```text
<raíz de aplicación>\App_Data\ICWork\<GUID>\<nombre efectivo>
```

Conserva el nombre efectivo que recibe el escritor; no lo sustituyas por un GUID ni recortes el nombre documental. No traslades los originales `.bin` ni cambies sus referencias históricas.

Define:

- Validación de la ruta completa bajo las reglas efectivas de .NET Framework 4.6.1, antes de reservar un intento. No supongas que una raíz corta en esta instalación garantiza compatibilidad en todas.
- Revalidación al materializar la copia, sin abrir una ventana de sustitución entre comprobación y uso.
- Aislamiento y pertenencia de cada directorio de trabajo, permisos de la identidad de IIS, protección contra enlaces o puntos de reanálisis y control de espacio.
- Responsabilidad y momento de limpieza, distinguiendo copias activas, abandonadas y consumidas. Nunca elimines originales, evidencia o archivos de otra ejecución.
- Un error específico de ruta no admitida, compatible con los catálogos cerrados de diagnóstico y sin revelar rutas internas innecesarias al usuario.

No bases la solución únicamente en `LongPathsEnabled`, en añadir prefijos de ruta extendida ni en cambiar configuraciones globales. Si consideras una alternativa, demuestra su compatibilidad con todos los consumidores del escritor.

## Recuperación del intento existente

Investiga las restricciones actuales para cerrar un intento `PREPARADO`: lote detenido, expediente con documentos, evidencia ligada a la época del proceso y consolidación que conserva `INCIERTO`. Las pruebas existentes protegen estas restricciones; identifica qué requisitos deben evolucionar y cuáles deben conservarse.

Diseña una operación limitada a intentos cuya ausencia de invocación pueda demostrarse mediante el protocolo. No elimines globalmente los controles para hacer pasar el caso observado.

La operación propuesta debe establecer:

- Lectura y validación completas del diario durable, su orden y su correspondencia con el intento, snapshot, contexto y original.
- Ausencia de autorización de invocación y de retorno, junto con la demostración de que todos los caminos al escritor atraviesan la autorización durable.
- Exclusión efectiva de ejecutores anteriores. Demuestra que un ejecutor rezagado no puede autorizar ni invocar después del cierre.
- Revalidación tras reinicios o despliegues, comprobando identidad física, contenido, longitud, contexto y custodia del original. No ignores ni reemplaces silenciosamente la identidad de época.
- Actualización transaccional condicionada por las revisiones y el intento activo, con guardas conservadas hasta el commit, rollback íntegro y auditoría durable.
- Idempotencia ante solicitudes repetidas, respuestas perdidas y aparición de un intento posterior.
- Conservación de la detención solicitada del lote y de todos los documentos existentes. No invoques el escritor durante la recuperación.

El resultado esperado, únicamente cuando la prueba sea suficiente, es cerrar el intento con `EJECUCION_CERRADA_SIN_INVOCACION`, liberar su referencia activa y dejar el efecto del archivo en `NO_INICIADO`. Reutiliza la semántica existente cuando corresponda; documenta cualquier extensión del contrato y su compatibilidad histórica.

La ausencia de un documento por nombre, un conteo aislado o un hash coincidente no bastan como prueba. Los intentos `AUTORIZADO` sin retorno durable requieren un tratamiento distinto y conservador. Si no puedes demostrar una recuperación segura de la evidencia histórica, conserva el bloqueo y describe qué evidencia o procedimiento falta.

No propongas desbloquear mediante `UPDATE` manual, borrar intentos, limpiar flags de detención, renombrar originales o repetir automáticamente el almacenamiento.

## Consolidación e interfaz

Revisa tanto la consolidación focal como la integral. Determina la causa de cada incertidumbre antes de recalcular la raíz; distingue fallos de creación del expediente de estados propagados por sus archivos. No borres incertidumbres de otros intentos ni deduzcas una creación confirmada únicamente porque exista un identificador.

La interfaz debe identificar el recurso y la fase realmente bloqueados. Evita atribuir un problema documental a la creación del expediente cuando la evidencia confirme que esta terminó.

Define capacidades y motivos calculados por el servidor para las acciones disponibles. Distingue cerrar una reserva sin inicio, cerrar un intento preparado sin invocación y reconciliar un efecto incierto. No reutilices una acción con precondiciones incompatibles.

Cerrar un intento no reanuda el lote ni inicia un nuevo guardado. No prometas liberar todo el lote `76` al resolver `20163`: verifica las demás causas de bloqueo.

## Fuentes prioritarias

Verifica las rutas y consumidores actuales antes de diseñar:

- `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb` y sus parciales de recuperación y limpieza.
- `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb` y el adaptador legacy.
- `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.RecuperacionV2.vb`.
- `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionV2.vb` y sus parciales de persistencia y consolidación.
- `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb`, consolidación y reanudación.
- Entradas ASMX, contratos y JavaScript que seleccionan el bloqueo y ofrecen acciones de recuperación.
- Pruebas de staging V2, persistencia V2, recuperación V2, corrección de nombres, reanudación y diagnóstico.
- Especificaciones vigentes de almacenamiento, recuperación, diagnóstico y nombres documentales.

## Verificación y criterios de aceptación

Diseña una matriz de pruebas que cubra:

1. Rutas de 259 y 260 caracteres en el runtime objetivo, nombres en el máximo permitido y distintas longitudes de raíz de instalación. El rechazo anticipado no debe crear un intento activo.
2. Copia con nombre efectivo, contenido y longitud correctos; ausencia de cambios en originales y documentos confirmados.
3. Permisos insuficientes, espacio agotado, enlaces, sustituciones de directorio y limpieza concurrente.
4. Fallos antes y después de cada checkpoint; ninguna recuperación puede producir una segunda invocación.
5. Lote detenido, expediente con documentos previos y conservación de ambas condiciones tras cerrar el intento elegible.
6. Reinicio de aplicación, ejecutor anterior todavía vivo y original sustituido incluso por otro con los mismos bytes.
7. Permisos revocados, revisiones desactualizadas, diario incompleto o alterado, pérdida de guardas y rollback durante cada escritura.
8. Respuesta perdida, repetición de la recuperación e intento posterior, sin modificar el trabajo nuevo.
9. Incertidumbres ajenas al intento recuperado, consolidación focal e integral y diagnóstico correcto en la interfaz.
10. Regresión de los flujos `AUTORIZADO`, retorno observado, recuperación positiva y reglas de nombres de DOC-132.

No cambies expectativas de pruebas únicamente para aceptar menos garantías. No ejecutes E2E autenticado ni carga sin autorización explícita de ambiente y cuentas. No guardes ni imprimas credenciales, cookies o cadenas de conexión. Las consultas de control serán solo `SELECT`, acotadas y sin efectos.

## Entregables

Entrega:

1. Diagnóstico trazable al código, separando evidencia histórica y comprobaciones nuevas.
2. Alternativas, decisión arquitectónica recomendada y límites de seguridad de la recuperación.
3. Requisitos y escenarios OpenSpec, invariantes y transiciones de estado.
4. Contratos afectados y compatibilidad de evidencia, eventos y snapshots anteriores. No presupongas DDL; justifica cualquier cambio físico y prepara, si fuera necesario, SQL MySQL 5.1 para aplicación manual.
5. Tareas atómicas con área afectada, trazabilidad, complejidad y verificación, separando prevención, recuperación y presentación.
6. Matriz de pruebas y criterios de aceptación observables.
7. Estrategia de despliegue, recuperación y reversión que resuelva el tratamiento de intentos pertenecientes al proceso anterior antes de reiniciar o desplegar.

No presentes la propuesta como una implementación terminada ni como autorización para intervenir el lote. Explica por separado qué evita nuevos fallos y qué permite recuperar los ya existentes.
