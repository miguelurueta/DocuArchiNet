# Integración IIS autorizada y resultado por escenario

Ticket:DOC-134. Cambio:doc-134-importar-sellos-actualiza-errorres. Clasificación:cross_cutting.

Este corte conserva el pendiente ENLASE existente entonces. El usuario aportó después220609/villavicencio; el recorrido positivo pasó y la verificación final está en09-AceptacionENLASEYCierre.md.

El usuario respondió «autorizado» a la propuesta del laboratorio. Autorización registrada2026-12-15T14:59:15.8755108Z. Se instaló `https://localhost/GestorIA/doc134-bf390d1a/`, con pool propio, sobre el candidato preparado de07. Cuenta de ingreso manual `yadira.duque-abo`; tareas220607/220610. El host conserva autenticación, contexto confiable y autorización del ASMX; inyecta únicamente el cliente productivo hacia HTTP loopback y un recorder/sink observables. Ningún DTO final fue simulado en navegador.

Fuentes de producto compiladas desde7787ef65, incluido el método protegido cuya implementación por defecto delega al resolver original. DLL del laboratorio SHA256:108122986e31a3975fc1dc526dbdd6aa438d37fcac5874f9f276871b963a8404. Fixture SHA256:b9954c93101316083ae47b0654e0b28457242230365b318114d8b9eb9aec6bc3. El arnés añadió apertura de Edge privado propio para no depender de la ventana anterior próxima a expirar. No se leyeron contraseñas, copiaron cookies o secretos, ni guardaron storageState/trazas.

## Corridas conservadas

| Corrida UTC 2026-12-15 | Selección | Resultado | Repetición |
| --- | --- | --- | --- |
|15:01:43–15:07:59|19 pruebas controladas|18PASS/1FAIL/0skip; salida1|retries=0|
|15:09:16–15:09:53|Solo10b, rechazo ENLASE|1PASS/0FAIL/0skip; salida0|Repetición explícita tras corregir el test|

La primera prueba10b esperaba QueryItems. La aplicación rechaza el contexto ENLASE incompatible durante ResolveCapabilities, por lo que correctamente no llega a QueryItems. El test agotó su espera y su finally original ocultó esa causa con un error de página cerrada. Se conserva íntegro el fallo, incluidas captura y contexto. Se corrigió la espera al endpoint real y se exige la única operación ResolveCapabilities, estado de error, cero filas, cero llamadas al proveedor y18 controles iguales. El finally ahora solo retira el observador; no sustituye la excepción original. No se modificó producto para aprobar la prueba.

Comandos ejecutados:

```powershell
node tools/e2e/scripts/run-doc134-controlled-lab.cjs --own-browser --account yadira.duque-abo
node tools/e2e/scripts/run-doc134-controlled-lab.cjs --own-browser --enlase-only --account yadira.duque-abo
```

El registro de ambos comandos queda privado y excluido de Git. La cuenta indicada no es una contraseña. El segundo comando no repite los18 recorridos aprobados ni oculta el fallo inicial en un agregado verde.

## Matriz observada

| ID | Variante acreditada | Estado |
| --- | --- | --- |
|01|0000 con3 sellos505; sin soportes518/519|PASS|
|02|9999 conocido y vacío informativo|PASS|
|03|0000 vacío informativo|PASS|
|04|9998→renovación→listado;2tokens/2consultas; misma correlación en4 intentos|PASS|
|05|9998 repetido; renovación rechazada; sin tercer intento|PASS ambas|
|06|9999 desconocido,403,500,timeout,JSON inválido; mensaje/código propio|PASS cinco variantes|
|07|Sello505 ausente o ambiguo; sin fila arbitraria|PASS ambas|
|08|A→B fallida/vacía, handlers retenidos, misma tarea fallida, respuesta HTTP tardía tras cerrar/reabrir|PASS cuatro variantes|
|09|Recorder fallido conserva3 filas, sin retry adicional;2fallbacks por correlación|PASS|
|10b|Contexto de sellos solicita ENLASE; rechazo antes de QueryItems y proveedor|PASS tras corrección del test|
|10 positivo|Abrir/cerrar con una tarea ENLASE válida de una cuenta autorizada|BLOQUEADO: recurso pendiente|

## Controles y efectos

Primera corrida:21 pares de snapshots,18 resultados por par;378 comparaciones iguales. Se conservaron756 resultados de control,25 solicitudes de token y24 consultas SII sintéticas,49 intentos de telemetría y2fallbacks. El intervalo de respuesta tardía abarca sus dos consultas; no se simula un snapshot independiente para cada una. Segunda corrida: otro par de18 resultados iguales y cero solicitudes al proveedor. Total acreditado:396 comparaciones iguales de controles, sin presentar esa cifra como el total de todos los SELECT auxiliares ejecutados.

Cada comparación comprende estado/asignación, intenciones, elementos, transiciones, expedientes, relaciones, caché, índices y auditoría de ambas tareas. Los handlers antiguos no solicitaron preview/preflight/creación de intención. Las rutas modernas distintas de QueryItems/ResolveCapabilities estaban bloqueadas tanto en navegador como en el módulo del host. No se importaron documentos. La navegación oficial retoma/cierra tareas y modifica estado/fecha; está separada del intervalo de consulta. Al finalizar ambas tareas quedaron en estado1, usuario219, comprobado mediante SELECT.

Evidencia privada: `.tmp/doc134-controlled-bf390d1a5b8244c3ae8380e88a5312b0/evidence/attempt-01/`, `attempt-01-audit.json` y `attempt-02-enlase-denied/`. Primera corrida:19 PNG,0trazas; segunda: captura y auditoría propias. Inventario y hashes conservados localmente. No se sobrescribió la primera corrida al repetir10b.

## Retiro e integridad

Se retiraron la aplicación temporal y su pool mediante el administrador de alcance estricto. Lectura independiente confirmó TemporaryApplicationPresent=False, TemporaryPoolPresent=False y MainApplicationPresent=True. El manifiesto quedó REMOVED_CONTROLLED_LAB_PRESERVED_FILES; archivos, controles y evidencias permanecen excluidos de Git.

Los cinco archivos de GestorIA conservan los hashes de la publicación autorizada f71; su DLL sigue b5648efc4aaf79449aee0ae255f7ebb546155a89f4c644fa52e1932bc5befeb1. No se reemplazó la configuración ni se reinició el pool principal.

## Único recurso pendiente

Una consulta SELECT de actividades ENLASE activas asignadas al usuario219 devolvió cero candidatos. El perfil histórico220587 no se reutilizó: actualmente figura estado0, usuario nulo, actividad104; no se acredita con ello que sea un recurso de aceptación disponible para esta cuenta. Se solicitó una tarea/cuenta ENLASE válida. No se asignaron tareas ni se fabricó un contexto para completar la matriz.

La integración autenticada6.4 queda completada. Estado30/34 tareas;7.3/7.4/7.5/8.5 continúan pendientes por el recorrido10 positivo y su cierre. Las19 variantes implementadas tienen evidencia final aprobada en dos corridas; la aceptación integral01..10, merge y archivo del cambio no se declaran completos.
