# DOC-132: ventana de recepción detenida antes del lote

La ventana `74c088c25f897d7cf131713b05c07c20` quedó CONSUMED_STOPPED sobre `89242e443626fad453c79ce76f64dc3b54751c72`, sin retry. Llegó a preparar el plan125 y se detuvo en el comprobador local `DOC132_RECEPTION_PLAN_CONFIGURATION_CHANGED`, antes de ConfirmarPlan. No ejecutó recepción, creación de expediente, almacenamiento, corrección ni recuperación. No hay lote/documento nuevos acreditados por este recorrido.17.4 sigue pendiente;118/120 tareas.

## Resultado y restauración

IIS local, cuenta141/empresa2:246HTTP/10SELECT/una sesión, presupuesto detenido por primer fallo inesperado. Sólo se registró la referencia `planId:125`; los diez SELECT corresponden a identidad/raíz ausente, conteos iniciales y publicación. La comprobación de configuración precede a la verificación persistida/confirmación del plan en el código. No se ejecutaron consultas posteriores para inferir efectos fuera del recorrido detenido.

DLL temporal c1bcfdcf activada con dos respaldos y guardián. La DLL definitiva `1ecb1c7ea8eeeb80386474c9868befd846979cefc9fa78452d317694897b7969` quedó restaurada y se comprobó su hash. Resultado final2026-12-04T15:14:40.359Z, secretos liberados, sin retry. Evidencia excluida: `.tmp/doc132-reception-74c088c25f89/console-result.json`, `e2e-result.json`, `references.ndjson` y `runtime-lease.json`. No relanzar esa consola ni reutilizar su concesión.

## Defecto del comprobador reproducido y corregido

El rechazo es una aserción E2E, no un código devuelto por el servidor. El comprobador comparaba objetos mediante JSON.stringify sin ordenar propiedades. El modelo VB y la serialización determinista del repositorio pueden entregar una configuración con las mismas propiedades en otro orden; el literal de la prueba tenía otro orden. El mismo error afectaría a la observación serializada del decorador.

Se añadió un caso de regresión que conserva los valores y cambia el orden: reprodujo exactamente `DOC132_RECEPTION_PLAN_CONFIGURATION_CHANGED` antes del cambio. Se reutilizó `equalProfileData`, el comparador canónico DOC111 existente, conservando orden de arrays y comparación exacta de claves/valores. El caso ahora pasa; una configuración de integridad realmente distinta continúa rechazando antes de confirmar. No cambia código VB/JS de producto ni se amplían expectativas de configuración.

La respuesta completa del plan no se conserva en la evidencia de esta ventana. El defecto de comparación está reproducido localmente; la igualdad de todos los valores reales del plan125 deberá verificarse con una lectura nueva antes de confirmarlo. No se declara reutilizable por inferencia.

## Continuación preparada, sin ejecutar

Nueva ventana `c46b1c0785e1245759894063666d7a0b`, perfil35/56, misma raíz `DOC132R74c088c25f89`, mismos dos PDFs y plan125. **Cero planes/perfiles/publicaciones nuevos.** Antes de activar la DLL, SELECT exige que125 pertenezca a141/2/nivel7/versión56, siga REVISABLE, tenga hash válido, más de15min de vigencia y ningún lote asociado. Se reutiliza readExisting/verifyPlan para comprobar snapshot, resultado, manifiesto, fecha y hash. Si no cumple, detener sin preparar un sustituto ni confirmar.

Después, el alcance máximo conserva un lote/expediente/documento, dos recepciones y un único almacenamiento A con acuse interno perdido deliberadamente. Cero correcciones/recuperaciones; B sólo se recibe y A permanece incierto.600HTTP/180SELECT/una sesión/15min, guardián600s, primer fallo inesperado detiene/sin retry. El plan, los lotes antiguos y todos los recursos se conservan.

