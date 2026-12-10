# DOC-133 — Contratos e integración

Corte37: corrección del rechazo de retorno observado INCIERTO instalada en LOCAL, ventana e760 propia autorizada/consumida, PASS/COMMITTED; DLL e429d462..., retorno e6e29e54..., seis assets y respaldos verificados, tres GET públicos200, sin mantenimiento residual.17 casos nativos/81 regresiones PASS. Diagnóstico real en dos ventanas propias:12SELECT, estado estable y15/16 comprobaciones del contenido coincidentes; falla el predicado de estado/referencias. Cero reparación/reanudación/guardado del agente;66/71 y5 tareas abiertas. [Defecto, pruebas, límites e instalación](37-RestauracionDeRetornoIncierto.md). Los cortes inferiores son históricos.

Corte36: corregida la revisión que quedaba fuera de vista en la prueba manual. Revisión/comprobación antes de las listas, foco y Tab verificados;76/76 regresiones y focal6/6 PASS. IIS entrega los dos JS corregidos con hashes concordantes. DLL actual8b1ffad8... de origen no atribuido, distinta de360224e8...; no reemplazada ni certificada por esta verificación de interfaz. Cero SQL/login/efectos documentales del agente;66/71 y5 tareas abiertas. [Hallazgo, evidencia y prueba manual](36-RevisionVisibleTrasPruebaManual.md). Los cortes inferiores son históricos.

Corte35: LOCAL disponible para prueba manual. Ventana9240 autorizada/consumida y activación PASS; seis assets verificados,12 respaldos originales y12 compatibles, tres GET públicos200, sin mantenimiento residual ni cambios de config/ACL/pool. DLL360224e8..., código885b811b. Cero SQL operativo/sesiones autenticadas/efectos76 del agente. Integración/E2E de reparación y aceptación integral continúan sin acreditar;66/71,5 abiertas. [Instalación y pasos manuales](35-LocalDisponibleParaPruebaManual.md). Los estados inferiores son históricos.

Corte34: restauración textual del documento existente, guardas exclusivas de ambos originales, transacción única, auditoría y consulta durable, interfaz explícita y prevención por charset/longitud implementadas.66/71 verificadas localmente,5 pendientes.14 casos nativos,6 browser,58 regresiones y build/lectores v3 PASS. Paquete LOCAL9240 preparado/--check PASS sin activar; integración/E2E reales y resolución76 sin ejecutar. [Código, evidencia y límites](34-RestauracionImplementada.md). Los cortes inferiores son históricos.

Corte33: continuidad segura por recurso, control CAS/idempotente y editor independiente implementados y verificados localmente;58/71 tareas,13 pendientes.16 casos nativos,6 browser, regresiones y build/lectores compilados PASS. Pausa/revisión/evento propios conservan inciertos y marcadores; sin almacenamiento automático. Reparación del documento existente e integración/E2E reales siguen pendientes. No hubo SQL real, despliegue ni efectos sobre76. [Comportamiento, evidencia y límites](33-ContinuidadSeguraYEditor.md). Los cortes inferiores son históricos.

- Ticket: DOC-133.
- Cambio OpenSpec: doc-133-correcion-rutas-temporales.
- Clasificación: cross_cutting (Transversal).
- Estado: contratos compilan y tienen pruebas locales; integración real pendiente.

## Contratos e integraciones

La mutación reutiliza RecuperarDocumentoV2 del ASMX existente. Request canónico: loteId, intentoId, revisionLoteEsperada, revisionArchivoEsperada. Sesión, CSRF, propietario/empresa/nivel, permiso, revisiones y evidencia del servidor se revalidan. El request no admite rutas, épocas, IDs documentales, pruebas o token de reclamación.

ConsultarRecuperacionDocumentoV2 es una consulta de producto en ese mismo servicio. Usa el request cerrado anterior y devuelve sólo loteId, raizId, archivoId, intentoId, revisionLote, revisionArchivo, faseObservada, creacionConfirmada, cierreDisponible y motivo cerrado. Es indicativa: ni abre claim ni concede capacidad para omitir guardas. La primera ejecución con revisión antigua falla; el replay de un cierre ya válido sigue sus reglas históricas. Las respuestas focales v1/v2 y los snapshots existentes no se alteran.

Los puertos nuevos de trabajo y guardia PREPARADO son internos, tipados y no convertibles en autoridad aportada por HTTP. La composición productiva provee las capacidades; no hay flags por usuarios/grupos. Proveedores sin capacidad acreditada deniegan el camino nuevo.

El evento RECUPERAR_PREPARADO_V1 utiliza ra_integracion_evento existente. Su codec versionado y el lector de historia se definen en D-05. Tras el primer evento, el paquete de retorno debe conservar ese lector: no se puede volver a un binario que no interprete el cierre ni borrar auditoría para hacerlo compatible.

CONSOLIDAR_CAUSAS_V1 también usa ra_integracion_evento, con intento_id nulo y codec propio cerrado. Su metadato de lectura es Friend y no se serializa en vistas/snapshots/DTO públicos. El presupuesto de procedencia es 128 causas globales por carga, 131072 caracteres por documento y 256 eventos posteriores con una fila testigo. Un exceso conserva el marcador. El retorno posterior a cualquiera de los dos eventos exige ambos lectores.

D-09 extiende el transporte/selector DOC111 con modo EXISTING_PREPARED y manifiesto cerrado propio. No se declara descartable el lote 76 ni se reutilizan ventanas históricas. Los ensayos de fallos emplean sólo recursos de laboratorio autorizados. Los controles SELECT verifican documento/inventario exactos y preservan hermanos, sin exigir cero/un documento en todo el expediente.

La CLI existente acepta --prepared-recovery-window con action INSPECT o CLOSE. --check valida el perfil/manifiesto sin leer PDF, solicitar credenciales o conectar. CLOSE admite un solo RecuperarDocumentoV2 y ninguna creación, recepción, reanudación o almacenamiento; INSPECT también puede leer un cierre ya persistido. Ambas consumen un lease local propio antes del primer SELECT. La continuidad E2E real requiere su desarrollo/ventana separados y no está habilitada por este manifiesto.

Los controles seleccionados usan cursores de PK con 100 filas por página, una fila testigo y maximumPages explícito (1–50) para el conjunto del historial/negocio protegido. Superar el presupuesto falla; no se aumenta LIMIT ni se guarda un dump. El presupuesto exterior conserva 180 SELECT/600 HTTP/una sesión/15 minutos. Se comparan huellas de archivos/intentos/documentos/inventarios/índices ajenos, invariantes del original, pausa y diario focal. verifySelectedDocument conserva las verificaciones por IDs; verifyKnownDocument mantiene su condición histórica de un documento por expediente.

La entrada nativa RunDoc133PreparedRepositoryIntegration está compilada y tiene guardas antes de conexión, pero no se ejecutó contra MySQL. Exige ventana propia, ambiente por hash servidor/puerto/base, cuenta 141/empresa 2/nivel 7 y una fixture nueva DOC120 del provisionador compartido, perfil 24/publicación 38, con dos PDF de 677 bytes, expediente poblado y un intento PREPARADO pausado. Ensaya cinco rollback y dos competidores, conserva hermano/original/pausa y verifica historia durable. No crea fixture ni llama al escritor. El conductor debe consumir la ventana antes de invocarla y no repetirla tras fallo; no se conecta a recursos conservados por esta entrada.
