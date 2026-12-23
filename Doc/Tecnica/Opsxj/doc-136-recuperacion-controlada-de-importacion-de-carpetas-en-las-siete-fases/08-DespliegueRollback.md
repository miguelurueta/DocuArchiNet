# DOC-136 — Despliegue y rollback

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Condiciones de actualización

La entrega requiere un paquete de servidor/cliente compatible y prueba de inclusión de nuevos archivos en el proyecto. El control de reclamación de recepción debe estar activo en todos los receptores cooperantes antes de autorizar cierres negativos; las solicitudes antiguas deben drenarse y el protocolo debe quedar identificable en auditoría. No se usa una espera arbitraria como prueba de drenaje. El permiso de despliegue no forma parte de esta planificación.

## Reversión sin pérdida de evidencia

La reversión no borra filas, no elimina originales ni reinicia estados para volver a importar. Se preservan auditorías y referencias de intentos nuevos. Un runtime anterior que no entiende el protocolo no puede procesar sus reclamaciones; debe mantenerse su consulta y diagnóstico o detenerse esa operación de forma explícita. Las superficies globales y ClassAlmacenamiento.vb conservan sus hashes. No se ejecutó despliegue ni rollback en el entorno real.

## Alcance del bloque de diagnóstico

El bloque verificado solo incorpora el archivo VB de diagnóstico al Compile del proyecto y el catálogo aditivo del cliente. No incluye DDL ni nuevas acciones de recuperación. La compilación y pruebas se hicieron con salida temporal; no se copió a producción ni a bin local. El runtime decidirá la ubicación del JSONL con Server.MapPath(~/). El usuario de IIS necesita escritura en esa carpeta privada; si no está disponible se registra el estado interno NO_DISPONIBLE sin conceder reintentos. No se cambian permisos automáticamente.

Los archivos de diagnóstico son evidencia de soporte; no son backups y no se usan para inferir ausencia de documentos. El límite de 256 KiB corresponde a cada operación, sin retención automática. Su mantenimiento debe conservar la evidencia requerida y realizarse fuera de las transacciones de importación.

## Alcance del bloque de recepción protegida

Se agregan al Compile el modelo/puertos de recepción protegida, la exclusión de staging y la capacidad del repositorio que comprueba la reclamación. La aplicación productiva construida con esas piezas genera reservas WEB_R1_ y conserva la guardia durante la confirmación. El cliente solo amplía el catálogo del punto de diagnóstico; no se agregaron endpoints ni controles de recuperación.

Los intentos WEB_ anteriores no pasan a ser cooperantes por su edad ni por no encontrar un temporal. Antes de habilitar cierres negativos deberá acreditarse el protocolo y drenarse cualquier receptor anterior conforme al diseño. Este bloque no habilita esos cierres y no se desplegó. Los datos se conservan y no hay DDL, limpieza de intentos ni reinicio de estados.

## Alcance del backend de recuperación

Se incluyen en Compile el repositorio y el parcial ASMX de recuperación. La interfaz HTTP conserva el marco, sesión y CSRF existentes; no se cambian Web.config, conexiones globales, tablas ni la función compartida de almacenamiento. La compilación continúa en una salida aislada y el binario activo conserva su hash.

La integración SQL y la UI deben completarse antes de considerar aceptado o desplegar este bloque. Se requiere el mismo paquete de servidor y cliente; una recuperación incierta se resuelve por clave y no borrando filas. Los intentos anteriores sin protocolo mantienen resolución asistida. El código de cierre existe, pero no se ejecutó sobre datos reales.

## Paquete de pantalla de recepción

Desplegar de forma conjunta el binario compilado de DOC-136, los tres parciales/servicios de recepción y los recursos de ImportacionCarpetas con sus referencias versionadas en WebFormProducionDocumental.aspx. La DLL activa y Web.config permanecen intactos durante la validación local. El nuevo cliente comprueba recuperacionRecepcionVersion antes de ofrecer o invocar las operaciones nuevas; un servidor anterior no las recibe. Si hay una recuperación sin respuesta al retirar la versión, se conserva su referencia y se solicita diagnóstico, sin borrar filas ni repetir efectos.

