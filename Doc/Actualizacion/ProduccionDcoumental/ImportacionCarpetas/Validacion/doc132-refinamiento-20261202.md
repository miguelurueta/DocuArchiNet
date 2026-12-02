# DOC-132 — Refinamiento y matriz previa al producto

Fecha 2026-12-02; base 58834545. Este informe acredita inspección y planificación, no ejecución de suites, correspondencia real de bases ni capacidad implementada. Cero HTTP de aplicación, SELECT operativos, DDL, login, despliegue o E2E real. [Diseño e inventario](../../../../../openspec/changes/doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension/design.md).

## Reutilización comprobada

| Frontera | Reutilización exacta | Lo que falta para DOC132 |
| --- | --- | --- |
| Perfil/plan/.NET | tests/doc110-perfil-importacion-behavior.test.cjs compila fuentes VB y ejecuta PerfilImportacionBehaviorTestRunner.cs, incluidos tests de perfil/importación/segmentada/DOC130/DOC131 | Agregar el parcial propuesto tests/ImportacionCarpetasNombreListadoBehaviorTests.cs al harness y casos del objetivo; mantener expectativas históricas |
| Comprobador | tests/ImportacionCarpetasBehaviorTests.cs/DocumentVerificationCases rechaza segundo_nombre diferente; usa frontera real LeerAlmacenamiento con consultas simuladas | Separar fase original/final sin aceptar valores ajenos ni cambiar rutas sin configuración |
| Preparación | tests/ImportacionCarpetasPreparacionSegmentadaBehaviorTests.cs y tests/doc120-preparacion-segmentada.test.cjs | Objetivo en ELEMENTOS/hash/copia JSON, vínculo al archivo al confirmar y lectura focal |
| Editor | tests/doc110-perfil-importacion-editor.test.cjs; tests/doc110-perfil-importacion-client.test.cjs | Opciones/posiciones/opción de extensión y ensayo, accesibilidad y previsualización escapada |
| UI controlada | tests/doc120-segmentada-browser.test.cjs; tests/doc130-correccion-nombre.test.cjs; tests/doc131-diagnostico-browser.test.cjs | Presentación del objetivo y convivencia con corrección/historia, sin sesión real |
| Recuperación | tests/ImportacionCarpetasRecuperacionV2BehaviorTests.cs; tests/ImportacionCarpetasPerdidaAcuseV2BehaviorTests.cs | Cortes entre retorno/intención/DA/acuse/checkpoint, V1 durable, conflicto ajeno y contadores de efectos |
| E2E existente | tools/e2e/scripts/run-doc111-importacion-carpetas.cjs; tools/e2e/tests/doc111-importacion-carpetas.spec.cjs y support/doc117-almacenamiento.cjs, doc130-correccion-nombre.cjs, doc131-diagnostico.cjs | Extensión acotada para esperados técnicos/listado distintos. El contrato actual no certifica la asignación nueva; preparar control SELECT por IDs, no crear runner paralelo |
| Consumidores | Gestion/ClassGaProducionDocumental.vb/Lista_documentos_relacionados_expediente_producion y Docuarchi/WebFormDaDescarga.aspx.vb; tests/DocumentStreamingBehaviorTestRunner.cs | Verificar posibilidad real de inyectar consultas/stream; extender pruebas alcanzando consumidores. Buscar literales o reproducir la consulta en un mock no acredita integración |

## Matriz observable

Todos los casos están DISEÑADOS_NO_EJECUTADOS. El estado inicial está descrito en la entrada de cada caso. Invariantes I: nombres/bytes/rutas/IDs/formato/índices técnicos históricos, escritor compartido idéntico; solo columna del listado y control/auditoría propios pueden variar. Cada fila hereda I y la suite/frontera de su decisión en la tabla anterior y design.md. Los seis ejemplos de N2-1 se ejecutarán como seis entradas independientes.

