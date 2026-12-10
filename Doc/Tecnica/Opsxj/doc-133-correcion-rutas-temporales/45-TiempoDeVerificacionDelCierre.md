# DOC-133: tiempo de verificación del cierre

Fecha:2026-12-10. Estado: **LOCAL_CLOSURE_SHARED_READS_INSTALLED_VERIFIED**. Activación propia finalizada23:51:52UTC, seguida de comprobación independiente.72/78 tareas; seis de aceptación real siguen abiertas.

## Evidencia y causa

El usuario obtuvo CIERRE_TIEMPO_AGOTADO en lote76, raíz99, última referencia9900:305 documentos verificados de994. Ese código expresa el presupuesto global de300segundos. No identifica una discrepancia del PDF9900. En esa ruta se devuelve antes del primer CAS de cierre y no se registra la resolución; la evidencia es el mensaje manual y el recorrido del código, no una nueva consulta de estado en MySQL.

La primera versión repetía consultas del mismo catálogo/esquema por documento. LeerCapacidadRevision emite12 consultas en su matriz habitual: identidad de orígenes, ocho tablas base y columnas de los nombres. PrepararDatosAlmacenamiento repite además catálogo y autoridad; los métodos de revisión usan LeerSinCache y llegan al mismo delegado transaccional. Cada entrada a ese delegado llamaba a vigencia, que consultaba CONNECTION_ID de la guarda de rutas otra vez. También la revalidación final de cada PDF repetía ese heartbeat. El archivo mencionado refleja el punto de interrupción del recorrido.

## Corrección

LecturasCierreLoteImportacion vive exclusivamente dentro de una transacción SERIALIZABLE. Reutiliza SQL/parámetros idénticos de consultas compartidas y devuelve copias de sus DataTable, con un máximo de512 entradas. No reutiliza lecturas con FOR UPDATE/LOCK IN SHARE MODE ni parámetros de documento, inventario, archivo, intento o lote. La autoridad/origen se comprueba antes de pasar al lector. Los resultados no se comparten entre solicitudes, usuarios o transacciones.

Cada documento sigue preparando/validando sus valores y consultando su incorporación e inventario. Cada PDF se abre y verifica por bytes/cabecera/SHA256, con todas sus guardas conservadas hasta después del commit/rollback. Antes del CAS se vuelven a leer las consultas compartidas y se compara esquema, tipos, filas y NULL contra su observación inicial; cualquier diferencia aborta. La protección de datos se mantiene por la misma transacción y la guarda READ de SYSTEM1RUT.

MantenerVigencia consulta la sesión de rutas como máximo una vez cada250ms. Validar mantiene su lectura forzada y se ejecuta en las dos revalidaciones de persistencia, antes y después de los CAS, mientras sigue adquirida la guarda. La consulta de ubicación sigue validando su protección. No cambian timeout300, ScriptTimeout360, transporte390, locks de control, formato de auditoría, idempotencia ni lector de cinco protocolos. No se conservan aprobaciones parciales ni se omiten archivos para poder cerrar.

La interfaz muestra el agotamiento como una verificación incompleta del lote e identifica la última referencia en revisión. Se evita recomendar corregir un archivo sólo por ser el último atendido. Los demás rechazos conservan su diagnóstico por recurso.

## Verificación

Suite nativa completa PASS, incluidos29 casos de cierre. Cinco casos nuevos comprueban reutilización/revalidación compartida, exclusión de recursos/locks, aislamiento de copias y solicitudes, cambios de NULL y heartbeat con comprobación final forzada. La matriz utiliza el comparador de capacidad de producto994 veces y pasa de11928 consultas compartidas a22, incluidas11 relecturas finales. Cada valor se sigue validando: un nombre con control se rechaza aunque los metadatos estén disponibles. Cambiar longitud o NULL en la relectura da conflicto. Los conteos son de SQL doblado; no son una medición del tiempo real de MySQL o de994PDF.

124 regresiones de cliente/API/alcance PASS, cero fallos/omisiones. Se añade el caso literal305/994/9900: mensaje global de tiempo y conservación de994 documentos COMPLETADO en el fixture, sin efectos adicionales. Servicios simulados; no E2E autenticada.

Build aislado0errores/309advertencias; runtime activo preservado durante la construcción.1022 inputs compilados ligados a candidato y retorno. Candidato `adbae67196ee032aa042a08604fe0e8f0ba0f1ad900d3c339500d577babd41e7`; retorno compatible `e704fe82b200f7666fe671e52ff18da50d8252212c1541e0fd28b26f01ad9d66`. Prueba v4 de cinco lectores PASS en ambos binarios. El retorno conserva lectura de auditoría/consulta y deshabilita la mutación de cierre.

## Instalación y prueba manual

Ventana propia278ad113fcb0aa7de6dc6c73c61d0bba/paquete28661cd143cdc536f0b0b3c2142030d0: preflight PASS y activación propia expresamente aprobada, consumida y PASS/committed a23:51:52UTC. Se verificaron seis assets,1022 fuentes compiladas,12 respaldos originales y12 copias compatibles. Tres observaciones AppDomain cero bajo mantenimiento propio y tres GET públicos HTTP200 después de retirarlo. Identidad/ACL de ICWork conservadas, sin reinicio del pool. Comprobación independiente de hashes/fuentes/respaldos PASS. Cero SQL de negocio, bloqueo de rutas, autenticación o cierre76 desde la instalación. No se reutiliza92398c30.

Después de instalar y comprobar: Ctrl+F5, consultar lote76 y solicitar Verificar y cerrar lote. Se debe acreditar el resultado real de la comprobación completa. El mensaje anterior no representa una continuación durable desde305: se vuelve a verificar el lote completo conservando los994 documentos almacenados. Si se pierde el acuse, usar Consultar resultado del cierre. La suite local y la instalación no se presentan como aceptación de16.7 ni cierran las cinco tareas reales anteriores.
