# DOC-133: continuidad independiente y editor

Fecha: 2026-12-09. Implementación y verificación locales de las tareas11.1–11.4,12.2 y14.2. **58/71 tareas verificadas;13 pendientes.** No constituye recuperación del lote76 ni aceptación integral de D-15/D-17.

## Comportamiento implementado

La interfaz consulta pendientes seguros y excluidos por recurso. La lectura exige control independiente, creación/procedencia nativas y diario V2 canónico completo de los intentos inciertos. Página de hasta25 candidatos y hasta32 inciertos; una selección puntual queda ligada al archivo y a la página1. No convierte confirmados o inciertos en candidatos. Un writer/claim vivo, un gate sin retorno, identidad cruzada o prueba incompleta deniega.

`ContinuarPendientesSeguros` es distinto de `ReanudarLote`. Una observación protegida de cinco minutos liga contexto, vista, revisiones, página y selección. Antes del commit, el servidor relee el diario bajo el mutex SQL y mantiene abiertos los handles exclusivos de los originales acreditados. Cambia únicamente pausa/revisión del lote y su evento `CONTINUAR_SEGURO_V1`; conserva el estado pendiente/parcial y los marcadores desconocidos. El DTO no recibe SQL, ruta, claim, época, documento ni esperados. La entrada ASMX conserva sesión/CSRF/autorización y desactiva la captura persistente adicional de diagnóstico: el control tiene auditoría propia en su transacción.

La clave opaca de32hex identifica el resultado durable. Repetir una clave devuelve el resultado anterior, sin levantar una pausa posterior; reutilizarla con otra solicitud se rechaza. Tras un acuse perdido, la interfaz consulta `ConsultarResultadoContinuidad`. Conserva sólo lote/clave en la referencia de sesión, nunca la observación ni valores documentales. Levantar la pausa no inicia almacenamiento. Un pendiente reabierto en un lote con incertidumbre requiere su propia consulta vigente antes de ofrecer el guardado seleccionado.

Las reservas posteriores al nuevo control vuelven a verificar el conjunto incierto y sostienen sus exclusiones hasta el commit de la reserva. El pipeline V2 conserva `PARCIAL`/`PENDIENTE_VERIFICACION` durante inicio, autorización, retorno y resultado; la consolidación común decide el agregado. Si se interrumpe el nuevo pendiente, los cierres canónicos de reserva o PREPARADO pueden tratar su control conservando esa incertidumbre. AUTORIZADO sin retorno permanece bloqueado.

El editor de nombres/índices usa capacidad independiente del recurso y mantiene la retención del original y las exclusiones de los inciertos al escribir su overlay. El archivo incierto continúa bloqueado. Permanecen intactos origen, manifiesto, huellas, valores históricos, PDF e identidades documentales.

## Verificación local

| Comprobación | Resultado y alcance |
|---|---|
| Arnés DOC110 completo | PASS; .NET Framework, disco/NTFS locales y dobles de SQL/efectos. No MySQL real. |
| Continuidad nativa |16 casos PASS: lectura, CAS, dos pestañas, rollback de cada escritura, revocación/obsolescencia, writer vivo, replay, acuse perdido, ASMX/CSRF, capacidad/editor, conservación de estado y ambos cierres. |
| Comparador documental |27 casos puros y matrices nativas previas PASS, incluidos los metadatos saneados de66a1. |
| Navegador simulado |6 casos nuevos PASS: cancelar, tres archivos, guardado seleccionado, doble clic, acuse perdido/nueva pausa, reconstrucción del componente y consulta de capacidad al reabrir. La reconstrucción con almacenamiento simulado no acredita una recarga IIS real. |
| Regresiones cliente |API DOC133, recuperación previa, revisión documental, control independiente y manifiesto de fuentes PASS. Última ejecución de cuatro suites43/43; ejecución previa de seis suites47/47, antes de agregar el sexto caso nuevo. |
| Compilación aislada |0 errores/309 advertencias;1010 fuentes/recursos derivados del proyecto. DLL/PDB/Web.config locales conservados. |
| Congelamiento |Excepción histórica exacta D-12 aceptada; FAIL original visible, baseline y escritor sin cambios adicionales. No concede despliegue. |
| Trazabilidad |Refinement y OpenSpec estricto PASS; tablas D-13–D-17/RQ-13–RQ-17 completadas a partir de las decisiones existentes. |

Evidencia excluida: `.tmp/doc133-continuity-{native16,full-native-final,browser-regression-final,readers-final}.log`; build `.tmp/doc133-continuity-final-2f59a1b1648d4b22ac9b3ba42f7b2627`; retorno `.tmp/doc133-continuity-return-final-2f59a1b1648d4b22ac9b3ba42f7b2627`; sondas de lectores en `.tmp/doc133-continuity-readers-*`. No contienen credenciales.

## Retorno y límites

Candidato DLL SHA256 `a1223fa0e221a0e4f740e403a3679d546640898f6a66e06a849e54cb48b38481`; variante de retorno `642d5e3cb004bcb0dae86c1a28f2fef36f5769be66a8b797a1062e4210adee75`. Sondas sobre ambas DLL PASS para cierre PREPARADO, codec causal y nuevo control; versión desconocida se rechaza. Una prueba v1 no acredita lectura de `CONTINUAR_SEGURO_V1`; el retorno requiere prueba v2 ligada a los hashes. El inventario de fuentes ya no fija1000 y sus herramientas quedan ligadas al manifiesto de ejecución. No se instalaron estas DLL.

La sonda compilada se ejecuta con `DOC133_CONTINUITY_CANDIDATE` y `DOC133_CONTINUITY_RETURN` apuntando a los respectivos directorios de build, seguido de `node --test tests/doc133-continuidad-return.test.cjs`. Sin ambas referencias se informa omitida; este corte la ejecutó con ambas DLL y terminó1/1 PASS, cero omitidas. El resultado no autoriza activar un paquete.

No hay implementación de reparación textual, actualización SQL manual ni script `.sql` nuevo. Permanecen pendientes13.1–13.6,14.3–14.4,15.1–15.4 y8.6 histórica. La evidencia parcial de compilación/lectores de este corte no cierra las tareas15.1/15.2 de toda la ampliación, que deberán incluir la reparación.

No se ejecutaron SQL real, HTTP autenticado, E2E IIS, despliegue, reconciliación, reanudación o guardado del lote76. La ventana66a1 y las anteriores permanecen consumidas. El estado actual de9678/11455/10213 no se deduce de estos ensayos. La siguiente implementación es D-15: original documental estable, allowlist textual, reparación/verificación/reconciliación en una sola transacción y operación explícita en UI; su integración real y la resolución de los casos requieren alcance operativo propio.