No se acredita todavía preparación para producción: faltan SQL aislado, E2E autorizada y las demás fases del cambio. La actualización de código permanece local y no se ha enviado al remoto.

## Contrato de confirmación

El binario y los scripts principal/vista versionados para confirmación deben publicarse juntos al aprobar el paquete completo. La respuesta es aditiva para clientes anteriores. El nuevo cliente exige decisionVersion=1 y una acción coherente antes de ofrecer una salida negativa; una versión anterior sólo conserva consulta/diagnóstico. No hay cambios de esquema ni índices. Todavía no se publicó ningún recurso ni se modificó la DLL activa.

## Estado de la revisión manual

Se generó el candidato de recepción/confirmación con manifiesto verificable. No se ejecutó un despliegue por parte del agente: la DLL del sitio local se encontró ya actualizada y se preservó. La consulta de disponibilidad fue anónima y no alteró datos. No se detuvo ni reinició DefaultAppPool, que está compartido con otras aplicaciones. El monitor de solicitudes de IIS no está instalado; no se usa una espera arbitraria para afirmar drenaje ni se hace una instalación por ese mecanismo.

El usuario puede revisar la interfaz con su sesión local. Esta disponibilidad no habilita cierres negativos históricos sin protocolo ni implica aceptación de las fases 8–11. La E2E de 12.3 queda para después de la prueba manual. El candidato no incluye configuración, SQL de instalación productiva, datos, credenciales, controles compartidos ni ClassAlmacenamiento.vb.

## Candidato ampliado de creación, índices y V2 — 2026-12-22

La compilación aislada doc136-build-retorno incorpora los bloques 8–10 y preserva cierre/continuidad del bloque 11. Los tres activos JavaScript de ImportacionCarpetas están versionados en WebFormProducionDocumental.aspx como doc136-retorno-20261222-1. Publicar binario y activos del mismo candidato; un contrato anterior de consulta V2 no habilita confirmación positiva nueva.

El avance actual no sustituye bin/GestionDocumental-Docuarchi.net.dll, no reinicia IIS ni modifica Web.config o ClassAlmacenamiento.vb. No hay DDL nuevo de producción. El paquete anterior de recepción/confirmación no contiene estas ampliaciones. La revisión manual de las acciones nuevas y E2E posterior se conservan como pasos separados; no usar el lote histórico para acreditar recuperación nueva.

Ante reversión, conservar referencias DOC136_DOCUMENTO_, DOC136_VALORES_, DOC136_RECEPCION_ y auditoría. Si el servidor retirado no puede consultar una recuperación, conservar el caso para diagnóstico; no borrar filas ni repetir almacenamiento. Este procedimiento documentado no acredita todavía el ensayo de actualización/reversión 12.6 ni la matriz SQL 12.1.

## Paquete manual verificado del avance

package-doc136-recuperacion.cjs incorpora catorce entradas Compile y requiere --assembly, --sql-proof (15 casos), --values-sql-proof (6 casos) y --out nuevo. Genera manifiesto versión 2 y verifica hashes de los siete archivos y de ambos registros SQL. El candidato del commit cffad0c3 está en C:\Users\maum_\source\repos\.tmp\doc136-manual-candidate-retorno; MANUAL.md describe los pasos de revisión. --verify <directorio> solo valida el artefacto. No instala ni cambia el sitio o sus conexiones. El commit documental posterior no altera el código compilado de ese candidato.

## Decisión de alcance — 2026-12-23

El usuario aclara que los intentos anteriores de importación de carpetas corresponden a pruebas y que no existe una necesidad de recuperar importaciones históricas de producción en este cambio. Por esa razón se cancela, en lugar de aplazar, la ampliación de resolución asistida histórica 5.8–5.21. Sus catorce tareas se conservan como decisiones canceladas, fuera del listado ejecutable y de los criterios de cierre de DOC-136; no se marcan como implementadas.

