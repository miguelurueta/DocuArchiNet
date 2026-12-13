# DOC-133: reparación con retorno observado incierto

Nota posterior: el corte38 corrige la carga de ubicación física de esta implementación y verifica el PDF real desde la dirección nativa del gabinete. [Corrección vigente e instalación](38-UbicacionNativaDelDocumento.md). La instalación y las pruebas siguientes conservan su carácter histórico.

Fecha:2026-12-10. **LOCAL_UNCERTAIN_RETURN_FIX_INSTALLED_VERIFIED**. Activación finalizada14:00:47UTC, verificación independiente14:01:32UTC. No se ejecutó reparación ni se afirma resuelto11455.

## Evidencia real y límite de la lectura

La grabación `Grabación 2026-12-09 195702--.mp4` muestra una revisión completa con una diferencia en el nombre del índice y un rechazo CONFLICTO_REVISION al comprobar reparación. El código anterior usa ese mismo rechazo para condiciones estructurales del retorno, aunque el estado no haya cambiado.

Ventana nueva de lectura `a96b1c739b92ccefae359836349824a3`, concluida2026-12-10T13:42:36UTC: seis SELECT, dos recorridos iguales, cero HTTP/sesiones de aplicación/mutaciones, credenciales liberadas. LOCAL141/2/223,76/99/9678/19093. LotePENDIENTE_VERIFICACION, revisión5491, pausado; raízINCIERTO/revisión4 sin intento activo; archivoRECIBIDO/INCIERTO/revisión6, intento19093,967655 bytes previstos/recibidos. IntentoINCIERTO/ALMACENAR/WEB_DOCUMENTO, sin fin y con claim. Resultados del archivo/intento idénticos. Cinco eventos V2,123442–123446; existen los sellos de lote/archivo.

Otra ventana expresamente autorizada `00cda3cda0a542a6eee58f5a5edf86f7`, concluida13:49:45UTC: otros seis SELECT, dos recorridos iguales, cero HTTP/login/mutaciones y credenciales liberadas. Los contenidos privados se compararon sólo en memoria con el codec V2 y las funciones de huella nativos de la DLL candidata; se conservaron únicamente16 booleanos. Quince coinciden: diario nativo, resultado canónico, solicitud/contexto/snapshot, expediente/gabinete, recepción/valores/original y orden de revisiones; sin overlays. Falla únicamente `returnReferences`, predicado que agrupaba estado CONFIRMADO e igualdad de documento/inventario. Ese booleano no separa sus tres comparaciones: no afirmar a partir de él un cambio concreto de IDs o un estado exacto del retorno leído. No acredita catálogo/PDF completos ni capacidad operativa.

## Defecto reproducido y corrección

El productor V2 admite un retorno INCIERTO con referencias; antes de persistir su resultado exige los mismos IDs. El clasificador y la exclusión NTFS de continuidad exigen un retorno CONFIRMADO. La reparación reutilizaba ambos y rechazaba ese retorno incierto antes de verificar el documento existente. La fixture anterior sólo cubría retornoCONFIRMADO con resultado posteriorINCIERTO, por lo que no detectaba el defecto.

Una fixture nueva genera INCIERTO mediante ConRetorno y los checkpoints nativos OBSERVAR/RESULTADO. Reproduce el rechazo antes de corregir. La reparación usa ahora puertos especializados con núcleo compartido: permite CONFIRMADO o INCIERTO únicamente con IDs positivos iguales al resultado; conserva diario, contexto, revisión, claim, proyecciones, catálogo, PDF original, exclusión NTFS y CAS/transacción. La continuidad mantiene el contrato previo. La reparación no reescribe el retorno histórico, no llama al escritor ni reanuda el lote.

Los rechazos estructurales tienen16 códigos públicos cerrados distintos del conflicto de revisión actual. Inventario/gabinete/índice no únicos se distinguen. El cliente invalida la comprobación rechazada hasta actualizar y revisar nuevamente; mantiene los valores visibles. Las frases públicas VB/JS no exponen excepciones, SQL o rutas privadas. La página versiona API/controlador/vista para obtenerlos de nuevo.

