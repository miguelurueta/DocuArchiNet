# DOC-133: integración MySQL PASS y E2E pendiente

Fecha local:2026-12-07; ejecución UTC:2026-12-08. Avance **41/47**.7.5 completada con MySQL real.7.7 permanece abierta: todavía no se acredita cierre HTTP, reinicio y continuidad seleccionada.

## Resultado de la ventana autorizada

El usuario autorizó42bcd03e3e25768e86383d93741ec42b para continuar exclusivamente77/10589, LOCAL/141/empresa2/nivel7. Se reutilizó el sitio/pool8134 y el staging e991, expediente718/relación1142/raíz100. Cero productores/recepciones/almacenamientos10590 nuevos. Tres rutas del formulario PASS y1000 fuentes de build concordantes antes de comenzar. Credenciales sólo por consola privada, liberadas al terminar.

La lectura inicial acreditó10589 recibido/sin efecto/claim/resultado ni intentoALMACENAR;10590 confirmado. La comprobación física del hermano pasó antes de preparar el intento. El repositorio reservó/inició20168 y conservó la pausa, sin invocar al escritor. El helper PowerShell corregido cruzó correctamente la frontera de reflexión.

La integración real pasó en01:25Z. Se inyectó un fallo después de cada una de las cuatro escrituras y otro tras consolidar: cinco rollbacks, con huella durable inicial conservada. Los dos competidores produjeron un único ganador de cuatro escrituras y ningún duplicado. Se leyó el cierre durable RECUPERAR_PREPARADO_V1, con20168 RECHAZADO/EJECUCION_CERRADA_SIN_INVOCACION,10589 NO_INICIADO/sin claim/resultado y lote DETENIDO con pausa. Original y hermano preservados; cero llamadas al escritor/documentos/recepciones nuevos. El snapshot protegido externo antes/después también coincidió.

Después se intentó ReanudarLote para preparar el cierre HTTP separado. El servidor respondió403/SOLICITUD_NO_VERIFICADA y se detuvo sin retry antes de una segunda preparación. Resultado global CONSUMED_STOPPED a01:25:05Z:243HTTP/50SELECT/una sesión frente a máximos600/180/dos/15min. El PASS de integración se conserva separado del STOPPED global. El403 no habilita una repetición ni invalida la evidencia transaccional ya obtenida.

Retorno compatible real verificado: seis hashes originales/doce respaldos válidos, sin mantenimiento propio. Se detuvo sólo el sitio/pool del laboratorio, conservando configuración, originales, expediente,10590 y la pausa. Sin cambios al escritor, sitio principal o76/10213.

## Corrección del driver y pruebas

createDriver mantiene el token CSRF en una clausura y exige refreshToken. El productor compartido lo cargaba; la continuación que lo omite no ejecutaba esa carga. Su primer envío ReanudarLote llevó el token sin inicializar. El servidor lo rechazó antes de la operación.

createInitializedDriver ahora carga el token al construir cada driver, tanto en el primer login como después del reinicio. La regresión usa el transporte real compartido para comprobar el header del primer ReanudarLote sin productores, rechazo de token ausente antes de HTTP y renovación entre sesiones. No se relaja la guarda del servidor ni se reutiliza un token de otra sesión.

**82 entradas PASS** en `.tmp/doc133-csrf-e2e-continuation-regression.log`, sin nueva conexión real. Incluye regresiones de lectores/causal/PREPARADO/puente/DOC131/DOC132, cinco casos de ciclo CSRF y flujo E2E-only, y dos guardas nuevas de evidencia/estado cerrado. Las cantidades de corridas anteriores se solapan; no sumarlas. Los casos MySQL reales se acreditan únicamente por native-integrate-result.json de42, no por estas pruebas offline.

## Próxima ventana concreta: sólo E2E

948977790370559cf9254cecfa659fd1 está PREPARED_NOT_AUTHORIZED en `.tmp/doc133-lab-948977790370559cf9254cecfa659fd1/authorization-proposal.json`. Mismo LOCAL/141/empresa2/nivel7/sitio-pool8134/staging original e991. Cero nuevos planes/lotes/expedientes/PDF/recepciones/almacenamientos10590. Máximo **un PREPARADO nuevo y un documento de10589**,600HTTP/180SELECT/dos sesiones/15min; conservar todo y excluir76/10213. Requiere autorización propia antes de abrir consola o consumir el lease.

La referencia integrationProof liga el PASS transaccional real42/20168 con su manifiesto, resultados y parada exacta; no copia el resultado como una ejecución nueva. Antes de efectos se exige lote aún DETENIDO/pausado,10589 NO_INICIADO/sin claim/resultado, exactamente el cierre20168 y ningún intento posterior, más10590 confirmado. La consulta autenticada debe devolver INTENTO_CERRADO/RESULTADO y creación confirmada para20168. Cualquier cambio detiene sin reset SQL.

Después se reanuda con token vigente, se prepara/pausa una vez10589, se recicla sólo el pool propio y se inicia una segunda sesión. La UI debe cancelar sin efecto, cerrar el nuevo PREPARADO, reanudar sin coordinación masiva y guardar sólo10589. El conductor prohíbe volver a llamar INTEGRATE o PREPARE2 en este modo. Paquete/retorno certificado/arnés están listos, sin consola ni claim de esta nueva ventana.

No prometer aceptación operativa por7.5.7.7, despliegue8.3, lectura/decisiones76/10213 y congelamiento9.2 continúan pendientes. No mergear a main, archivar ni cerrar Jira con esta evidencia.