La recuperación del flujo actual y sus validaciones se mantienen. También se conservan los diagnósticos, las comprobaciones que rechazan evidencia insuficiente y las pruebas ya ejecutadas. La decisión no elimina lotes, intentos, archivos ni auditoría, y no cambia código de producto. La matriz SQL integral, E2E autenticada y validación de despliegue/cierre pendientes se refieren al alcance vigente, sin exigir un cierre de intentos históricos.

Seguimiento vigente: 60 tareas ejecutables, 56 completadas y cuatro pendientes (12.1, 12.3, 12.6 y 12.7). Las catorce tareas canceladas no se cuentan como completadas ni bloquean el cierre. Los recuentos y referencias a aplazamiento del 22 de diciembre son evidencia de la decisión anterior, sustituida por esta aclaración. No se han ejecutado nuevas pruebas de producto ni actuaciones en producción en esta actualización documental.

## Ensayo offline acreditado — tarea 12.6, 2026-12-23

Comando reproducible: node tools/e2e/scripts/rehearse-doc136-package.cjs --candidate=<paquete verificado> --return-assembly=<DLL de retorno aislada> --return-commit=<commit de sus assets>. El único destino ejecutable es una carpeta nueva .tmp/doc136-rollback-* generada por el propio ensayo. El manifiesto rechaza efectos reales y rutas externas. No se ejecuta instalación IIS, SQL, HTTP o login.

Antes de activar archivos, el arnés Framework carga ambos binarios y valida el puerto de fencing R1 y sus rechazos, además de los registros de recepción, valores, V2/PREPARADO y cierre. El resultado se vincula a los SHA-256 exactos de ambos DLL. Un retorno que carece de esos lectores/guardias no se cualifica para el ensayo; no se sustituye por una declaración manual de compatibilidad.

El guardián independiente solo arma la activación después de verificar dos copias de los siete archivos de retorno. El proceso propietario termina deliberadamente tras observar el candidato activo en la carpeta aislada; el guardián repone los siete y verifica bytes. El ensayo aprobado en .tmp/doc136-rollback-RPLpMu conserva el JSON sintético de evidencia y comprueba los archivos del sitio principal y cinco superficies protegidas antes/después. Los datos de usuario no se copian ni modifican. Cuatro pruebas negativas del arnés pasan.

Límite de aceptación: este ensayo de archivos y lectores no demuestra drenaje de peticiones de IIS ni autoriza reemplazar el binario activo. Cualquier instalación real sigue la autorización del ambiente y conserva los protocolos acreditados; no volver a un receptor sin comprobación de reclamación ni borrar intentos para habilitar reejecución. La E2E 12.3 sigue pendiente después de la revisión manual del usuario.

El empaquetador vigente genera manifiesto versión 3 y requiere también --matrix-sql-proof=<registro de 19 casos>. Incluye hashes de los tres registros SQL y declara su nivel de prueba; --verify conserva compatibilidad con los paquetes anteriores sin convertir su evidencia en la nueva. Generar un directorio nuevo; los candidatos previos no se sobrescriben.

## Candidato final de validación local — 2026-12-23

Compilación completa aprobada con salida aislada doc136-build-validacion. El paquete versión 3 C:/Users/maum_/source/repos/.tmp/doc136-manual-candidate-validacion fue generado desde 5c3a1f2f923cc320787705ff1d3a671ff0c7ed5f y pasó PACKAGE_VERIFIED: siete archivos, catorce entradas Compile y hashes de los tres registros SQL (15/6/19 casos). SHA-256 de la DLL: 400ad24f40a7414b7c3355b2fbb2f4cecc031c44f8f6570dfcb62cc95bb79a57.

Se repitió el ensayo con ese binario exacto: PASS_OFFLINE_PACKAGE_REHEARSAL en .tmp/doc136-rollback-P0wzon, con lectores de ambos DLL, guardián independiente, siete archivos restaurados, evidencia conservada y sitio activo intacto. El retorno sigue siendo dd92ac3a0ecb62b465b024cddd6c08b78ea2e31879b268d65f7e6fa4dd9de2e6 y sus assets c5ff238d. No hubo instalación IIS, HTTP, conexión SQL de la aplicación o E2E autenticada.

