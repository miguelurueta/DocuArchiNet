# DOC130: recuperación, corrección y guardado comprobados localmente

Actualización2026-12-01: el usuario respondió «aceptado» a cerrar esta comprobación con la evidencia acumulada y sin repetir el recorrido real.5.6 completada por aceptación expresa de los límites siguientes, no por una nueva E2E. [Acta de cierre](doc130-aceptacion-cierre-20261201.md). El dictamen siguiente conserva la revisión anterior a esa decisión.

La comprobación pendiente avanzó con el harness existente. El encadenamiento **cerrar reserva sin inicio → corregir nombre → guardar una vez** pasa sobre los componentes productivos compilados, staging real y persistencia/escritor dobles. No hubo otra E2E IIS, conexiones SQL, modificaciones de lotes o documentos, despliegue o cambios de producto. El cierre de aceptación del caso real permanece pendiente de decidir si se admite la evidencia acumulada descrita aquí.

## Prueba nueva

`close_unstarted_correct_then_store_once`, en `tests/ImportacionCarpetasCorreccionNombreBehaviorTests.cs`, compone:

1. El coordinador documental existente reserva y recibe una denegación controlada antes de iniciar: queda RESERVADO con cero inicios y cero escritores. La corrección todavía rechaza OPERACION_EN_CURSO.
2. `CerrarReservaSinInicio` ejecuta `PersistirCierreReservaSinInicio` real sobre el doble de persistencia: tres UPDATE del control y un evento. El intento50 queda RECHAZADO con `RESERVA_CERRADA_SIN_INICIO`, sin IDs documentales; archivo NO_INICIADO y reclamación liberada.
3. Sin prueba histórica, la corrección sigue rechazando CORRECCION_NO_PERMITIDA. El doble aporta después solo la prueba del cierre producido en el paso anterior; la corrección guarda versión1 sin iniciar almacenamiento.
4. Una petición separada hidrata el descriptor corregido y crea un intento nuevo51 con hash y vínculo de versión1. El adaptador productivo crea la copia corregida y confirma exactamente un escritor/inicio/checkpoint.
5. El intento cerrado no se reutiliza. Se conservan bytes y nombre original, expediente/relación60/70 y estado del cierre previo. El archivo termina COMPLETADO y la copia lleva `corregido.pdf`.

El lector SQL de historial está representado por el doble: esta prueba no ejecuta `HistorialNombreSinInicio` contra MySQL. No se presenta como una recuperación y corrección real en IIS.

La primera ejecución local detectó que el fixture conservaba el almacén construido antes de corregir. Se ajustó exclusivamente el fixture para reconstruir el adaptador con el descriptor actual, como hace la fábrica productiva en la petición siguiente. El log fallido se conserva (`recovery-chain-local.log`); la prueba pasó después sin relajar guards ni expectativas (`recovery-chain-final.log`).

## Antecedentes reales reutilizables

- [DOC111, sesión12](doc111-intento6-nombre-20261101.md): cierre real de reserva5 del lote2, evento15, intento RECHAZADO con `RESERVA_CERRADA_SIN_INICIO`; posteriormente hubo un nuevo intento6. La sesión global se detuvo por verificación de NOMBRE y conserva su resultado original, sin convertirla en PASS.
- [DOC120, reservas MySQL](doc120-reservas-archivo-resultado-20261120.md): corrida655467f4, dos conexiones, un ganador, rollbacks y dos cierres propios anteriores a invocación. Su resultado negativo no sustituye automáticamente el contrato específico de cierre manual que exige DOC130.
- [DOC130, lote64](doc130-resultado-real-lote64-20261130.md): corrección y almacenamiento reales del documento19272 con versión3, original conservado y21 SELECT/IDs físicos PASS. No hubo una reserva cerrada previamente en ese mismo archivo.

## La recuperación no es idéntica al código de la prueba anterior

Se compararon tres métodos completos con el commit6fc5d343 del laboratorio DOC120. A diferencia de los tres guards de privacidad ya reutilizados, **estos tres métodos cambiaron**:

| Método | Diferencia revisada |
|---|---|
| `CerrarReservaSinInicio` | Usa el clonador de reconciliación actual para planes segmentados y metadatos privados. |
| `PersistirCierreReservaSinInicio` | Compara el documento de reconciliación actual y preserva detención mediante parámetro; permite el cierre compatible con esa señal. |
| `CerrarReservaAlmacenamientoSinInicio` | Consolida la detención en la misma transacción tras el primer cierre. |

El cargador de reconciliación también hidrata ahora el nombre ligado al intento. Las diferencias justifican probar la unión actual y evitan afirmar equivalencia completa solo por tener nombres de funciones iguales. Registro reproducible excluido: `.tmp/doc130-implementacion/recovery-evidence.json`.

## Verificación y decisión pendiente

Recorrido dirigido: **15 casos DOC130 PASS**, más ambos esquemas con nueve incompatibilidades cada uno. Harness Framework completo **2/2 PASS** sobre el fixture actualizado; sus resultados se conservan en `.tmp/doc130-implementacion/recovery-chain-full-native.log`. No se repitieron las202 pruebas JS previas: no hubo cambios en esos componentes. OpenSpec estricto y diff PASS.

| Elemento de prueba | Ruta / ubicación | Entrada / resultado |
|---|---|---|
| `close_unstarted_correct_then_store_once` | `tests/ImportacionCarpetasCorreccionNombreBehaviorTests.cs:145` | Fixture documental existente; rechazos previos, cierre, corrección, nuevo intento y un guardado; sin HTTP/BD real. |
| `ReloadAdapter()` | `tests/ImportacionCarpetasBehaviorTests.cs:2274` | Sin parámetros; recrea el adaptador del doble con el archivo actual y los mismos callbacks, devuelve void. No es un método del producto. |

La evidencia disponible permite proponer **aceptación acumulada**: cierre real previo con protocolo compatible, corrección/guardado reales DOC130 y encadenamiento actual probado localmente. Esto no acredita una nueva corrida real que incluya los tres pasos juntos. No se cambia por inferencia el requisito pendiente ni se marca5.6 como completada.

Para ejecutar una E2E nueva haría falta un fixture acotado con reserva no iniciada: los lotes63/64 están completados y sus presupuestos se consumieron. El mecanismo existente de laboratorio nativo usa una cuenta escritora de pruebas separada de los controles SELECT; no se reutilizan autorizaciones de sus corridas anteriores ni se provoca el fallo sobre lotes completados.

Estado:31/33,5.6 pendiente de aceptación del alcance de esta evidencia o de una nueva ventana real específicamente autorizada;5.10 conserva el cierre técnico. N01/N03 siguen reutilizados y N05 real excluida por decisión del usuario. El cambio local ajeno del prompt de Nombre se conserva intacto.
