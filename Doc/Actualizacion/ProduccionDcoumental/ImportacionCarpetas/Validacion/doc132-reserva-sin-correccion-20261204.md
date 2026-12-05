# DOC-132: reserva sin corrección de índices

Se encontró y reprodujo una causa determinista en la ruta de reserva que bloquea archivos sin corrección de índices. `ReservarIntentoDocumental` comparaba ambas correcciones llamando incondicionalmente a `PerfilImportacionJson.Escribir`. Cuando no existe corrección, ambos valores son Nothing y JToken.FromObject lanza ArgumentNullException (parámetro o). Operar captura ArgumentException y la transforma en CAPACIDAD_NO_DISPONIBLE/OPERACION_CONTROL_FALLIDA antes de reservar.

Es la ruta histórica que faltaba en la cobertura de reserva: lote71/archivo5157 no tiene correcciones solicitadas, no llegó a crear un intento de almacenamiento y devolvió ese rechazo. El defecto está probado localmente con el mismo código de validación extraído sin cambiar su comportamiento. La resolución completa del caso real aún exige la aceptación17.4 en una ventana propia; no se reenvió ALMACENAR para investigar ni se reescribe el STOPPED histórico.

## Cambio mínimo

`MySqlImportacionCarpetasRepository.Control.vb` llama a `ValidarIndicesReserva`, y `CorreccionIndices.vb` centraliza la comparación:

- Ambas correcciones ausentes: equivalentes, sin serializar null y conservando la huella histórica.
- Sólo una presente: conflicto de revisión antes de escribir SQL.
- Ambas presentes: misma comparación JSON canónica exacta y misma validación de huella que antes.

El vínculo al intento utiliza el mismo comparador para rechazar una solicitud unilateral sin caer en otra serialización null. No cambia el serializador global, DTO, JSON/huellas, permisos, transacciones, esquema ni escritor compartido. La extracción de la validación conserva su orden antes del INSERT del intento.

## Regresión y candidato

Primero se ejecutó el caso sin corrección sobre la validación original extraída: reprodujo ArgumentNullException y no alcanzó SQL/escritor. Después pasaron ambos casos nuevos de reserva: ausencia/hash histórico/estado intacto y corrección unilateral/distinta/revisión cambiada rechazada antes de SQL. También pasan los contratos existentes de corrección, CAS, proyección, V1/V2 y recuperación.

19 casos nativos de índices PASS, incluidos tres adicionales a la base16; base nativa completa2/2 PASS y180/180 pruebas locales de protocolo/control PASS. Son pruebas nativas y con dobles de persistencia/escritor, sin una nueva transacción MySQL real. Evidencia excluida `.tmp/doc132-null-indices-20261204/before.stdout`, `before.stderr`, `after.log`, `native-full.tap` y `protocol.tap`.

Build completo aislado: cero errores, mismas308 advertencias por código/conteo. DLL activa durante build intacta. SHA256:

| Archivo | Hash |
| --- | --- |
| DLL candidata |`9c265b51a2dc2b5dd9d1ec929904b147eafffe07c59932568f434fddcb872bb9` |
| PDB candidato |`912a1a3df371f777191f59f7dc1c94426762a2b91a80af0534ccb7bc2049b5cf` |
| DLL activa durante build |`1ecb1c7ea8eeeb80386474c9868befd846979cefc9fa78452d317694897b7969` |
| Escritor protegido |`54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb` |

Activación local completada el2026-12-04T16:57:49.030Z sobre commit ccff000b2e6c458bebd8b44e09938ca705776f26: DLL9c265b51/PDB912a1a3d, cuatro respaldos comprobados y ACL conservadas. Preflight de ubicación IIS, ausencia de solicitudes activas, fuente limpia, hashes y pruebas PASS. Diario excluido `.tmp/doc132-null-indices-20261204/activation-null-indices/deployment.json`, stage ACTIVE. No hubo HTTP autenticado, consultas SQL ni operaciones de negocio durante la activación; no acredita todavía17.4.

## Caracterización del fallo controlado de17.4

La prueba nativa adicional ejecuta el protocolo V2 real con SQL/escritor dobles y distingue dos estados. Perder el acuse interno OBSERVAR devuelve INCIERTO al cliente pero deja lote/archivo/intento EN_CURSO; no genera la persistencia PENDIENTE_VERIFICACION que exige RQ-10. En cambio, el verificador existente devolviendo false después del retorno duradero permite registrar normalmente resultado INCIERTO: lote PENDIENTE_VERIFICACION, archivo/intento INCIERTO y un solo escritor, con OBSERVAR_RETORNO_DOCUMENTAL conservado.

Por ello no se relanzará el escenario anterior para declarar aceptación de otro estado. La preparación siguiente debe retener la confirmación del verificador en el overlay de laboratorio, dejando ejecutar la persistencia V2 normal; SQL comprobará el retorno durable y el resultado incierto antes de recibir B. Falta enlazar ese puerto temporal y preparar la concesión de continuación propia sobre71/5157/5158, sin nuevos planes/lotes/expedientes/recepción A, correcciones o recuperación. No cambiar el predicado de escritor vivo ni fabricar estado mediante DML de control para adaptar el sistema al escenario anterior.

La corrección de null y su build no completan17.4 ni18.20. Se preservan plan126/lote71/raíz94, A5157 recibido/sin inicio y B5158 pendiente, conforme al último control SELECT; no se afirma una lectura nueva de esos estados.