La validación OpenSpec estricta, las 15 comprobaciones de refinement y las 84 documentales pasaron; cinco fuentes protegidas mantienen sus hashes. 12.3 y 12.7 siguen abiertas. La solicitud de ambiente y usuario para la E2E está pendiente de respuesta; no se interpreta el tiempo transcurrido como autorización. La prueba manual debe preceder a esa E2E según lo solicitado por el usuario.

## Contexto E2E localizado en el repositorio — 2026-12-23

Ante la indicación del usuario de buscar los datos en el repositorio, se localizaron el sitio https://localhost/GestionDocumental-Docuarchi.net/, módulo GESTOR, cuenta LUZ.AGUILERA, usuario 141, empresa 2 y nivel 7. La identidad figura en Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc117-alm01-autorizacion-propuesta-20261105.json; el nivel, módulo y URL están en tools/e2e/profiles/doc111-importacion-carpetas-lote.runtime.json. Son referencias de configuración e identidad; la propuesta histórica no se reutiliza como autorización vigente ni acredita los permisos actuales. Las cuentas de consulta de gabinetes de DOC-135 corresponden a otro escenario.

La comprobación existente run-doc111-importacion-carpetas.cjs --profile tools/e2e/profiles/doc111-importacion-carpetas-lote.runtime.json --scenario LOTE --check devuelve DOC111_CHECK=PASS; REAL_EXECUTION=false. Valida perfil y fixture, sin login, SQL o importación. La comprobación HTTPS anónima devuelve HTTP 200 en la raíz local, con validación normal del certificado; no se habilita la excepción TLS del perfil histórico. Estas comprobaciones no acreditan una E2E autenticada.

La DLL activa tiene SHA-256 453977088704b4723ce02ea7525a4ef7c4aff118cc80e68a0ff570f2fae209ad. La inspección de tipos GestionDocumental_Docuarchi.net.WebServiceImportacionCarpetas y GestionDocumental_Docuarchi.net.ConsultaRecuperacionDocumentoImportacionResultado confirma que no contiene ConsultarRecuperacionCreacion, ReevaluarValoresArchivo, capacidadVersion ni confirmacionDisponible. Por ello el sitio disponible no permite acreditar las ampliaciones de DOC-136. No se reemplaza esa DLL ni se modifica el sitio durante este diagnóstico.

El candidato final mantiene PACKAGE_VERIFIED, siete archivos y DLL 400ad24f40a7414b7c3355b2fbb2f4cecc031c44f8f6570dfcb62cc95bb79a57. El paso siguiente es disponer de ese conjunto compatible en el ambiente de prueba, realizar la revisión manual solicitada y ejecutar una ventana nueva con recursos descartables. No se reutilizan lotes, nombres ni concesiones consumidas de DOC-111/DOC-133. El conductor compartido captura las credenciales por consola privada; no se buscan ni copian secretos en el repositorio. No se ejecutó importación, no se modificaron lotes 85/86 y 12.3/12.7 siguen abiertas: 58 de 60 tareas ejecutables completas.

## Actualización local autorizada y comprobada — 2026-12-23

El usuario solicita «actualiza» después de aclarar la diferencia entre código fuente y DLL activa. Se instaló el candidato verificado únicamente en Default Web Site/GestionDocumental-Docuarchi.net, cuyo directorio físico es este repositorio. Los seis activos de cliente ya coincidían con el paquete; se sustituyó solo bin/GestionDocumental-Docuarchi.net.dll. Su SHA-256 activo es ahora 400ad24f40a7414b7c3355b2fbb2f4cecc031c44f8f6570dfcb62cc95bb79a57. Las cinco superficies fuente protegidas mantienen sus hashes; no hubo SQL ni cambios de configuración, staging o datos de importación.

