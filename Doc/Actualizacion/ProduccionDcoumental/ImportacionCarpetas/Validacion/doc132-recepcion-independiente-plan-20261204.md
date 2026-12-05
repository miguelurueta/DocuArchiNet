# DOC-132: ventana de recepción independiente17.4

Estado: preparación local verificada, sin autorización ni ejecución real de esta ventana.118/120 tareas;17.4 y18.20 siguen abiertas. Se reutilizan la spec DOC111, su sesión/driver, planes DOC114, control físico DOC117, decorador nativo DOC118 y guardián de restauración DOC116/117. No cambia el proyecto VB productivo, el escritor, la DLL activa, datos ni esquemas durante la preparación.

## Material y alcance concreto

| Dato | Alcance |
| --- | --- |
| Ventana |`74c088c25f897d7cf131713b05c07c20` |
| Ambiente/cuenta |IIS local, cuenta141/empresa2, nivel7/gabinete43; ventana exclusiva, sin otras importaciones/despliegues |
| Perfil/publicación |35/56 existentes, seis reglas sin proveedores; comprobar publicación y conservarla |
| Raíz nueva |`DOC132R74c088c25f89` |
| Archivo A |`225-DOC132-7000000001-MODELOPRUEBA.pdf` |
| Archivo B |`225-DOC132-7000000002-MODELOPRUEBA.pdf` |
| PDF |fixture existente `doc111-carga-individual.pdf`,677 bytes; mismo contenido comprobado por SHA256, nombres distintos |
| Nuevos recursos máximos |un plan, un lote, un expediente, un documento y dos recepciones |
| Correcciones/recuperaciones |cero; no repetir el escritor ni almacenar B |
| Presupuestos |600HTTP/180SELECT/una sesión/15min; guardián de DLL600s; primer fallo inesperado detiene, sin retry |
| Protección |no reutilizar ventanas consumidas ni mutar68/4134/4135 o70/5156 |
| Vencimiento del candidato |2026-12-04T18:25:28.0400000Z; no iniciar con menos de15min restantes |

Material excluido: `.tmp/doc132-reception-74c088c25f89/scope.json`, `profile.json` y `build/`. El fixture no se copia a una carpeta productiva durante la preparación. El manifiesto de ejecución debe fijar HEAD limpio y hashes antes de abrir la consola; credenciales únicamente en consola privada, nunca en Git, chat o evidencia.

## Mecanismo de fallo interno

El overlay reemplaza únicamente el punto de composición `EnlaceDocumentoV2.Almacenar` de una copia excluida de `AdaptadorDocumentoImportacion.ProtocoloV2.vb`. Para A, un binding privado decora la persistencia real con `Doc118PerdidaAcuseV2`, probado previamente en el harness nativo. INICIO y AUTORIZAR pasan; OBSERVAR ejecuta el puerto real, recibe y valida su acuse después del commit y entonces entrega una pérdida deliberada. El adaptador conserva INCIERTO sin llamar RegistrarResultado. No se usa pérdida del cliente como sustituto, ni DML de control para fabricar estado.

La raíz/nombre únicos seleccionan el objetivo. Identidad, publicación, hash/bytes, archivo cliente y exclusión de IDs protegidos se validan antes de entrar al adaptador. Un claim de disco con CreateNew se adquiere antes del primer callback y nunca se rearma. Las demás raíces/nombres pasan por el puerto original. El binding registra únicamente IDs y los seis indicadores del decorador después de terminar el adaptador: OBSERVAR/3callbacks/3acuses/1pérdida/cerrado/no ocupado. No escribe credenciales, huellas privadas del comando ni tokens de reclamación.

El runtime temporal se activa con autorización propia, ruta IIS/pool/acceso sin solicitudes comprobados, dos respaldos verificados, ACL preservadas y guardián independiente ya listo. Se restaura la DLL definitiva en finally y también ante muerte del propietario o límite600s. Se mantienen todos los recursos de negocio, incluido A incierto; restaurar la DLL no recupera el intento.

## Secuencia y aceptación

1. Verificar cuenta, raíz nueva ausente, publicación y presupuesto; preparar y comprobar el plan de dos archivos antes de confirmarlo.
2. Recibir sólo A, crear el expediente y materializar A. B continúa PENDIENTE/NO_INICIADO. Exigir procesamientoIndependiente y ausencia física de documentos.
3. Enviar un único ALMACENAR de A. Aceptar sólo el resultado INCIERTO previsto con prueba del decorador y SQL V2 RETORNO_OBSERVADO. Exigir documento/inventario reales, un intento, retorno duradero y escritor terminado.
4. Comprobar el documento físico único por IDs con el control existente. El nombre del listado aún puede ser el del escritor porque se cortó antes de la asignación posterior; no presentarlo como asignación DOC132 completada.
5. Recibir B por el handler normal. Comprobar B RECIBIDO/NO_INICIADO, A y su intento/evidencia/versiones sin cambios, sin recuperación, corrección, liberación o segundo escritor. Publicación sin cambio y conteos globales aumentados exactamente uno por plan/lote/expediente/documento.
6. Restaurar DLL/ACL y comprobar hash; liberar secretos. PASS sólo si pasan todos los controles. Un fallo conserva STOPPED y consume la ventana; no repetir ni limpiar recursos.

## Candidato y pruebas locales

| Archivo | SHA256 |
| --- | --- |
| DLL definitiva activa e intacta |`1ecb1c7ea8eeeb80386474c9868befd846979cefc9fa78452d317694897b7969` |
| DLL temporal de laboratorio |`c1bcfdcf0f1ba40ce791ad1de0a8e2cc6de52f6694ab175bdaf9b029b06b36c2` |
| Decorador DOC118 reutilizado |`eb031c283bfd158fedbcbdafa08ed6b8288f46a236da634cec746497678b6c5b` |
| Escritor protegido |`54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb` |

Build completo aislado: cero errores y misma distribución de308 advertencias. Base nativa completa2/2 PASS, incluidos los12 casos existentes de acuse DOC118 con SQL/escritor dobles. Guardia nueva ejecutada en .NET con modelos reales: ocho casos de alcance/claim, cero HTTP/SQL/escritor.13 pruebas específicas PASS: overlay, guardia/claim, autorización/rutas/vencimiento, recepción con otro archivo incierto, detención ante ocho variantes y espera180s limitada al almacenamiento A sin retry. Regresión conjunta inicial174/174 PASS; corrida final se registra aparte si cambia el conjunto. Los dobles no acreditan el escenario IIS/MySQL real.

Ensayo de restauración sobre los bytes exactos del candidato: PASS en `.tmp/doc132-reception-74c088c25f89/runtime-rehearsal.json`. Copias sólo en `.tmp`, candidato observado y restauración automática al morir el propietario, guardián independiente y dos respaldos iguales al original. DLL IIS intacta; cero HTTP/SELECT/efectos/autorización real. Este ensayo no modifica IIS ni sustituye el resultado de17.4.

Comprobación final de preparación:175/175 PASS en13 suites locales seleccionadas (incluyen las13 específicas y regresión/leases); OpenSpec estricto y refinement15/15 PASS sin sync/bootstrap. La spec DOC111 se lista correctamente con sus tres modos, sin ejecución. El diff de producto/proyecto/escritor está vacío; sólo cambian soporte E2E, pruebas y evidencia. La concesión de runtime y la sesión real siguen pendientes: no deducir autorización de estos PASS ni de las ventanas anteriores.