Nuevo candidato temporal `ce2124bd4b283e8fbfc1a5034faab8348a0a880d8d61c7004ae591547658745c`: build aislado cero errores, sin instalar. Ensayo de los bytes exactos y restauración al morir propietario PASS exclusivamente en .tmp; DLL IIS definitiva y escritor intactos. Material en `.tmp/doc132-reception-c46b1c0785e1/`; vence2026-12-04T19:20:49.7330000Z. La concesión de la ventana anterior no autoriza esta continuación.

Regresión final:179/179 pruebas locales PASS en13 suites, incluidas17 específicas de recepción/laboratorio. El caso de orden JSON falla antes del cambio y pasa después; plan existente no prepara otro, vencido/confirmado/con lote/hash inválido rechaza sin leerlo como reutilizable. Build conserva la misma distribución de308 advertencias; OpenSpec estricto/refinement15/15/diff PASS. No se repitió la E2E, no se hizo otra conexión SQL/HTTP real ni se cambió producto/DLL activa tras el STOPPED.

## Continuación c46b1c0785e1 autorizada y detenida en preflight

Autorización expresa posterior del usuario para reutilizar125, cero planes nuevos. Ejecución sobre `e8ac7a6f96aacae675695f572b245d01607cfadb`, final2026-12-04T15:27:05.011Z: CONSUMED_STOPPED, `DOC132_RECEPTION_EXISTING_PLAN_NOT_REUSABLE`,3 SELECT, cero HTTP/sesiones de aplicación/efectos nuevos, secretos liberados. Se detuvo antes de activar el candidato y antes de crear un lote, recibir archivos o almacenar. No existe journal de activación de esa ventana; DLL definitiva1ecb1c7e verificada intacta. No repetir consola/concesión ni consultar otra vez con sus secretos liberados.

La evidencia no guardó los campos del header que fallaron la guarda conjunta; no se adjudica retrospectivamente un subcódigo SQL específico. La revisión local identificó una incompatibilidad suficiente para impedir la reutilización: Web.config fija sessionState.timeout=10 y LimitesImportacionCarpetas.DesdeContexto deriva de esa sesión la DuracionPlan, mientras el comprobador exigía más de15min restantes. Esa condición no es viable en este ambiente. No se cambió la vigencia/configuración de la aplicación ni se redujo la guarda del recorrido consumido.

El comprobador ahora distingue motivos cerrados STATE/HAS_LOT/HASH/EXPIRY/EXPIRED/SHORT_WINDOW para futuras lecturas autorizadas, sin exponer datos privados. Pruebas locales verifican cada variante;179/179 PASS. La continuación de esta prueba pasará por preparar y confirmar el plan dentro de la misma ejecución. El plan nace después de activar el guardián de600s; no depende de sobrevivir al tiempo entre aprobaciones. Se conserva125 sin edición ni borrado.

## Ventana nueva preparada dcf1f5de1a76, no autorizada

Ventana `dcf1f5de1a76b9915122b327b95ff490`, raíz `DOC132Rdcf1f5de1a76`, mismos dos archivos/fixture/perfil35/56, **un plan nuevo** y como máximo un lote/expediente/documento, dos recepciones y un almacenamiento A. Cero correcciones/recuperaciones y protección de lotes68/70. Presupuestos600HTTP/180SELECT/una sesión/15min y guardián600s; primer fallo inesperado detiene/sin retry. A permanece incierto y B sólo se recibe. Requiere ampliar expresamente la autorización anterior de cero planes nuevos a uno; no está en ejecución.

Candidato temporal `e04b66c622059c23273e26861615556f9d601f5e6b2064da4eef34b8a4566cff`: build aislado cero errores/mismas308 advertencias, ensayo de bytes/restauración al morir propietario PASS sólo en .tmp. DLL definitiva/escritor intactos. Material excluido `.tmp/doc132-reception-dcf1f5de1a76/`, vence2026-12-04T19:32:55.8200000Z. Los resultados STOPPED anteriores se preservan;17.4/18.20 siguen abiertas,118/120.