La pausa fue exclusiva de la aplicación mediante app_offline.htm propio. El proveedor IIS WMI de AppDomain estaba disponible en esta ejecución; acreditó tres observaciones consecutivas sin dominios de esa aplicación antes de reemplazar el archivo. No se detuvo ni reinició DefaultAppPool. Se conservó una copia local de retorno y se retiró la pausa al finalizar. Un primer intento de sustitución falló antes de cambiar el binario por la conversión de null de PowerShell; se verificó DLL anterior intacta y pausa retirada antes de corregir esa llamada y completar la actualización.

Verificación posterior: siete archivos activos coinciden con el paquete, página raíz HTTP 200, propiedades capacidadVersion/confirmacionDisponible y métodos ConsultarRecuperacionCreacion/ReevaluarValoresArchivo presentes en la DLL. Las solicitudes JSON anónimas con solicitud null a ConsultarRecuperacionCreacion y ConsultarReevaluacionValoresArchivo devolvieron HTTP 401/código SESION_REQUERIDA, alcanzando el control de sesión sin operaciones de negocio. No se inició sesión ni se ejecutaron importaciones. La consulta SOAP WSDL falló al serializar el Dictionary de EnsayarReglas/EjemploPerfilImportacion, presente también en la DLL anterior; no se modifica ese contrato ni se usa WSDL como prueba del transporte JSON de la interfaz.

Evidencia local excluida: C:/Users/maum_/source/repos/.tmp/doc136-local-update-46650dc895a846b4a9bc11a9f1f3e9f3/result.json y http-check.json. El sitio local queda disponible para la revisión manual solicitada, previa a E2E. Esta actualización no acredita 12.3 ni cierra 12.7: se conservan 58/60 tareas completas. No se intervienen lotes 85/86 ni se publica a producción o remoto. La DLL de ejecución está excluida de Git; la entrega fuente ya está registrada en la rama local.

## Prueba manual y ventana del lote 87 — 2026-12-23

Se revisaron las imágenes de Grabación 2026-12-23 072022-prueba-manual.mp4, duración 163,3 segundos. La grabación muestra LUZ.AGUILERA en el sitio local, destino PRUEBA-IMPORT y perfil de órdenes de reparación versión 3. A 1:31 se muestran una carpeta lista, 1047 PDF y cero incidencias de revisión; a 1:40 el lote 87 está RECIBIENDO. A 2:39 se ven seis documentos guardados y el séptimo en proceso. No se observa un error en los momentos inspeccionados; el video termina antes del cierre y no acredita interrupción/recuperación ni el total importado. No se inspeccionó audio ni se verificó SQL mediante ese video.

El usuario propone pausar ese lote para pruebas y después confirma «ya lo pause». Autoriza con ello consulta y reanudación sobre su lote de pruebas existente; no se reutiliza una concesión histórica. Se prepara un adaptador acotado al lote 87, actor 141/empresa 2/nivel 7 y 1047 archivos. Reutiliza openSession/createDriver/createSelectControls de DOC-111, createBudget de DOC-131, el puente SELECT ODBC y la consola privada compartida. No modifica producto, conexiones ni almacenamiento.

El escenario verifica pausa y ausencia de intentos activos/inciertos mediante SQL antes de mutar; consulta y reapertura no deben cambiar el estado. Permite como máximo una llamada ReanudarLote y una SolicitarDetencion, con lectura durable entre ambas y al terminar. Descarta controladamente el acuse exitoso del adaptador; no simula un corte de red. Compara archivos, intentos, identidades de raíces y documentos confirmados y exige los dos eventos de auditoría. Admite cambios de estado/revisión de raíz propios del control del lote; exige que archivos e intentos permanezcan iguales. No permite AvanzarLote, recepción, almacenamiento, creación o recuperación documental. La prueba comprueba control de pausa y reanudación, sin acreditar ejecución del escritor ni recuperación integral en siete fases.

Seis pruebas locales del adaptador aprobadas: ámbito/identidad/vigencia, bloqueo de operaciones ajenas/replay, recurso incierto/duplicados, recorrido con consulta durable y variaciones legítimas de revisión, cambio documental y fallo de lectura después del envío sin retry. No equivalen a E2E autenticada. El conductor tools/e2e/scripts/run-doc136-recuperacion.cjs soporta --prepare, --check <scope.json> y --execute <scope.json>; el alcance exige una ventana nueva, caduca en una hora y la ejecución reclama esa ventana una sola vez después de capturar credenciales efímeras.

