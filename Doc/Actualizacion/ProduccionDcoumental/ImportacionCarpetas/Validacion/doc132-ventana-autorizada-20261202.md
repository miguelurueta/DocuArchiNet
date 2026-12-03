# DOC132 — IIS y ventana real autorizados

Estado vigente: la continuación d6afdf922a22 también terminó STOPPED al confirmar el plan119. La corrección de producto y su verificación local se documentan al final; la tarea7.6 sigue pendiente. Los cortes anteriores conservan su contexto histórico.

El usuario autorizó actualizar IIS local y ejecutar la E2E DOC132 con cuenta141/empresa2. Esa autorización se aplica a la ventana nueva `876a7cd8127c9362913f041c9271ee60`; no reutiliza autorizaciones consumidas.

## Activación

Verificación de IIS mediante appcmd: `Default Web Site/GestionDocumental-Docuarchi.net` apunta al repositorio principal. Candidato DLL SHA256 `8f38b4e39da21651121f6fe49ddf06f92c6d97d8c5f9a41d1cabee3136cbf59a`, PDB correspondiente. Activación PASS, permisos ACL conservados y cuatro respaldos verificados en `.tmp/doc132-implementacion-20261202/activation-authorized/`. La entrada HTTPS respondió HTTP200 sin autenticación. Esto acredita activación, no aceptación E2E.

## Alcance preparado

Runner CLI/spec DOC111 existente con selector opcional `--listing-profile`. Reutiliza sesión, consola, transporte sin retry, carga, controles de plan DOC114, ejecución individual DOC130, comprobación física DOC117 y presupuesto DOC131. Se crea una copia descartable del perfil26/publicación40, tras comprobar su contenido y permisos; no se modifica la fuente. Configuración nueva: segmentos internos1,3, separador `-`, quitar extensión.

Un perfil/publicación nuevos (máximo cuatro mutaciones administrativas), un plan/lote/expediente/PDF/documento, una corrección técnica y una reconciliación. Un PDF sintético de677 bytes se importa como `001-79-2026-CLIENTE.pdf`; el objetivo esperado es `79-CLIENTE` y la corrección técnica `001-79-2026-CORREGIDO.pdf`. El índice14 mantiene su vínculo al ID del expediente confirmado. Cero DDL, permisos, borrados o modificaciones de recursos anteriores.

Preflight SELECT comprueba cuenta141/empresa2, capacidad InnoDB/charset/longitud, identidad física observable de RA/DA y ausencia de la raíz nueva antes de login/efectos. El producto vuelve a validar la identidad efectiva de sus propias conexiones; compartir DSN de control no sustituye esa comprobación. Con metadatos incompatibles, se detiene sin crear recursos.

Límites:600HTTP/180SELECT/una sesión/15min desde la entrada privada completa; primer fallo inesperado detiene; retry0. Se conservan lotes50/52/63/64/65. Tras almacenamiento se retiene la primera entrega del resultado al consumidor y se reconcilia por el intento persistido: no se reenvía ALMACENAR. Este escenario cubre pérdida de entrega de un resultado confirmado, no una caída real entre intención y commit DA; los cortes internos siguen acreditados por pruebas nativas locales. Reapertura y consultas deben conservar el checkpoint. Los controles finales comprueban deltas de recursos y perfil fuente intacto.

## Verificación anterior a ejecutar

`--check` valida manifiesto/PDF sin conexión.132 protocolos compartidos y nuevos PASS; seis casos propios verifican selector, fuente, preflight, salida saneada, autorización y orquestación sin segundo almacenamiento. Se conservó un fallo inicial de sintaxis del fixture y su corrección; no es una falla del servidor. No hubo nuevos cambios de producto/VB/DLL al ampliar esta orquestación.

Credenciales de aplicación y MySQL exclusivamente SELECT se introducen en consola privada enmascarada; no se guardan ni se imprimen. Perfil, manifiesto, consola, autorización, claim y resúmenes quedan excluidos en `.tmp/doc132-real-876a7cd8127c/`. La ventana se consume antes de la primera conexión de prueba; ningún estado preparado equivale a PASS real. La tarea7.6 permanece abierta hasta revisar el resultado y sus límites.

## Resultado real: STOPPED, sin retry

