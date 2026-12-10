# DOC-133: verificar y cerrar lote

Fecha:2026-12-10. Ampliación D18/RQ18 autorizada por el usuario con «implementa». Estado: **LOCAL_VERIFIED_LOT_CLOSURE_INSTALLED_VERIFIED**. Activación propia finalizada23:24:38UTC; comprobación independiente23:24:59UTC. La instalación no ejecutó el cierre operativo.

## Comportamiento

Consultar el lote76 tras recargar la página presenta **Verificar y cerrar lote** cuando el servidor ofrece la capacidad candidata. No exige volver a pulsar Continuar para enumerar los994 archivos. La confirmación explica que se comprobarán expediente, documentos y PDF. El servidor sólo devuelve COMPLETADO después de verificar el lote completo y confirmar su transacción. Una discrepancia conserva el estado e informa código y referencia del recurso cuando está identificada.

No se repite almacenamiento, no se alteran PDF/nombres/índices y no se borra el evento histórico123447. La resolución queda en un evento nuevo CERRAR_LOTE_VERIFICADO_V1. La decisión A sigue rigiendo reconciliaciones individuales y consolidación automática; no se libera un marcador porque el contador llegue994.

La petición cerrada VerificarCerrarLote recibe únicamente loteId, revisionEsperada y claveOperacion. ConsultarResultadoCierreLote recibe loteId/claveOperacion y no ejecuta la verificación ni un efecto. Se reutilizan sesión/CSRF, propietario/empresa/nivel y autoridad RECONCILIAR. Se conservan la referencia de operación en sessionStorage y el resultado pendiente después de un acuse ambiguo, una respuesta contradictoria o una consulta fallida posterior al acuse positivo. Una consulta explícita recupera la auditoría sin volver a cerrar.

## Integridad y persistencia

Una transacción SERIALIZABLE bloquea lote, raíces, archivos e intentos; carga el manifiesto y aplica las comprobaciones existentes de snapshot, elegibilidad, recepción, creación confirmada, resultado documental, duplicados y claims. La ruta explícita puede evaluar la integridad actual sin perpetuar el marcador histórico; la ruta ordinaria no recibe esa opción. Antes de escribir se exige que todas las raíces sean completables y todos los archivos estén realmente confirmados.

Se verifica la creación contra las tablas nativas del expediente/clasificación/relación y cada documento contra su gabinete, inventario, índice, formatos, valores y nombres efectivos. Todas esas consultas usan el mismo origen RA/DA y la misma conexión/transacción de datos; las tablas base requieren InnoDB salvo la guarda específica de configuración de rutas. El PDF se obtiene por SYSTEM1RUT/DISC/IDEX, con controles de unicidad. Se comprueban cabecera, bytes y SHA256 contra la recepción, fijando directorios y manteniendo FileShare.None. Todos los handles se liberan después del commit/rollback, no al terminar una página o un archivo.

Después de reautorizar y revalidar las guardas se persisten estados/revisiones por CAS y un evento de resolución, dentro de la misma transacción. La auditoría de esquema cerrado registra contexto, plan/snapshot, revisiones, marcadores anteriores y hash incremental de las pruebas ordenadas. Un fallo después del primer CAS se propaga para rollback, nunca se convierte en respuesta negativa con escrituras parciales. La misma clave/solicitud devuelve el cierre anterior; una clave usada con otra solicitud se rechaza. El lector valida también las raíces completadas y sus revisiones.

Límites:10000 archivos/128raíces/300segundos. El método fija ScriptTimeout360 sólo para esa solicitud; el transporte espera390segundos. La verificación no conserva aprobaciones parciales entre peticiones. Una falta de capacidad, concurrencia, cancelación o agotamiento conserva el bloqueo; el resultado operativo exige su confirmación real.

## SYSTEM1RUT legacy sin migración

Ventana333c2f99e3dfa89fc8b567c19ab92956 propia, aprobada y consumida a las23:05:37UTC: dos SELECT idénticos de metadatos;32 tablas observadas,31 transaccionales y SYSTEM1RUT/MyISAM. Lote76/revisión8501 y raíz99/revisión4 estables. Cero HTTP, sesiones de aplicación y mutaciones; credenciales liberadas. No se ha convertido ninguna tabla.