Durante el preflight se encontró una recompilación externa del sitio a las 12:16:04 UTC: DLL d2d7367dda3d87616ddcb22c97b6fc4647c430149fb96d00d7abca2fed1518e0. Conserva los métodos nuevos y no se reemplazó. La primera preparación rechazó el hash distinto antes de conectar o reclamar ventana. La siguiente ventana se fija al runtime observado y rechaza cambios posteriores. Playwright sin confianza de Windows rechazó el certificado local; con node --use-system-ca devuelve HTTP 200 conservando ignoreHttpsErrors=false. No se habilita una excepción TLS.

Corte de preparación a las 12:43:33 UTC: ventana f4fe2a05e0b51589ebd4d1fa70607a5b, CHECK_PASS_NO_CONNECTION, consola privada abierta, todavía sin claim ni resultado al verificarla. Presupuesto de ejecución: una sesión, 900 solicitudes HTTP y 40 SELECT instrumentados, 15 minutos; adicionalmente un SELECT de preflight antes de login. Contraseñas solo en memoria de la consola, nunca en perfil, chat o evidencia. No se afirma pausa efectiva del servidor ni éxito real hasta disponer del resultado. El adaptador dejará el lote DETENIDO si concluye; si una respuesta o consulta no se confirma, detiene la prueba sin reintentos ni reparación automática. 12.3/12.7 continúan abiertas.

## Contexto real del lote 87 y pausa del navegador — 2026-12-23

La ventana f4fe2a05e0b51589ebd4d1fa70607a5b terminó STOPPED/DOC136_PAUSE_LOT_OWNER_CHANGED antes de cualquier comando de control: una sesión autenticada, 241 HTTP y cinco SELECT instrumentados, más el SELECT previo al login. No hubo subida, almacenamiento, reanudación o detención; se liberaron las credenciales. Se conserva la ventana consumida y su resultado. El rechazo correspondía a una expectativa incorrecta del adaptador: se había trasladado el nivel 7 del perfil antiguo al lote manual.

Se efectuó un diagnóstico SELECT separado mediante las funciones del resolvedor local existente, con su comprobación de destino y sin fabricar sesión de aplicación ni mostrar credenciales: un SELECT de catálogo y uno parametrizado del lote 87. A las 12:47:55 UTC confirma actor 141, empresa 2 y nivel 223, estado EN_CURSO, revisión 490 y detencion_solicitada=0. El diagnóstico queda en context-diagnostic.json de la ventana consumida. No acredita un cambio posterior ni reemplaza los controles de la E2E.

El código explica la diferencia: ImportacionCarpetas.js, acción pausar-importacion, llama al método pausar del coordinador del navegador. Ese método impide la siguiente operación después de terminar la actual; no llama a SolicitarDetencion. La pausa persistida del lote es una operación distinta. Por tanto, la confirmación del usuario de haber pausado no implica estado SQL DETENIDO. No es evidencia de una regresión de la DLL nueva.

Se corrige únicamente el arnés: nivel 223 fijo del lote autorizado, sin cambiar producto. Si la señal inicial del servidor está levantada, ejecuta SolicitarDetencion y después ReanudarLote una vez; si ya está DETENIDO, usa el orden contrario. En ambos casos conserva la señal inicial al finalizar, con documentos, archivos e intentos iguales y dos eventos nuevos esperados. EN_CURSO al terminar no inicia coordinación del navegador ni escritor. El acuse descartado se recupera por lectura durable, sin replay; no se afirma un corte de red real.

Siete pruebas locales del adaptador aprobadas, incluida la pausa local con servidor EN_CURSO. La nueva ventana cbb3a2f74f54cec6f868478f4d4a134c pasa CHECK_PASS_NO_CONNECTION y se abre su consola privada a las 12:50:42 UTC con el runtime d2d7367d fijado. La primera ventana no se relanza y sus credenciales no se recuperan. El resultado de la nueva corrida permanece pendiente en este corte; no se declara E2E integral aprobada y 12.3/12.7 continúan abiertas.