Ejecución sobre `06b88e86e035bb5f89fc89031f9486687559ea73`. Consola iniciada2026-12-02T16:27:07.074Z; cierre16:29:41.149Z, exit2 y secretos liberados. Ventana CONSUMED_STOPPED:253HTTP/20SELECT/una sesión; fallo público `REC / DOC111_REC_FAILED`. Controles POSTFLIGHT y SOURCE_POSTFLIGHT COMPLETE. El sobre original no conservó los conteos individuales; no se inventan retrospectivamente ni se cambia ese fallo a PASS.

Referencias persistidas: perfil33, publicación53 y plan118. Se conserva el perfil fuente26/40. Revisión del registro IIS del intervalo, sin conexión nueva: dos ObtenerPerfil200, CrearPerfil200, GuardarBorrador200, PublicarVersion200 y PrepararPlan200; cero ConfirmarPlan y cero AvanzarLote. El guion no alcanzó confirmación, recepción, creación de expediente ni almacenamiento. No se informó lote o archivo nuevo; no repetir el productor ni recrear perfil33 como recuperación.

La fase alcanzada y las20 lecturas son compatibles con un rechazo en el control de serialización del plan. El subcódigo DOC114 original se había convertido en un error genérico; no se conserva una prueba que permita atribuir retrospectivamente una causa única. Sí se reprodujo y corrigió un defecto concreto del comparador: Newtonsoft omite `NombreListadoDocumental` nulo en configuración/elementos, mientras ASMX lo incluye como null. La prueba nueva falló antes de la corrección y pasa después, también a través de `createPlanControls.verifyPlan`. Los títulos no nulos distintos, IDs, valores y campos ajenos siguen causando rechazo. No se cambió producto, persistencia ni la DLL para corregir este control E2E.

Verificación local posterior:136/136 PASS, con DOC114 serialización, controles reales del plan con SQL sustituido y suites compartidas DOC111/117/130/131/132. Logs locales `serialization-before-fix.log` y `stopped-window-local-fix.log`; se conserva un fallo intermedio del fixture por añadir un objeto Configuracion inexistente en el modelo sintético y su corrección. No representa un error del servidor.

Se mejoró el diagnóstico cerrado del runner para conservar subcódigos conocidos de verificación DOC114, y la salida de conteos futuros. Playwright generó por defecto un contexto ARIA local al fallar, aunque screenshot/trace/video estaban desactivados: ese archivo autogenerado se sustituyó por un resumen sin DOM, conservando solo su huella/tamaño para procedencia. `PLAYWRIGHT_NO_COPY_PROMPT=1` evita esa captura en próximas corridas. No se imprimieron ni conservaron credenciales, cookies o conexiones.

No hubo segunda ejecución ni nuevas conexiones de control tras el cierre. La DLL autorizada permanece activa con la misma huella. La tarea7.6 sigue abierta: falta acreditar almacenamiento, listado y recuperación reales. Para continuar se debe revisar la vigencia y vínculo del plan118 en una ventana propia y conservar perfil33/publicación53; no deducir que procede crear otro lote por faltar el resultado E2E.

## Continuación propia d6afdf922a22

Solicitud posterior «continua», conservando la autorización de IIS local/cuenta141/empresa2. Nueva ventana `d6afdf922a224515c597aae625552d24`, separada de la consumida876a7cd8127c. Selector `--listing-profile` versión2: perfil33/publicación53 existentes; cero perfiles, publicaciones o mutaciones administrativas nuevos.

Preflight SELECT comprueba propiedad/versión/estado del plan118 y ausencia de cualquier lote del perfil33/53 antes del login. El plan118 solo se reutiliza si conserva más de cinco minutos de vigencia. Si está vencido o demasiado próximo a vencer, se conserva118 y se prepara como máximo un plan nuevo con el mismo perfil/manifiesto. En ambos casos se valida el snapshot, las reglas, el título y el manifiesto antes de confirmar. La comparación de reglas reutiliza el orden canónico del control DOC114, sin confundir Orden de publicación con orden por destino del snapshot.

Máximos:un lote/PDF/expediente/documento, una corrección y reconciliación del acuse;600HTTP/180SELECT/una sesión/15min/retry0. Si ya existe un lote del perfil, se detiene sin repetir recepción, creación o almacenamiento. La raíz y nombres conservan el productor original para verificar exactamente la preparación118. No se repite la consola ni la autorización consumida.

