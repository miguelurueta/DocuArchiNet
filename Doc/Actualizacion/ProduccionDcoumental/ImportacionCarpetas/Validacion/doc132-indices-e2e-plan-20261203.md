# DOC-132: escenario preparado de corrección conjunta de índices y nombre

Estado: preparación local completada, ejecución autenticada pendiente de autorización propia. No acredita la aceptación18.19 ni la recepción independiente17.4. Reutiliza `run-doc111-importacion-carpetas.cjs --listing-profile`, su spec Playwright, sesión, presupuesto, transporte, recepción, controles DOC114/117 y recorrido individual DOC130. El selector DOC132 versión5 compone el escenario nuevo; versiones1–4 conservan sus recorridos.

## Alcance de la ventana

IIS local `https://localhost/GestionDocumental-Docuarchi.net/`, cuenta141/empresa2, nivel7 y gabinete43. Una sesión; máximo600 solicitudes HTTP,180 SELECT y15 minutos. Primer fallo inesperado detiene, sin retry. Se conservan todos los recursos y respaldos; ninguna escritura SQL de control, DDL, limpieza ni modificación de lotes anteriores.

Se crea un perfil descartable derivado del perfil29/versión54, un plan, un lote, un expediente, una recepción PDF y un documento almacenado. El perfil fuente permanece intacto. La derivación conserva configuración/clasificación y seis reglas sin proveedores: CODIGO/NOMBRE/FECHA_INICIAL de expediente, tipología, NUMEROORDEN547 y MODELO551. Quita los seis proveedores sólo del perfil nuevo, para usar material determinista. Antes de mutar, el preflight SELECT exige que las columnas omitidas que no son automáticas sean opcionales y compatibles con su ausencia; si falta esa condición, se detiene. No se inventan datos de órdenes comerciales ni se modifican proveedores.

| Dato | Entrada / resultado esperado |
| --- | --- |
| PDF reutilizado | `tools/e2e/fixtures/doc111-carga-individual.pdf` |
| SHA256 del PDF | `a5f1924afbae4bd631de893c49a56d9f09219075113e6da2ec983602cff84c6c` |
| Nombre recibido | `225-DOC132-7000000000-MODELO'PRUEBA.pdf` |
| Nombre técnico propuesto | `225-DOC132-7000000000-MODELOPRUEBA.pdf` |
| MODELO histórico | `MODELO'PRUEBA` |
| MODELO corregido explícitamente | `MODELOPRUEBA` |
| NUMEROORDEN sin cambio | `7000000000` |
| Nombre del listado documental | `7000000000`, fijado por el plan antes de corregir |
| Tipología |225 |
| Fecha inicial de importación |2026-12-03 |
| Raíz/código/nombre de expediente | `DOC132I` seguido de los primeros12 caracteres de la ventana nueva |

El driver admite ese nombre de recepción con comilla exclusivamente cuando ventana, lote, archivo, nombre y SHA256 coinciden con la autorización del escenario. Los demás escenarios mantienen el guard anterior. Corregir usa las capacidades opacas devueltas por el servidor, revisiones vigentes y una clave nueva; la autorización interna liga el comando completo por SHA256. Una única llamada `CorregirIndicesArchivo` confirma MODELO y nombre conjuntamente; no se envía `CorregirNombreArchivo`, no hay corrección automática ni reenvío.

## Comprobaciones

1. SELECT de identidad/permisos, misma procedencia RA/DA, metadatos físicos y ausencia de la raíz. Relectura y validación de la publicación fuente antes de crear el perfil.
2. Validación del perfil derivado y del snapshot, reglas, manifiesto, huella y nombre de listado persistidos antes de confirmar el plan.
3. Recepción única y conservación de nombre original, bytes/hash y valores históricos; corrección conjunta y consulta posterior por clave, con una versión de índices y una versión de nombre.
4. Un único almacenamiento. Controles SELECT por IDs de expediente, documento e inventario, valores DA, nombre técnico y nombre del listado; un solo intento confirmado y vínculo de la versión de índices al mismo intento. La corrección de nombre debe corresponder a la clave interna tipada y al registro de la operación de índices.
5. Lectura del diagnóstico confirmado de la corrección y del almacenamiento en el mismo archivo, cursor vacío al avanzar, reapertura y huella del negocio/correcciones sin cambio. El lector usa el mismo transporte en modo solo lectura. No se provoca un rechazo adicional, se pierde un acuse ni se llama a reconciliación en este escenario.
6. Conteos finales y relectura del perfil fuente; salida PASS cerrada exige todas las pruebas, DLL esperada y presupuesto válido. Un resultado parcial no se acepta como PASS.

Los manifiestos concretos, su nonce, hashes de entrada, consola privada y resultados se preparan en `.tmp/doc132-indices-window-<nonce>/`, excluidos de Git. La preparación queda `PREPARED_NOT_AUTHORIZED`; la consola exige una autorización posterior ligada al HEAD y sólo se consume una vez. No reutilizar una ventana detenida.

## Verificación local

115/115 pruebas PASS, cero omitidas, en ocho suites: `tests/doc132-e2e-reuse.test.cjs`, `tests/doc131-e2e-reuse.test.cjs`, `tests/doc130-e2e-reuse.test.cjs`, `tests/doc130-name-continuation.test.cjs`, `tests/doc130-name-race.test.cjs`, `tests/doc130-e2e-runner.test.cjs`, `tests/doc131-egresos.test.cjs` y `tests/doc131-egresos-continuation.test.cjs`. Log excluido: `.tmp/doc132-indices-20261203/e2e-protocol-complete.tap`.

Ocho casos nuevos cubren selector/derivación sin alterar la fuente, preflight SELECT y columnas omitidas obligatorias, recorrido completo con corrección conjunta/almacenamiento/historia/controles físicos, fallo de corrección, fallo de almacenamiento, autorización ausente, upload real del driver ligado a bytes/ventana y CLI existente con permisos/salida privados. La composición usa el recorrido DOC130 y protocolo/lector reales con dobles de HTTP, SQL y administración; el control físico recibe y verifica los valores esperados mediante un doble. El test CLI `--check` no abre consola ni red; el hijo de su prueba de permisos es simulado. Estos PASS no acreditan commits MySQL, UI autenticada ni almacenamiento IIS real.

No cambió código de producto VB/JS/SQL ni el escritor compartido en esta continuación. La DLL activa conserva `4f0dae2011cedb695396820cca79b0793fc2cd56c0919ef926086db2220c51c9`. El esquema y activación ya acreditados se documentan en [el acta local](doc132-indices-implementacion-local-20261203.md). Pendientes: autorización y ejecución18.19, ventana distinta de17.4 y cierre18.20.

## Resultado posterior

El productor fue autorizado y ejecutado en la ventana1ff025d7f362: se detuvo en la consulta de índices antes de corregir/almacenar. Se conservan lote70/archivo5156; no repetir este productor. [Acta, ajuste de espera y continuación versión6](doc132-indices-ventana-detenida-20261203.md).124/124 protocolos locales PASS después del ajuste; continuación sin recursos/recepciones nuevos preparada, todavía sin autorización ni ejecución propias. Los115 PASS y el estado de preparación anteriores son históricos, no aceptación remota.