## Resultado real del control del lote 87 — 2026-12-23

La ventana cbb3a2f74f54cec6f868478f4d4a134c terminó STOPPED/DOC136_PAUSE_CONTROL_AUDIT_INVALID después de aplicar una sola SolicitarDetencion. La lectura confirmó 54 documentos guardados y conservación de archivos/intentos; el rechazo ocurrió al esperar un solo evento, cuando el código productivo registra además CONSOLIDAR_ESTADO/LOTE_DETENIDO. Se conserva el fallo del arnés, no se presenta como fallo de importación. La lectura independiente confirmó DETENIDO, revisión 492 y eventos 202219/202220. No se ejecutó ReanudarLote en esa ventana: 340 HTTP, 15 SELECT instrumentados y una sesión, más su SELECT de preflight. Las credenciales se liberaron.

Se ajustó solo el arnés al evento adicional legítimo y se añadió una continuación vinculada por hashes a resultado, claim, scope, progreso y diagnóstico de esa ventana consumida. No permite repetir SolicitarDetencion. Exige actor 141/empresa 2/nivel 223, lote 87 DETENIDO/revisión 492 y runtime fijado. Nueve pruebas locales pasan: además de los controles anteriores, cubren el evento de consolidación, la continuación con una sola reanudación y el rechazo de auditoría documental ajena.

La continuación 6b3f488691967b2656b2178bc43f2afc termina PASS_PAUSED_LOT_CONTROL a las 13:03:04 UTC: login real, una ReanudarLote, cero pausas adicionales, cero subidas y cero invocaciones de almacenamiento. Consulta durable tras descartar el acuse en el adaptador, consulta/reapertura inicial y final aprobadas. Conserva los mismos 54 IDs de documentos, archivos, intentos e identidades de raíces. Se permiten únicamente las variaciones de estado/revisión de raíz que produce el control del lote. Registra un solo evento nuevo de reanudación y deja el servidor EN_CURSO, sin iniciar la coordinación de archivos del navegador. Contadores de esta ventana: 439 HTTP, 20 SELECT instrumentados y una sesión, más un SELECT de preflight. Contextos cerrados y secretos liberados.

Comprobación independiente posterior PASS_INDEPENDENT_READ_ONLY_POSTFLIGHT a las 13:03:48 UTC mediante un SELECT de catálogo y tres del lote: 1047 archivos, 54 documentos completados con IDs únicos, ningún intento activo de archivo, servidor EN_CURSO/revisión 493/detencion_solicitada=0. La huella de los 54 IDs coincide con la E2E: cc8803d8d2c28d5c8438886d1a03c672f6b9c5e7a976bd1b7c855a65eb84954e. Últimos eventos 202219 SOLICITAR_DETENCION, 202220 CONSOLIDAR_ESTADO y 202221 REANUDAR_LOTE. La comprobación no modifica datos ni verifica contenido físico o índices DA.

En las tres ventanas se efectuaron en total una pausa persistida y una reanudación; no se repiten las ventanas fallidas ni se alteran sus artefactos. Total 1020 HTTP/40 SELECT instrumentados/3 sesiones, tres SELECT de preflight y nueve SELECT de diagnósticos independientes, con sus límites separados. Evidencia excluida: doc136-lot87-control-summary.json en el scratch del agente y carpetas de las tres ventanas; incluye hashes de fuentes y artefactos, nunca cuerpos HTTP o credenciales. El lote conserva 993 documentos pendientes y no se inicia su importación por esta prueba.

Alcance: control autenticado de pausa/reanudación y conservación de identidades aprobado. El acuse se descarta en el adaptador después de una respuesta real; no se simula un corte físico de red. No se ejecutó el escritor, no se acredita recuperación autenticada en las siete fases y no se completan 12.3/12.7: 58/60 tareas. El código de la aplicación y la DLL recompilada por el usuario permanecen intactos durante estas pruebas; los cambios versionados son únicamente arnés, pruebas y documentación.