140/140 protocolos locales PASS. Casos adicionales: vínculos de continuación, lote existente rechazado, versión2 sin activar la carrera DOC130, reutilización sin POST PrepararPlan y renovación de plan vencido con un solo POST; ninguna mutación de perfiles. `--check` y sintaxis de consola PASS. DLL8f38b4e3 sin reemplazar ni recompilar; los cambios son de orquestación/pruebas. Credenciales nuevas solo en consola privada; ningún secreto de la corrida detenida se recupera o reutiliza. Estado preparado no equivale a ejecución o aceptación real.

## Continuación detenida al confirmar y corrección local

Ejecución real sobre `ac02fb65311ce5d90cf47a74f63dbabfa29b9cb6`: inicio2026-12-03T00:16:36.013Z, cierre00:18:40.991Z (2 de diciembre,19:16–19:18 en Colombia), exit2 y secretos liberados. Ventana d6afdf922a224515c597aae625552d24 CONSUMED_STOPPED:249HTTP/24SELECT/una sesión. El plan118 no conservaba vigencia suficiente; se preparó119 con perfil33/publicación53 existentes. `ConfirmarPlan` devolvió409/CONFLICTO_REVISION; primer fallo detuvo la ejecución, sin retry.

POSTFLIGHT y SOURCE_POSTFLIGHT COMPLETE. Conteos guardados: planes1→2, lotes0→0, raíces41→41, documentos3225→3225. El alcance de planes/lotes corresponde al perfil de prueba y los totales de raíces/documentos al control reutilizado. Se conserva119, sin lote confirmado ni almacenamiento alcanzado. No hubo perfiles/publicaciones nuevos. Resúmenes originales, salida cerrada, estado consumido y revisión quedan excluidos de Git en `.tmp/doc132-continuation-d6afdf922a22/`; ninguna conexión nueva durante la revisión. El contexto automático de error generado por Playwright se sustituyó por un resumen cerrado, conservando solo tamaño y huella; `PLAYWRIGHT_NO_COPY_PROMPT` inhibe la captura de página, pero no la generación del archivo de contexto del error.

Se reprodujo un defecto en la frontera real de confirmación: `InsertarInventario` construía el archivo para sellar su objetivo sin copiar `UltimaModificacionLocal`, aunque `CrearObjetivoSellado` exige que coincida con el manifiesto. Un valor original `"0"` causa el mismo CONFLICTO_REVISION. Se extrajo la proyección a `CrearObjetivoArchivoInventario`, usada por esa misma inserción, y se conserva la fecha original; no se relajó la comprobación de identidad ni se alteraron los planes existentes. La prueba nueva falló con la proyección anterior y pasa al completar el campo. No se capturó un stack del servidor ni se atribuyen otras posibles ramas de409 a esa reproducción local.

Verificación: regresión nativa existente2/2 PASS (`regression-native-confirmation-fix.log`); prueba focal ampliada con esquema1/2 y fecha `"0"`/milisegundos PASS (`--doc132-target-only-1796257538476.log`). Conserva pruebas de manipulación/identidad ajena. MSBuild net461 PASS en salida aislada (`build-confirmation-fix.log`), con advertencias heredadas. Candidato DLL SHA256 `3a92860ffcf4ae89359fecfbb0790fc1f13ed9db061c3077b8c3d6023bdf0f91`; PDB `c407c45a212786da0b23e79aa074696b783534429158f270767e2a519709c532`. El escritor compartido permanece idéntico. Estas pruebas usan código VB real con dobles de SQL/transacciones; no acreditan una confirmación real corregida.

La tarea7.6 permanece abierta. No repetir la consola d6afdf922a22 ni876a7cd8127c. Una nueva validación debe conservar33/53/118/119 y comprobar ausencia de lote y vigencia antes de confirmar; el fallo actual no autoriza reconstruir o borrar recursos persistidos.

## Activación de la corrección de confirmación

Sobre `836b53c59f68c880a0db357e9abc1cf9e5f2a7a6`, carpeta principal limpia y candidato verificado: activación PASS de DLL `3a92860ffcf4ae89359fecfbb0790fc1f13ed9db061c3077b8c3d6023bdf0f91` y PDB correspondiente. Dos copias verificadas de cada archivo anterior (cuatro respaldos en `.tmp/doc132-implementacion-20261202/activation-confirmation-fix/`), ACL conservadas. Se reemplazaron únicamente DLL/PDB; no se enviaron operaciones autenticadas, SQL ni E2E. Un GET de salud sin autenticación respondió HTTP200, sin retry. Esta activación mantiene la autorización previa de IIS y la instrucción «continua»; no reabre la ventana detenida ni acredita su aceptación.