GuardiaRutaCierreLoteImportacion mantiene LOCK TABLES SYSTEM1RUT READ en una conexión privada sin pool, antes de adquirir la transacción de control y hasta después de su commit/rollback. Esa conexión no inicia transacciones; fija wait_timeout360, verifica CONNECTION_ID y se cierra físicamente al finalizar. La consulta exacta de ubicación omite FOR UPDATE bajo esa guarda READ para evitar pedir un bloqueo incompatible desde la conexión de datos. Ninguna consulta de control pierde FOR UPDATE. Todo otro motor no transaccional se deniega. Esta separación respeta la liberación de LOCK TABLES al iniciar una transacción y permite las lecturas de otras sesiones descritas en el [manual MySQL de bloqueos](https://dev.mysql.com/doc/refman/8.0/en/lock-tables.html).

La cuenta de aplicación necesita poder adquirir el bloqueo READ; el producto no otorga permisos ni ejecuta DDL/DCL. Sin permiso, conexión estable o exclusión se devuelve CIERRE_RUTA_NO_BLOQUEABLE. Las pruebas actuales doblan SQL para esta guarda; los dos SELECT reales no prueban el permiso LOCK TABLES de la cuenta IIS ni equivalen a una ejecución real de la guarda.

## Pruebas y retorno

Suite nativa completa DOC110/DOC120/DOC133 PASS, incluidos24 casos nuevos de cierre. Se comprueban integridad actual frente al marcador histórico, conservación de consolidación automática, pendientes/inciertos/claims/creación/duplicados/pausa/resultados ausentes, comandos confirmados, CAS/evento, fallos en cada escritura, permiso revocado, codec/historia/clave incompatible y guarda de rutas. El PDF bloqueado, divergente y la liberación de handles usan NTFS real en archivos privados de prueba. Los controles SQL y el modelo de rollback son dobles: no certifican un commit/rollback en MySQL operativo.

123 regresiones cliente/API/alcance PASS, cero fallos/omisiones, incluidos ocho casos browser del cierre:994documentos con confirmación explícita, PDF divergente con referencia, acuse perdido, operación en curso, cancelar, respuesta contradictoria, ausencia de capacidad y consulta fallida posterior a un acuse positivo. Servicios simulados, no IIS autenticado.

Build completo aislado:0errores/309advertencias; DLL/PDB/config activos preservados durante la construcción. Candidato `0c99b850978261d8df49aae5526c0c5efc568db40f72bdf9428eec25155c5bc2`; retorno compatible `7cd786049317f6f62107116f30aaa788698906dc9b676e86561a0bb709f05678`.1021 inputs compilados ligados a ambos builds. Prueba v4 certifica lectores de cinco protocolos en los dos binarios; el lector de cierre se carga desde bytes de cada DLL y rechaza auditoría alterada. Una prueba v3 no autoriza retorno después del nuevo evento.

El retorno conserva consulta/codec/historia y deshabilita VerificarCerrarLote en el ASMX mediante un overlay aislado; conserva también la inhibición PREPARADO anterior. Restaurar binarios no deshace un cierre ya confirmado ni borra su auditoría. Respaldo original73713288 y retorno compatible se distinguen: tras emitir el nuevo evento no se admite volver a un lector sin prueba del quinto protocolo.

## Paquete y validación manual

Ventana final92398c300f11aa94ed5830d1b04fed48/paquetec853add4f1f49e62078bba6011d27ced: preflight PASS, activación propia expresamente aprobada, consumida y PASS/committed a23:24:38UTC. Se comprobaron seis assets,1021 fuentes, prueba v4,12 respaldos originales y12 copias compatibles. Tres observaciones AppDomain cero bajo mantenimiento propio y tres GET públicos HTTP200 después de retirarlo. Identidad/ACL de ICWork conservadas; sin mantenimiento residual, reinicio del pool, SQL operativo o autenticación. Comprobación independiente23:24:59UTC PASS. Los paquetes preparatorios4896de2e y sus versiones previas no se activaron y quedan invalidados por el nuevo snapshot. No se reutilizan ventanas de lectura o despliegue consumidas.

Tras la instalación verificada: Ctrl+F5, abrir Importar carpetas/consultar lote76, pulsar Verificar y cerrar lote y confirmar. Esperar el resultado, que puede tardar varios minutos. Si hay una respuesta ambigua, usar Consultar resultado del cierre. COMPLETADO sólo se muestra con confirmación del servidor y reconsulta concordante. Una denegación debe conservar el lote y permitir revisar el código/recurso indicado.

No se ha ejecutado el cierre76 ni autenticación de aplicación desde herramientas. Completas16.1–16.6, progreso72/78. Continúan las cinco tareas previas de aceptación real y16.7 para el cierre/E2E real. La implementación y su instalación no certifican esos resultados.
