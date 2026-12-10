# DOC-133: documentos guardados y cierre pendiente

Fecha: 2026-12-10. Estado: diagnóstico real confirmado; corrección de presentación instalada y verificada en LOCAL. La resolución del marcador histórico requiere ampliar expresamente D06/decisión A. No se ha implementado ni ejecutado ese cierre.

## Evidencia actual

La grabación `Grabación 2026-12-10 165933-termino-pero-no-cierra.mp4` muestra 994/994 documentos guardados, cero pendientes y dos clics en Continuar que vuelven a pausa. El recorrido global del corte42 sí terminó los documentos restantes. Esto no demuestra por sí solo la integridad documental ni el cierre del lote.

Ventana propia `ed8281e1b54d564153c63d8de1768307`, aprobada mediante el comando concreto de plataforma y consumida a las 22:14:41UTC: dos SELECT idénticos, resultado estable; cero HTTP, sesiones de aplicación y mutaciones. Credenciales solicitadas en consola privada visible y liberadas. Alcance LOCAL, usuario141/empresa2/nivel223, lote76/raíz99. Evidencia privada excluida de Git en `.tmp/doc133-closure-read-ed8281e1b54d564153c63d8de1768307/`.

| Control | Resultado actual |
|---|---|
| Lote | 76 / PENDIENTE_VERIFICACION / revisión8501 / pausa0 |
| Raíz | 99 / INCIERTO / revisión4 / sin claim activo |
| Archivos del lote y completados | 994 / 994 |
| Archivos con claim / inciertos | 0 / 0 |
| Intentos RESERVADO, EN_CURSO o INCIERTO | 0 |
| Antecedentes CONSOLIDAR_CAUSAS_V1 | 0 |
| Último marcador de raíz | evento123447 / CONSOLIDAR_ESTADO / RAIZ_INCIERTO |
| Último marcador de lote | evento130442 |

Estas consultas comprueban estados/agregados y referencias de eventos. No leen los 994 PDF ni acreditan individualmente sus inventarios, hashes, creación, resultados o ausencia de duplicados; no autorizan una actualización. El bloqueo histórico queda confirmado, no atribuida su causa original.

## Causa y corrección de presentación

`ConsolidarFocal` conserva el marcador histórico cuando no existe antecedente tipado. `EvaluarCausasConsolidacion` hace lo mismo en la ruta integral: una raíz marcada sin antecedente acreditable conserva incertidumbre, incluso sin intentos pendientes. Esto cumple D06 y la decisión A aprobada; ejecutar Continuar otra vez no crea la prueba que falta.

El defecto de interfaz era presentar «Puedes continuar» al terminar la enumeración sin candidatos y volver a llamar a esa situación «Importación en pausa». Ahora muestra «Documentos guardados; cierre pendiente» y una acción de consulta. El resumen local incluye lote/revisión; la presentación exige enumeración completa del mismo lote/revisión, total exacto, todos los documentos contados y cero pendientes. No se deduce del tamaño de la página visible, no declara COMPLETADO y no agrega efectos ni endpoints. Se conservan las prioridades de operación activa, respuesta incierta, pausa solicitada y bloqueo. Se actualizan las versiones de ambos scripts.

Validación: 110 pruebas PASS, cero fallos/omisiones. La regresión de navegador reproduce 994/994 con raíz INCIERTO/lote PENDIENTE_VERIFICACION; comprueba que desaparece Continuar, no se declara completado, consultar no ejecuta efectos y la raíz/revisión permanecen iguales. Incluye las regresiones previas de coordinación, independencia, continuidad, revisión/restauración, API, flujo final y alcance. Son servicios simulados; los dos SELECT reales se distinguen de esa prueba.

## Instalación de la presentación

Ventana propia `b799bc225a9e2557a58427477c19d652`, paquete `9ff5c68db9db732963418d161c38f7c1`: preflight de lectura PASS; activación expresamente aprobada por plataforma, consumida y finalizada a las22:23:23UTC, PASS/committed. Tres observaciones AppDomain cero bajo mantenimiento propio; mantenimiento retirado; tres GET públicos HTTP200 con controles de acceso. Cero SQL, autenticación de aplicación, cambios documentales y reinicios del pool. Identidad/ACL de ICWork conservadas.

Se conserva la DLL activa `737132884f6ca85ad414c73aa1620bc2f9db28701cbb29778e83d72bc2d83b75` y su retorno compatible `dc0520be8e76f919d96e3302fe3e164ea1314673e7e2a270816ecf5660493b3c`. Las1015 fuentes compiladas siguen idénticas; se reutilizan sus builds y prueba v3 de lectores de los cuatro protocolos, con sonda STRICT_A de ambos binarios en esta preparación. No se repite un build nativo completo para cambiar dos scripts y sus versiones. Verificación independiente de los seis assets,12 respaldos originales y12 copias compatibles PASS. No se reutilizan concesiones de otras ventanas.

La corrección queda disponible con una recarga completa. El mensaje específico aparece tras la enumeración integral del coordinador; una consulta paginada sola no acredita994/994. Esta instalación no agrega una acción de cierre ni declara completado el lote.

## Ampliación propuesta, pendiente de decisión

La petición enviada al usuario es autorizar una acción explícita «Verificar y cerrar lote». No sería una excepción codificada para76/99 ni un UPDATE manual. Debe conservar el evento123447 y registrar una resolución nueva sustentada en una comprobación integral actual, sin afirmar que se reconstruyó una causalidad histórica inexistente. Es una ampliación de D06, no la supuesta ejecución de una función ya disponible.

Antes de implementar se requiere definir y aprobar el contrato de esa resolución: autoridad/ámbito; creación y relación nativas; una correspondencia única archivo-documento-inventario; valores y nombres efectivos; resultados/intentos canónicos; comprobación física con dirección nativa; ausencia de claims, incertidumbres actuales y duplicados; consistencia de todo el lote; motivo explícito y auditoría. Una falta debe señalar el archivo/control afectado y mantener el marcador. No se permite sustituir estas pruebas por el contador994.

El diseño debe resolver la duración y concurrencia para994 documentos antes de elegir transporte o número de solicitudes. Si se divide la revisión, cada prueba se liga a identidad/revisión y pierde vigencia ante cambios; el commit necesita revalidación suficiente y exclusión que impida certificar una mezcla de momentos. La confirmación final debe ser explícita, CAS sobre revisiones vigentes, transaccional para estados/evento y repetible por clave sin doble cierre. El cierre nunca invoca almacenamiento ni modifica PDF, nombres o índices.

Pruebas necesarias de la ampliación: prueba positiva de integración y E2E autenticada expresamente autorizadas; documento/inventario ausente o duplicado; PDF o metadatos divergentes; cambios concurrentes y caducidad; otra incertidumbre; pérdida de respuesta/repetición; fallo intermedio con rollback de estados y evento. La decisión A y sus denegaciones siguen vigentes hasta que esa ampliación sea aprobada e implementada.

No se cierran las cinco tareas de aceptación real (66/71). El dato994 COMPLETADO confirma progreso operativo; no sustituye los controles pendientes de esas tareas ni la aceptación del nuevo contrato de cierre.