| Caso / origen | Entrada y estado inicial | Resultado observable esperado |
| --- | --- | --- |
| N1-1 / D-01, RQ-01 | se lee, copia o publica un perfil histórico sin NombreListadoDocumental | la propiedad permanece ausente y se conservan bytes JSON y huellas históricos |
| N1-2 / D-01, RQ-01 | se configura COMPLETO o SEGMENTOS desde el editor | se validan límites 1..16 del separador, 1..128 posiciones únicas 0..127 internas y conversión desde base uno, sin índices ficticios |
| N1-3 / D-01, RQ-01 | se envían modo desconocido, posiciones repetidas/fuera de rango o parámetros de segmentos en COMPLETO | guardar y publicar rechazan con incidencia asociada al campo |
| N1-4 / D-01, RQ-01 | se guarda y reabre una configuración con QuitarExtension | se conservan sus campos y una configuración nueva comienza con la opción desactivada |
| N2-1 / D-02, RQ-02 | se ensaya 001-FACTURA-2026-CLIENTE.pdf con separador - | COMPLETO con/sin extensión produce 001-FACTURA-2026-CLIENTE.pdf/001-FACTURA-2026-CLIENTE, posición UI 2 produce FACTURA.pdf/FACTURA y posiciones UI 2,4 producen FACTURA-CLIENTE.pdf/FACTURA-CLIENTE |
| N2-2 / D-02, RQ-02 | se seleccionan posiciones no consecutivas en orden de entrada distinto y separador con caracteres especiales | se compone en orden de aparición con el mismo separador literal, sin expresión regular ni conversión numérica |
| N2-3 / D-02, RQ-02 | se selecciona posición UI 2 de 001--CLIENTE.pdf o una posición inexistente | se informa archivo/posición y no se elimina el vacío ni se usa CLIENTE como sustituto |
| N2-4 / D-02, RQ-02 | se ensaya una entrada con puntos interiores, extensión en mayúsculas o sin extensión | se separa solo la última extensión, se conserva su texto una vez cuando procede y no se inventa extensión |
| N2-5 / D-02, RQ-02 | el resultado no cabe o tiene caracteres no representables en el destino documental | se rechaza antes del escritor sin truncamiento ni saneamiento silencioso |
| N2-6 / D-02, RQ-02 | se previsualiza un resultado o incidencia con texto HTML | se muestra como texto escapado, asociado a sus controles, sin escrituras ni almacenamiento |
| N3-1 / D-03, RQ-03 | se prepara y recupera el mismo inventario por ambos recorridos | el objetivo coincide y permanece fuera de los valores de índices, incluido fragmento ELEMENTOS y huella |
| N3-2 / D-03, RQ-03 | se altera el objetivo o su vínculo a archivo/plan/hash | confirmación o ejecución lo rechaza antes de un efecto documental |
| N3-3 / D-03, RQ-03 | se reserva o recupera un archivo configurado | se obtiene una prueba unívoca por lote/archivo y referencias selladas sin reconstrucción completa del plan por cada archivo |
| N3-4 / D-03, RQ-03 | cambia la publicación actual o el cliente envía otro nombre al almacenar | se utiliza solo el objetivo sellado, sin recalcular proveedores ni aceptar un nombre libre |
| N3-5 / D-03, RQ-03 | una unidad configurada carece de prueba o tiene dos pruebas incompatibles | la unidad no ejecuta ni confirma la nueva fase |
| N4-1 / D-04, RQ-04 | se aplica una composición válida | solo cambia la columna documental autorizada, junto al control y auditoría internos de esa importación |
| N4-2 / D-04, RQ-04 | el archivo tiene una corrección manual de nombre de almacenamiento | la composición parte del original y NombreEfectivo, versiones DOC130, gabinete e índice siguen el nombre efectivo vigente |
| N4-3 / D-04, RQ-04 | se importa a un gabinete sin esa columna o con ella no visible | la composición no exige crear/reutilizar NOMBRE ni NOMBRETITULAR y mantiene las comprobaciones vigentes |
| N4-4 / D-04, RQ-04 | se almacena con el listado sin extensión | el escritor conserva código/firmas, la copia y salida.NombreArchivo usan nombre técnico, y formato/bytes/hash/IDs/rutas no se derivan del listado |
| N5-1 / D-05, RQ-05 | hay retorno durable y relaciones originales acreditadas | se confirma una intención por intento/objetivo antes de permitir la asignación DA |
| N5-2 / D-05, RQ-05 | el nombre actual coincide exactamente con el anterior esperado y la autoridad sigue vigente | se actualiza únicamente SEGUNDO_NOMBRE_DOCUMENTO con parámetros dentro de transacción DA y comparación exacta por IDs |
| N5-3 / D-05, RQ-05 | anterior y objetivo coinciden o el objetivo ya consta con intención acreditada | se verifica el estado sin segundo UPDATE ni eventos duplicados; no se atribuye autoría que la evidencia no prueba |
| N5-4 / D-05, RQ-05 | cambia la empresa/relación/autoridad, se encuentran dos relaciones o el nombre es ajeno | no se sobrescribe y la fase no se confirma |
| N5-5 / D-05, RQ-05 | el nombre ajeno difiere solo en mayúsculas o espacios finales | se detecta la diferencia y no se aprovecha una colación tolerante para escribir |
| N6-1 / D-06, RQ-06 | se interrumpe después del escritor sin prueba durable suficiente | se mantiene incertidumbre y no se asigna ni vuelve a invocar al escritor |
| N6-2 / D-06, RQ-06 | el retorno y la intención están confirmados pero DA no aplicó el objetivo | una recuperación explícita reautoriza y completa únicamente esa asignación |
| N6-3 / D-06, RQ-06 | el objetivo quedó aplicado pero falta el resultado de control | la recuperación consulta la misma fila/intención, reconoce y comprueba sin otro escritor ni UPDATE innecesario |
| N6-4 / D-06, RQ-06 | el inventario contiene el anterior o el objetivo | preasignación acredita el retorno o el objetivo reconocido; la fase final exige objetivo y conserva comparaciones de índice/gabinete |
| N6-5 / D-06, RQ-06 | se ejecuta la configuración por V1 | se fija checkpoint de IDs/retorno antes de intención y se recupera explícitamente sin migración silenciosa a V2; si no existe ese puerto se rechaza antes del escritor |
| N6-6 / D-06, RQ-06 | se consulta estado/historia, exporta o intenta consolidar con la fase sin acreditar | las lecturas no escriben y la unidad no se declara completa antes de la verificación final |
| N7-1 / D-07, RQ-07 | se prepara un archivo configurado | se valida longitud/charset/engine y la identidad física del destino sin depender del campo del gabinete ni de igualdad de nombres/IDs |
| N7-2 / D-07, RQ-07 | RA y DA no corresponden al mismo recurso demostrable o solo coinciden prefijos/IDs | se devuelve incidencia antes del escritor sin copiar ni actualizar RA como alternativa |
| N7-3 / D-07, RQ-07 | cambia el origen/autoridad entre preflight y asignación | se rechaza la escritura y se conserva la operación recuperable, sin exponer cadenas o credenciales |
| N8-1 / D-08, RQ-08 | se inicia la implementación | la matriz, suites actuales y caracterización pasan en el estado previo sin alterar el escritor ni expectativas históricas |
| N8-2 / D-08, RQ-08 | se aborda un comportamiento nuevo | se identifica su fallo esperado por ausencia o contrato no ejecutable antes de implementarlo, sin confundir errores de entorno con evidencia funcional |
| N8-3 / D-08, RQ-08 | se usa el nombre del listado con/sin extensión | listado/búsqueda/radicación leen la columna actual y apertura/descarga mantienen localización, formato, nombre técnico y bytes |
| N8-4 / D-08, RQ-08 | se necesita acreditar la integración de la instalación | se prepara el runner existente y se exige autorización propia de ambiente/cuentas/datos; una prueba local o histórica no se declara E2E nueva |
| N8-5 / D-08, RQ-08 | se publica una versión sin la configuración | solo afecta planes nuevos; se conservan objetivos e intenciones de planes existentes hasta su resolución |

