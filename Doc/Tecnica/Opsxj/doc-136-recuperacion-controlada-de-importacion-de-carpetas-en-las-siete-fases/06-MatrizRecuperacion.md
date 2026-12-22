# DOC-136 — Matriz de recuperación

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Estado de la matriz

Diseño aprobado para implementar; no acredita código nuevo ejecutado. La evidencia anterior comprende 87 pruebas simuladas y siete comprobaciones locales de decisiones de UI.

| Fase y estado | Capacidad actual | Cambio acordado | Restricción que se conserva | Origen |
| --- | --- | --- | --- | --- |
| Preparación en la misma ventana | Pausa y continuación segmentada | Mensajes y pruebas por estado | Consultar no confirma ni envía | D-02, RQ-02 |
| Preparación después de recarga | Consulta referencia; selección perdida | Explicar nueva revisión o acceso al lote existente | No reconstruir consentimiento local | D-02, RQ-02 |
| Confirmación positiva sin respuesta | ConsultarConfirmacionLote | Conservar recuperación idempotente | No duplicar lote | D-03, RQ-03 |
| Confirmación negativa persistente | Solo volver a consultar | Decisión serializada y acción explícita sobre el mismo plan | false no prueba ausencia de solicitud concurrente | D-03, RQ-03 |
| Recepción PENDIENTE | Reseleccionar y enviar | Conservar flujo y metadatos | Solo con permiso y reclamación vigente | D-04, RQ-04 |
| Recepción INCIERTO con completo | Servicio no conectado | Verificar y confirmar el mismo intento | Verificar formato, contenido y pertenencia | D-05, RQ-05 |
| Recepción parcial o ausente | Sin salida de cierre | Cierre solo con exclusión y protocolo acreditados | Históricos insuficientes siguen asistidos | D-06, RQ-06 |
| Recepción rechazada conocida | Repo permite, UI no reselecciona | Capacidad elegible y envío posterior separado | No aceptar cualquier rechazo | D-06, RQ-06 |
| Recepción con escritor activo | Bloqueo | Explicación y consulta | Nunca liberar por timeout | D-04, RQ-04 |
| Creación RESERVADO sin inicio | RetomarCreacion | Reutilizar y explicar elegibilidad | Misma reserva y originales comprobados | D-07, RQ-07 |
| Creación INCIERTO con IDs | ReconciliarIntento | Mantener verificación explícita | No reinvocar creador | D-07, RQ-07 |
| Creación sin IDs suficientes | Conserva bloqueo | Resolución asistida con referencias | No inferir por nombre ni ausencia | D-07, RQ-07 |
| Índices ya fijados | Devuelve persistido | Conservar comportamiento | No reconsultar proveedor | D-08, RQ-08 |
| Índices VALORES_INCOMPATIBLES | Rechazo sin continuidad | Reevaluar snapshot y guardar resultado auditado | Sin inicio documental; no almacenar | D-08, RQ-08 |
| Almacenamiento reservado sin inicio | CerrarReservaSinInicio | Reutilizar | Guardar después exige otra decisión | D-09, RQ-09 |
| Almacenamiento PREPARADO | Cierre sin invocación | Conservar validación específica | No confirma documento | D-09, RQ-09 |
| Almacenamiento AUTORIZADO sin retorno | Mantiene bloqueo | Hacer explícita resolución asistida | No repetir escritor | D-09, RQ-09 |
| Almacenamiento RETORNO_OBSERVADO | Servidor V2; UI orientada al cierre | Ofrecer confirmar retorno conocido | Mismos documento/inventario | D-09, RQ-09 |
| Metadatos de documento incierto | Revisión/restauración limitada | Conservar y verificar regresión | No sustituir PDF | D-09, RQ-09 |
| Continuar otros recursos | Capacidad condicionada | Conservar pendientes y mensaje | No equivale a recuperar excluidos | D-13, RQ-13 |
| Cierre confirmado sin respuesta | Consulta auditoría por clave | Conservar y probar | No repetir verificación | D-10, RQ-10 |
| Cierre con pendientes/límites | No cierra | Explicar recurso y siguiente paso | No falsear COMPLETADO | D-10, RQ-10 |

## Evidencia y dependencias

La matriz final reemplazará la columna de cambio acordado por métodos implementados, IDs de pruebas y resultados. E2E real y despliegue requieren autorización específica y no se han ejecutado. El caso histórico no se usa para escribir datos de prueba.

## Verificación de pantalla de recepción

| Caso | Evidencia ejecutable | Límite |
|---|---|---|
| Capacidad ligada a revisiones y original exacto | doc136-recuperacion.browser.test.cjs, validadores y navegador | Autoridad y SQL se validan separadamente |
| Verificación de completo / cierre de parcial | Mismo archivo, XHR sintético y decisión explícita | No representa una ejecución en IIS |
| Respuesta perdida, inválida o 403 | Referencia mínima, consulta posterior y remonte | Sin nueva mutación automática |
| Servidor anterior y rollback del protocolo | Sin RPC nuevo; referencia pendiente conservada | No se desplegó un binario |
| Teclado y móvil/escritorio | Chrome 390/1280 px y capturas locales | Datos sintéticos |
| Regresión documental | doc133-recuperacion-browser.test.cjs | No acredita SQL ni SII |

## Preparación y confirmación