## Verificación local y paquete

- 17 casos nativos PASS: retorno incierto con referencias; IDs ausentes/distintos denegados; evento histórico intacto; mismos IDs/PDF y cero writer; cancelación/acuse/replay; dieciséis variantes de puntos de rollback (ocho por tipo de retorno), PDF faltante/cambiado/transformado en ambos, carrera/revocación y rechazos tipados con continuidad legacy conservada.
- 81 regresiones PASS, cero omisiones: harness .NET completo y suites DOC133/API/revisión/restauración/continuidad/recuperación, despliegue, DOC120/fidelidad/salida y DOC131.
- Build completo aislado:0 errores/309 advertencias. DLL candidata `e429d462a863baa9706b59d1b86cb0f23833353e4693259724f9ff58a2642db0`. Runtime DLL/PDB/config conservados durante compilación.
- Retorno compatible nuevo `e6e29e5449aa97a82334123346a5c03464a23de03563255ab76be3fc01bf34f1`. Lectores v3 acreditados en ambas DLL para los cuatro protocolos; rechazan versión desconocida. El respaldo7ac4... se usó sólo como fixture negativa de lector, no como retorno autorizado.
- Paquete `014044259939881b3e021bcbd81612cb`, ventana nueva `e760a251bd33f7560e15853c970e9684`: seis assets/1015 inputs, STRICT_A y --check PASS, ICWork existente/ACL verificada. Observado8b1ffad8... conservado como baseline de origen no atribuido. La comprobación de congelamiento conserva su FAIL histórico DOC132 y la disposición exacta aceptada; ninguna excepción nueva.

## Activación LOCAL y prueba manual

Autorización propia de instalación para validación manual, con integración MySQL/E2E real todavía pendiente aceptada en el alcance. Resultado PASS/committed=true. Bajo mantenimiento propio, tres muestras WMI acreditaron ausencia del AppDomain. Los seis assets instalados coinciden con sus hashes; verificación independiente de12 respaldos originales y12 copias compatibles, y de1015 inputs. Tres GET públicos200 al acceso con controles esperados; cero sesión autenticada o SQL de instalación. ICWork/identidad/ACL conservados, sin reiniciar el pool. Se retiró app_offline.htm. La ventana e760 queda consumida; no repetir.

La DLL instalada es e429d462... y la variante e6e29e54... es el retorno compatible;8b1ffad8... queda como respaldo original de origen no atribuido. La instalación no realizó operaciones documentales. Los12SELECT anteriores fueron exclusivamente diagnóstico y pertenecen a sus propias ventanas.

1. Recargar Producción documental con Ctrl+F5 y consultar lote76.
2. Archivo9678/documento11455: Revisar documento existente → Comprobar reparación.
3. Si se acredita la capacidad, revisar actual/esperado y decidir Restaurar y verificar. Esa confirmación modifica sólo los metadatos autorizados del documento existente.
4. Ante acuse perdido, consultar el resultado de restauración. Si se rechaza la comprobación, conservar el código/mensaje específico y actualizar/revisar el recurso antes de repetir. No volver a almacenar este archivo incierto.

Evidencia privada excluida: `.tmp/doc133-restoration-read-a96b1c739b92ccefae359836349824a3/`, `.tmp/doc133-history-read-00cda3cda0a542a6eee58f5a5edf86f7/`, `.tmp/doc133-uncertain-return-{before,after}-fix.log`, `.tmp/doc133-uncertain-return-final-regression.log`, build `doc133-operational-review-build-dbc13bb3148743708e9f15302e7bdd1c`, lectores `doc133-restoration-readers-JayVER` y paquete/ventana propios. No reutilizar ventanas consumidas.

Continúa66/71:8.6,14.3,14.4,15.3 y15.4 abiertas. Los ensayos con SQL/transacciones simulados y NTFS real no sustituyen integración MySQL, E2E autenticado, reparación real o aceptación del caso76.