## Secuencia de comprobación

1. Conservar SHA y diff; ejecutar línea base actual con node --test tests/doc110-perfil-importacion-behavior.test.cjs. La ejecución usa compilación .NET local y dobles de persistencia, no SQL/IIS real.
2. Ejecutar suites cliente/editor/preparación/DOC130/DOC131 de la selección anterior, incluido Chromium controlado; registrar comando, resultado y log en .tmp/doc132-*/ excluido de Git. No reutilizar un PASS histórico como ejecución actual.
3. Capturar JSON/hash de perfil, plan clásico/segmentado y evidencia histórica. Añadir solo caracterización que falte y exigir PASS antes del producto.
4. Preparar la prueba nueva de cada unidad antes de implementarla. Una ausencia de contrato se declara no ejecutable; error de compilador/dependencia/entorno no es fallo funcional esperado.
5. Implementar la unidad mínima y contrastar con la misma regresión. No cambiar snapshots históricos para ocultar diferencia. Al cierre ejecutar matriz nueva y selección histórica juntas.
6. E2E real solo después de preparar manifest/controles del runner actual y recibir autorización nueva de ambiente/cuentas/datos. Las ventanas DOC131 están consumidas; lote65/archivo4131 y lotes50/52/63/64 no son fixtures disponibles. No repetir E2E ni escrituras por este informe.

## Límites y decisiones técnicas

Verificación documental de esta revisión: OpenSpec estricto PASS; opsxj:refine --sync PASS en sus 15 controles; ocho decisiones/requisitos, 38 escenarios y 45 tareas (16 S/29 M), con la matriz 0.1 completada y 44 tareas restantes. Se comprobaron las 55 rutas existentes, seis propuestas aún ausentes, nueve enlaces relativos y las secciones requeridas de la documentación técnica. Jira-context conserva su contenido original y el diff de producto/escritor/pruebas permanece vacío respecto de 58834545. Esta validación no ejecuta ni sustituye la línea base de producto.

No se ha verificado físicamente que DA y RA apunten a la misma tabla. La estabilidad de sesión no basta. V1 no dispone hoy de checkpoint previo: debe implementarse y probarse; no se certifica por inspección. No existe todavía la operación de una columna ni el resolvedor nuevo. Las pruebas reutilizadas son fronteras extensibles, no cobertura ejecutada de DOC132. No hay DDL previsto: configuracion_doc, resultado_doc/fragmentos y detalle_doc del diario son los mecanismos actuales. Si se descubre una limitación material, se revisará el diseño antes del efecto.

Rollback por nueva versión sin configuración solo aplica a planes nuevos; operaciones existentes conservan su objetivo y recuperación. La entrega real separará base, caracterización, fallos esperados, pruebas nuevas PASS y ambiente no ejecutado. No se promete ausencia absoluta de regresiones.


## Continuación de implementación

El texto anterior conserva la matriz previa. La ejecución posterior, los cambios y los límites vigentes están en [acta local DOC132](doc132-implementacion-local-20261202.md); no se atribuye ejecución retroactiva al refinamiento.
