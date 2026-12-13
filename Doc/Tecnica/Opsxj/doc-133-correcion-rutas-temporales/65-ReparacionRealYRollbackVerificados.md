# DOC-133: reparación real y rollback verificados

Fecha: 2026-12-12, America/Bogota. Tras «continua», se completa la reparación autorizada sobre la fixture83 ya existente, sin otra provisión. **PASS_REAL_RESTORATION_FIXTURE** y verificación independiente de archivos **PASS_REAL_EXISTING_RESTORATION_EVIDENCE_VERIFIED**. Se completa14.3: **78/80 tareas**. Permanecen14.4 y15.3.

## Resultado real

| Comprobación | Evidencia |
|---|---|
| Ventana nueva consumida | `8c91361398193830b09881ca5cc375ce` |
| Dueño físico conservado | Sitio8137, ventana propietaria1e5f216fbaeeffda63c3e6381b2a3832 |
| Contexto y recurso | LOCAL/141/2/7, perfil24/versión38; plan143/lote83/raíz106/archivo14967/intento27366 |
| Identidad documental | Documento19281/inventario36990 conservados, expediente723 |
| Campos reparados | `segundo_nombre` y `nombre_indice`, a los esperados acreditados del producto |
| Pausa | Una solicitud mediante el coordinador productivo; pausa conservada al terminar |
| Atomicidad | **9 puntos de rollback**, comparando antes/después lote, raíz, archivos, intentos, eventos, inventario, gabinete e índice |
| Carrera | Dos competidores; **un ganador** y un rechazado por exclusión/conflicto permitido |
| Resultado final | Archivo COMPLETADO y sin intento activo; resultado verificado conserva documento/inventario de la misma ejecución |
| Acuse perdido / consulta durable | **Dos consultas** devuelven repeticion/verificado e identidad concordantes; la segunda no cambia el snapshot |
| Original y hermano | Original físico verificado con la guarda NTFS productiva, misma prueba antes/después; hermano conservado íntegro |
| Contadores instrumentados | **28 transacciones /362SELECT de control**; máximo autorizado48/2048/900s |
| Nuevos efectos ajenos a la reparación | **0 writer, documentos, recepciones, HTTP, sesiones de aplicación o despliegues**; sin nuevo plan/lote/expediente |
| Inicio / fin | `2026-12-12T14:49:00.023Z` / `2026-12-12T14:49:26.145Z` |

La reparación usa MySQL y NTFS reales, sin dobles SQL. El snapshot compara filas de negocio/control/auditoría sólo en memoria y guarda huellas; no se publican textos privados, SQL, credenciales o conexiones. Los contadores son instrumentados, no un recuento de todas las consultas internas del producto.

El resultado de esta fase indica authenticatedIis=false y fullCharsetMatrixVerified=false. La provisión previa sí usó IIS autenticado; la reparación actual es una entrada nativa, sin otra sesión HTTP. El corte59 acredita separadamente primitivas textuales en MySQL real ASCII/latin1/UTF-8:27roundtrips/36CAS obsoletos/9rollback textuales/12rechazos de preflight. Ambas evidencias completan14.3; no afirmar que el flujo documental completo se ejecutó tres veces en esos charset ni atribuirle la E2E de tres archivos de14.4.

## Continuación y controles

El scope v2 del arnés separa WindowId de RuntimeWindowId y admite únicamente las identidades conocidas143/83/106/14967/27366/19281/36990 y su dueño físico1e5f. Antes de la pausa obtiene revisiones actuales, valida pertenencia, original, diferencia reparable y autorización; usa SolicitarDetencion del coordinador con revisión, sin fabricar estados mediante SQL de preparación. Después reutiliza la matriz de reparación/rollback/carrera/consulta durable existente. V1 conserva sus condiciones previas.

`run-doc133-existing-restoration.cjs` liga manifiesto, fuentes/proyecto, nativos, configuración/DLL actuales y evidencias padre1e5f/lectura231b. Revalida concesión, presupuesto de cero productores y claim antes de resolver credenciales. El puente existente carga las conexiones configuradas sólo en memoria, sin imprimirlas, y las libera al salir. La autorización de reparación sobre la misma fixture y la instrucción «continua» quedan registradas en una concesión y evidencia propias de esta ventana. No se reutilizan artefactos, claims o presupuestos consumidos.

El transporte de RESTORE para este propósito específico se limita a900s, coincidiendo con la ventana nativa; las entradas anteriores mantienen120s. No hay activación de DLL, mantenimiento, cambios IIS/ACL o instalación. Se usa el retorno compatible ya presente en8137.

Verificación local de la continuación: **38pruebas PASS** en la corrida combinada final de ocho suites, sin omisiones; guardas de scope v2/recursos/revisiones antes de SQL, pruebas del manifiesto/concesión/bytes/enlaces/claim, puente tipado y20casos de restauración existentes con dobles SQL/NTFS local. Estos20casos se ejecutan dentro de esa corrida y no se suman al total38. Las corridas focales anteriores se solapan. Estas pruebas se distinguen del resultado real de la tabla. OpenSpec estricto y diff --check se verifican antes del registro Git.

## Custodia y cierre de14.3

Verificación independiente `2026-12-12T14:50:27.938Z`, sin nuevas conexiones: resultados nativo/conductor concordantes, concesión/scope/claim ligados, fuentes/nativos/configuración/DLL conformes y evidencia padre/lectura intacta. Se conservaron los seis assets del sitio8137 y la DLL principal `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179`. El cambio preexistente del vbproj permanece fuera del commit.

| Artefacto excluido de Git | SHA256 |
|---|---|
| laboratory.json | `ce50320adebdbc994c0151c71b14e81ad414dd7af6901b671d58bd0544cf6d0b` |
| native-restoration-scope.json | `366f8d19a815cd171775857612e26fc43f70ab7630265474acc3f9d9024e7610` |
| restoration-authorization.json | `348231360ea8dbb4540ca410cf081718ec19a6edcdde1fecfed0d922ede48b97` |
| native-restore-result.json | `e2503cdd55f8daf9158c9cbe267b01ec1c0130d66f2ed14e51310ad8d221b5fc` |
| execution-result.json | `8536c54ccaa61fc3fe75477bfc5fa53ebb70de09b7ee3451b09c139cd1493a87` |

La evidencia permanece en `.tmp/doc133-lab-8c91361398193830b09881ca5cc375ce/`. **Ventana consumida: no repetir ni modificar manifiesto/concesión/resultado o usar presupuesto remanente.** La fixture83 queda reparada y pausada; no volver a almacenar14967, reanudar o limpiar recursos por este acta. Las ventanas anteriores y los casos aceptados se conservan.

14.3 queda acreditada y cerrada.14.4 conserva el recorrido automatizado específico de tres archivos de la ampliación;15.3 conserva el vínculo del acta integral con esa evidencia pendiente. La instalación52 y el caso funcional aceptado no se repiten. No se cierra o archiva DOC-133 por este resultado parcial del plan completo.
