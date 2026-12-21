# DOC-135 — Cierre del alcance actual

Fecha 2026-12-21. Estado actualizado: cierre local del alcance probado aceptado por el usuario; las siete verificaciones integrales se conservan fuera de este cierre en el informe 37. No se atribuye una aprobacion integral al laboratorio. Base revisada: 473cbde6. El codigo de producto no cambia en este corte; se agregan unicamente fixtures de prueba y documentacion.

## Alcance vigente

Consulta Docuarchi con las correcciones ya implementadas. Rendimiento aceptado por el usuario: 6.3/8.1..8.4 retiradas, sin nuevas campanas de carga o indices. Recuperacion SII 11/12 aplazada en el informe 36. Se mantienen criterios de campos y errores/diagnostico SII ya instalados, sin completar la recuperacion futura ni cambiar almacenamiento, Web.config, bibliotecas o framework.

## Evidencia nueva: integracion funcional

Comando: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/e2e/labs/doc135-query/verify-functional.ps1 -BinaryDirectory .tmp/doc135-behavior-lrK9Uc`.

Resultado: **1599 comprobaciones / 23 casos PASS**, codigo de salida cero, SQL y HTTP reales en IIS Express propio y MySQL Docker local. Se usan Resolve/helpers/permisos/metadatos productivos con identidades sinteticas A/D; no es login de la aplicacion instalada ni una prueba de produccion.

- Tabla propia `doc135_acceptance_cabinet`, gabinete sintetico 13503: 5003 filas, 5001 elegibles y dos excluidas por DBT. Marcador de propiedad, contenedor local y metadatos se verifican antes de crear/reutilizar la fixture. El arnes no borra documentos ni datos de la aplicacion.
- Conjuntos 0/1/50/51/5000/5001 por ASHX, maximo de 100 por pagina. Las 5001 coincidencias se recorren tambien por ASMX y en ID DESC/RAZONSOCIAL ASC/DESC, con NULL y empates. Cada secuencia coincide exactamente con un SELECT independiente: sin perdida ni duplicados.
- Compatibilidad antigua: ServiceConsultaGabinete real invocado por fachada ASMX de laboratorio, envoltorio/listas/columnas y JSON interno historico conservados, lote de 5000. Se mantiene separado del endpoint paginado que recorre 5001.
- Errores reales por ASMX/ASHX: sesion ausente, gabinete denegado, otro usuario/cursor, cambio de filtro/tamano, pagina excesiva y orden invalido; mensaje y correlacion presentes, sin datos. Cursor vencido generado por el protector productivo sobre la fixture y rechazado por ambos transportes. No se evalua ni modifica la biblioteca criptografica.
- Dos fallos fijos del repositorio exclusivamente en la fachada privada ejercitan servicio/proveedor reales: SELECT SLEEP con timeout de un segundo y tabla inexistente; devuelven GAB_QUERY_TIMEOUT y GAB_QUERY_UNAVAILABLE por HTTP 200. No existe parametro SQL libre ni endpoint nuevo de producto.
- Evento privado JSONL con la misma Correlacion del error publico comprobado; los snapshots de sesion A/D permanecen intactos.

La primera corrida se detuvo tras 1581 comprobaciones en `legacy-envelope` con el limite JSON por omision de la fixture. Se conserva como fallida. Se fija **solo en el web.config privado** un maxJsonLength de 5 MiB para ejercitar el lote antiguo; el producto no cambia. La segunda corrida aprobo 1592/20; la final agrega ASMX negativo y fallos fijos y aprueba 1599/23. No se suman las tres corridas ni se presenta el ajuste de fixture como una correccion de la instalacion.

Evidencia privada final: `D:\imagenesda\DocuachiNet\DocuArchiNet\.tmp\doc135-query-lab\functional-iis-39fd7c51ffcc411dab05359b9cff63de\functional.json`. SHA-256 `21d90ae8d0b234145c3f2f4f380ec6201134d21226f40054fcf65ede1d9662a7`. Los JSON guardan conteos/digests/estados sinteticos y no credenciales o filas de negocio.

## Regresion de interfaz y arnes

125 pruebas Node/Chromium PASS, cero fallos/omisiones: consulta-gabinete-ui, bootstrap-table-global-contract, advanced-search, gabinete-lifecycle, native-zoom, tif-viewer y shell-menu-toggle. Log privado C:/Users/maum_/source/repos/.tmp/doc135-closure-ui.log. Otras siete pruebas del runner registrado PASS mediante `node --test tools/e2e/tests/doc135-consulta-gabinete-runner.test.cjs`. Son 132 pruebas en dos ejecuciones disjuntas; el antiguo total 129 corresponde a otro corte y no se suma.

Las pruebas de componentes usan markup/scripts reales y transporte declarado, sin login. Las 136 comprobaciones IIS autenticadas de correcciones y las evidencias anteriores de edicion/eliminacion/exportacion/zoom/TIF se conservan por SHA y limites; no son una corrida autenticada nueva en este corte. Las 1474 comprobaciones compiladas Gabinetes y 175 SII del informe 34 permanecen como evidencia previa, no como 1649 ejecuciones nuevas.

## Matriz de cobertura tecnica — tarea 16.1

| Aspecto | Implementacion y evidencia |
| --- | --- |
| Exacto inicial, Prefijo/Contiene documentales | design D-03; tareas 16.40/16.41; informes 28/29; regresion UI actual. Contiene conserva subcadena. |
| Sugerencias general/avanzada | D-06; tareas 16.3/16.41/16.43; informes 29/31; campo vigente, cuatro caracteres/300 ms/15 unicas y cancelacion. |
| Prefijos enteros/fallback y literales | D-03/D-06; informes 11/13/29, oraculos MySQL previos y contexto fisico del cursor; sin atribuir SLA productivo. |
| Fecha tipada y filtro aplicado | informes 21/22 y pruebas actuales; no se alteran valores exportados ni zona de calendario. |
| Sesion ReadOnly | informe 16, handler GabineteQueryRead.ashx, mismos Service/Resolve y DTO; no se modifica EnableSession global. |
| Errores y diagnostico privado | informes 24..26, catalogo publico, nueva correspondencia HTTP/JSONL; limite SQL/cliente existente, sin medicion de rendimiento nueva. |
| Layout, TIF y toggle | informes 32..34 y regresion actual; raiz ImageGenerator, altura de resultados, superficie completa/teclado del shell; componentes compartidos intactos. |
| Exclusiones | Cache nueva y rendimiento fuera de alcance; 38 tareas de recuperacion SII aplazadas en informe 36. |

## Inventario de fixtures — tarea 7.1

| Fixture | Disponibilidad y control |
| --- | --- |
| Docker doc135_query / autorizacion A..D | Propiedad SQL-READONLY-01-v1; informe 16 acredita precedencia, fallback, revocacion y dos gabinetes. La integracion nueva usa A/D y compara sesiones. |
| doc135_acceptance_cabinet | Propiedad DOC135_FUNCTIONAL_V1, 5003 filas sinteticas; 5001 con DBT<=1, dos fuera. SELECT por conjunto/orden es oraculo independiente. |
| Contratos/errores privados | Fachada ASMX solo en IIS propio; cursor vencido y dos planes SELECT fijos; salida y eventos cotejados. |
| Interfaz con transporte controlado | 125 pruebas actuales, sin datos de negocio; no sustituyen autenticacion ni estados persistidos de Versiones. |
| Aplicacion LOCAL MERCANTIL | Evidencias previas de yadira/villavicencio, documentos y tareas autorizados por el usuario; edicion 5001..5003, eliminacion/exportacion y TIF 9790 conservan sus limites. No repetir efectos ya consumidos. |
| Consumidores vecinos / Versiones positivas | Fixtures/credenciales/estado de negocio suficientes aun no acreditados para todos los casos: NO EJECUTADO donde corresponda. No inferir ausencia de permiso por falta de corrida. |

## Verificaciones trasladadas a seguimiento por decision del usuario

7.3/7.4: completar la matriz E01..E16 y sus casos faltantes; 16.18: recorrido autenticado de correcciones con diagnostico privado y estados faltantes; 14.16: recorridos vecinos realmente afectados; 14.17: aceptacion visual integrada final; 9.2: piloto/retorno del conjunto compatible; 9.3: cierre formal/evidencias sobre SHA final. Este informe distingue pruebas hechas de pruebas no ejecutadas y no constituye aprobacion de estas siete tareas.

No archivar, publicar o cerrar Jira por tener un reporte de laboratorio PASS. Completar los insumos/casos pendientes o registrar una decision explicita de alcance/aceptacion del usuario sobre esta matriz antes del cierre. Se conserva la instalacion SII actual.


## Decision posterior del usuario — 2026-12-21

El usuario responde «continua» a cerrar el alcance probado y trasladar las siete verificaciones a seguimiento sin declararlas ejecutadas. El precierre historico de las secciones anteriores queda resuelto por esa decision de alcance; criterios originales en [37](37-VerificacionesFueraDelCierre.md) y cierre final en [38](38-CierreDoc135.md). No se convierten las pruebas faltantes en PASS.