| Situación | Acción implementada | Evidencia / límite |
|---|---|---|
| Preparación local pausada | Continuación explícita del mismo controlador | Regresión segmentada, 41 pruebas sintéticas |
| Inventario local perdido | Consulta informativa y reselección; no transfiere PDF | Chrome sintético |
| Preparación conserva plan | ConsultarConfirmacionLote, incluso si está vencida | Chrome sintético |
| Plan con lote | Consultar el mismo lote | Servicio/proyector y navegador |
| Plan revisable vigente sin lote bajo exclusión | Ofrecer Confirmar la misma revisión | Proyección nativa; SQL concurrente aún abierto |
| Plan vencido sin lote bajo exclusión | Nueva selección por decisión explícita | Proyección nativa; SQL concurrente aún abierto |
| Lectura negativa anterior o no serializada | Diagnóstico; sin repetir ni preparar | Contrato y navegador |

## Integración SQL de recepción y confirmación

| Caso | Evidencia real del laboratorio |
|---|---|
| Dos confirmadores y consulta durante commit | Un lote; consulta espera y devuelve el lote confirmado |
| Cierre y auditoría | Una transacción; un parcial conservado |
| Fallo de auditoría antes de commit | Cierre completo revertido |
| Completo y respuesta de verificación perdida | Mismo PDF, recepción y clave; una auditoría |
| Ausencia con protocolo / histórico sin protocolo | Cierre acreditado / resolución asistida |
| Escritor activo y reclamación tardía | Sin cierre concurrente ni escritura con reclamación cerrada |
| Recuperaciones solapadas | Una auditoría; resultado histórico consultable |
| Nuevo envío y rechazo conocido | Reenvío explícito; otro intento, sin repetir el anterior |
| Plan vencido | Otra revisión como decisión; ningún lote creado por confirmación vencida |

La E2E autenticada permanece sin ejecutar hasta después de la revisión manual solicitada.

## Actualización de creación implementada

| Evidencia del intento de creación | Decisión de consulta | Efecto al consultar |
| --- | --- | --- |
| Reserva estructural sin inicio | Actualizar lote para comprobar Retomar creación auditado | Ninguno |
| Identidad y prueba de creación observadas | Verificar el expediente existente | Ninguno |
| Confirmación persistida | Consultar el mismo lote/expediente | Ninguno |
| Identidad o prueba insuficiente | Resolución asistida con referencias | Conserva bloqueo |

La consulta no crea ni comprueba físicamente el expediente. La acción posterior reautoriza y usa las reglas actuales. Históricos de recepción 5.8–5.21 aplazados.

## Índices rechazados implementados

| Condición | Acción disponible | Resultado |
| --- | --- | --- |
| VALORES_INCOMPATIBLES, recepción confirmada, expediente válido y sin historia documental | Consultar capacidad y reevaluar con confirmación | Fijar conjunto completo o conservar rechazo auditado |
| Resultado ya confirmado para la misma clave | Consultar resultado | Mismo resultado, sin nuevo proveedor ni evento |
| Respuesta no confirmable | Consultar resultado por referencias | Conserva bloqueo hasta evidencia; sin replay |
| Otro rechazo, valores ya fijados o historia ALMACENAR | Diagnóstico | Sin reevaluación |

Éxito no almacena documentos. Las reglas del plan, la recepción y el expediente se conservan. La evidencia SQL corresponde al laboratorio integral MySQL 5.7; no se declara E2E autenticada.

## V2, cierre y continuidad — estado vigente de tareas 10–11

| Evidencia/estado | Acción vigente | Límite y prueba |
|---|---|---|
| PREPARADO acreditado | Consultar y solicitar cierre sin invocación | Revalida guardia; no confirma documento. Nativo y navegador sintético. |
| AUTORIZADO sin retorno | Consulta y diagnóstico | No habilita cierre ni confirmación. Nativo y navegador sintético. |
| RETORNO_OBSERVADO clasificado, creación acreditada | Confirmar documento observado | Revalida original/relaciones con recuperación existente; no vuelve a escribir PDF. Nativo con dobles + UI. |
| Commit de recuperación positivo sin respuesta | Consultar el mismo intento | Resultado auditado DOCUMENTO_YA_CONFIRMADO; sin replay. Commit representado con doble, no SQL real. |
| Cierre sin invocación auditado | Consultar INTENTO_CERRADO | Se distingue del documento confirmado. Nativo/UI. |
| Relaciones o metadatos divergentes | Revisión/restauración existente elegible | No reemplaza PDF. Regresión sintética de restauración. |
| Lote con documentos pendientes o límite de cierre | Mantener estado e identificar recurso/límite | 10000 archivos, 128 raíces y 300 segundos existentes. Nativo/UI; SQL integral pendiente. |
| Commit de cierre sin respuesta | ConsultarResultadoCierreLote con la misma clave | Consulta la auditoría antes de otra decisión; sin repetir cierre. Nativo/UI. |
| Continuar otros recursos elegibles | Levantar pausa con observación y exclusiones actuales | Excluido conserva estado, IDs e intento. Observación vencida/escritor vivo impiden avanzar. Nativo/NTFS/UI. |

La matriz SQL 12.1 sigue parcial: 15 casos reales de recepción/confirmación y 6 de índices en MySQL 5.7, conservados en sus laboratorios separados. Los casos V2/cierre/continuidad anteriores tienen servicio real, staging/NTFS cuando corresponde y dobles de SQL; no se elevan a prueba SQL. La E2E autenticada 12.3 y la aceptación manual de estas acciones están pendientes.
