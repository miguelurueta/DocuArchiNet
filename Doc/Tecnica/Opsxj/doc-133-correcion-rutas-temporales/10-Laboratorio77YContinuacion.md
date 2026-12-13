# DOC-133: lote77 conservado y continuación preparada

Fecha local:2026-12-07. Ejecución UTC:2026-12-08. Estado: **CONSUMED_STOPPED; PUENTE CORREGIDO SIN REPETIR EFECTOS**. Fuente del ensayo: commit0d103e9e,40/47 tareas. Integración MySQL de recuperación y E2E de cierre/reinicio/continuidad permanecen abiertas.

## Ejecución autorizada

El usuario indicó «continua» tras la propuesta concreta del corte09. Se habilitó la ventana e991938a769c4396bc7f4fff430999d2 para LOCAL/cuenta141/empresa2/nivel7. Sitio/pool propio DOC133Lab-e991938a769c4396bc7f4fff430999d2, puerto8134, bindings127.0.0.1/::1, sin cambiar el sitio/pool principal. Baseline compatible instalado y tres GET200 del formulario con controles/opciónGESTOR antes de pedir credenciales. Coincidieron los1000 inputs fuente del build; candidato/retorno conservan sus pruebas de lectores.

Se autenticó por el recorrido existente. El provisionador compartido creó plan135/lote77/raíz100/expediente718/relación1142 y recibió los archivos10589/10590. Perfil24/publicación38; dos PDF de677bytes. Almacenó una vez10590 y pasó su verificación física por documento/inventario/índices. Esos IDs documentales quedaron en memoria del comprobador; no inventar su valor ni repetir almacenamiento para obtenerlos. Una futura lectura focal debe capturarlos.

A00:44:18Z se detuvo en PREPARING_FIRST_ATTEMPT con DOC133_LAB_NATIVE_PREPARE_STOPPED/ArgumentException:263HTTP/17SELECT/una sesión; máximos aprobados600/180/dos/15min. Primer fallo detuvo sin retry. El puente consultó el catálogo del módulo antes de invocar el arnés; esa resolución operativa se distingue de los17SELECT de control. No llegó a los casos de rollback/concurrencia, cierre HTTP, reinicio ni continuidad.

El resultado confirmó retorno compatible. Se comprobaron los seis hashes originales y doce respaldos, sin mantenimiento propio. Credenciales liberadas. Se detuvo sólo el sitio/pool de esta ventana, preservando configuración/respaldos y ambos originales, expediente y documento10590; no se actuó sobre76/10213 ni se cambió el escritor.

## Causa comprobada y corrección

Get-Content -Raw devuelve una cadena adaptada por PowerShell con metadatos PSObject. MethodInfo.Invoke no la convierte automáticamente a System.String. La reproducción offline con el native-scope del caso produjo exactamente ArgumentException antes de alcanzar incluso la guarda de autorización del método. Con la conversión explícita a string sí alcanzó esa guarda. El fallo ocurrió antes de entrar a PrepareDoc133Laboratory: no se abrió su conexión operativa ni se reservó/inició un intento por esa entrada. El archivo local native-prepare.claim es el claim del conductor, no un intento documental SQL.

El helper compartido doc133-native-invocation.ps1 tipa conexión/JSON y desempaqueta el contexto al cruzar la frontera de reflexión, en ambas entradas. Su regresión llama el helper real con autorizaciónfalse y prueba que se alcanzan las dos guardas sin abrir conexión. La variante RAW reproduce el defecto anterior. No se reejecutó la entrada real para diagnosticarlo.

## Continuación concreta preparada, sin ejecutar

Nueva ventana42bcd03e3e25768e86383d93741ec42b, estado PREPARED_NOT_AUTHORIZED, mismo LOCAL/141/empresa2/nivel7 y sitio/pool/puerto8134. Reutiliza exclusivamente135/77/100/718/1142,10589 elegido y10590 protegido. Máximos nuevos: **cero planes/lotes/expedientes/PDF/recepciones/almacenamientos del hermano; un documento de10589**. Dos PREPARADO propios para separar integración y cierre HTTP,600HTTP/180SELECT/dos sesiones/15min; conservar todo, excluir76/10213 y detener al primer fallo sin retry. Requiere su aprobación propia antes de autenticar o enviar efectos.

El manifiesto versión2 distingue windowId de ejecución y runtimeWindowId propietario del staging original. Se conserva el original en su raíz física, sin copiarlo a otro sitio. El paquete y sus respaldos/journals pertenecen a la nueva ventana. Sólo se admite ese propietario descartable con evidencia de retorno y fallo de binding previo; no es una excepción para el sitio principal. La entrada nativa conserva scopev1 y añade la vinculación explícita v2, sin cambiar DTOs ni contratos del producto.

La continuación consulta primero el estado real y exige la misma identidad/contexto/perfil, dos archivos,10589 recibido/sin efecto/claim/resultado ni intentoALMACENAR,10590 confirmado y expediente poblado. Luego acredita físicamente el hermano. Cualquier diferencia detiene antes de efectos; no resetea por SQL. El transporte prohíbe productores/recepción/almacenamiento directo; sólo permite una reanudación de control entre fases. Cerrar/reanudar/guardar desde UI siguen tres decisiones y un guardado seleccionado. No se relanza el productor ni la ventana e991.

Archivos privados excluidos: `.tmp/doc133-lab-42bcd03e3e25768e86383d93741ec42b/authorization-proposal.json`, laboratory.json, paquete, certificado de lectores y arnés compilado. El arnés y seis archivos están listos; no se abrió consola ni se consultó negocio para esa ventana. El estado corriente debe revalidarse bajo su nueva autorización.

## Pruebas y límites

- 75 entradas de regresión PASS en `.tmp/doc133-continuation77-regression.log`, incluidos puente PowerShell real, guardas de identidad/contexto/estado y las regresiones DOC131/DOC132/lectores/causal/PREPARADO. Las cantidades de otras corridas se solapan; no sumarlas.
- 8 entradas focales PASS en `.tmp/doc133-existing77-offline.log`, sin conexión real. Las guardas nativas prueban que v2 admite sólo el propietario exacto del staging y rechaza raíz ajena/sitio principal/v1 con propietario alternativo.
- Ensayo sintético03232f05ae0ff92831f3634ddb447d50 PASS: propietario físico distinto de la ventana de ejecución, seis archivos/doce respaldos, mantenimiento retirado y laboratorio real sin cambios. Sin IIS/HTTP/SQL.
- Parser de puente/helper PowerShell y syntax Node PASS. Fuentes del escritor preservadas; no se reescribe el baseline D-RI-07 ni se convierte su fallo previo DOC132 en PASS.

No atribuir PASS de MySQL/cierre/reinicio/continuidad a estas pruebas offline ni al almacenamiento del hermano. No cerrar Jira, archivar OpenSpec, mergear a main ni intervenir76/10213 con esta evidencia.
