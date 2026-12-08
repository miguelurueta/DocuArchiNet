# DOC-133: reinicio acreditado; actor E2E corregido

Fecha UTC:2026-12-08; local:2026-12-07. Avance41/47. MySQL7.5 PASS conservado.7.7 abierta: falta acreditar consulta/cierre/continuidad desde UI real.

## Ventana948 autorizada

El usuario autorizó948977790370559cf9254cecfa659fd1, sólo E2E77/10589 en LOCAL/141/empresa2/nivel7. Sin repetir integración20168, productores, recepciones ni almacenamiento10590. Se validaron tres rutas del formulario, los1000 inputs de build y el estado previo cerrado/pausado. La consulta autenticada reconoció20168 como INTENTO_CERRADO/RESULTADO, creación confirmada. ReanudarLote pasó con CSRF inicializado; no se repitió el rechazo anterior.

Se preparó/pausó20169 una vez, revisión de lote24/archivo7, cero escritor. El puente tipado y el contexto del staging original e991 funcionaron. Se recicló sólo DOC133Lab-e991938a769c4396bc7f4fff430999d2 y la segunda sesión autenticó. Las lecturas de recursos y controles protegidos posteriores pasaron. Esto acredita reinicio y conservación del PREPARADO, sin certificar todavía el guardia/cierre HTTP de20169.

La ventana se detuvo en UI_QUALIFICATION por timeout de respuesta:02:31:18Z→02:34:20Z. Presupuesto final571HTTP/35SELECT/dos sesiones, dentro de600/180/dos/15min. No aumentó HTTP desde el inicio de esa acción: no se envió ConsultarRecuperacionDocumentoV2 para20169 desde UI, ni cierre/reanudación/guardado posteriores. El PASS MySQL figura referenciado con su ventana42 e integrationExecutedHere=false.

20169 permanece PREPARADO/EN_CURSO con pausa;10589 no se guardó.10590 y originales conservados. Retorno compatible comprobado6archivos/12respaldos, sin mantenimiento propio; credenciales liberadas. Se detuvo únicamente sitio/pool del laboratorio, conservando configuración/staging/negocio. No actuar76/10213 ni repetir948.

## Causa del actor, reproducida sin conexión real

La vista contiene dos controles para la misma consulta: el botón visible y otra copia dentro del diagnóstico plegado. El actor buscaba el primer control habilitado por acción/id sin exigir visibilidad. La selección alcanzaba el botón oculto; el click esperaba y el observador de respuesta vencía sin petición HTTP.

La regresión de Chromium usa la vista/controlador/API y fixture existentes. Comprueba ambas copias, demuestra que el selector anterior devuelve isVisible=false y prueba que el actor corregido elige la visible y emite una sola consulta. Los IDs76/10213 de esta fixture son sintéticos; su arnés prohíbe tráfico HTTP real. No se modificó el producto para sortear la prueba.

locateUiControl exige ahora control visible/habilitado del recurso exacto. Click acotado a15s y rechazo del observador de respuesta manejado, con códigos públicos propios; no se fuerza el click ni se automatiza una mutación adicional. Ocho pruebas de navegador PASS, incluyendo cancelar, tres decisiones, doble envío, respuesta perdida, teclado/móvil y el selector real del actor.

**92 entradas de regresión PASS** en `.tmp/doc133-existing20169-regression.log`, incluyendo navegador/actor, CSRF, puente, procedencia, lectores, protocolos y regresiones DOC131/DOC132. Las cantidades previas se solapan; no sumarlas. La prueba dirigida antes del arreglo falló por seleccionar el control oculto; después pasó. Un experimento sintético adicional con entrada directa/escritorfalse no reprodujo este mismo recorrido y se retiró; no se usa como evidencia de causa real.

## Ventana pendiente: finalizar20169 existente

d724b13b522a43f4cbf4032966644d92 está PREPARED_NOT_AUTHORIZED en su `.tmp/doc133-lab-…/authorization-proposal.json`. Mismo LOCAL/141/empresa2/nivel7/sitio-pool8134/staging e991,77/100/718/1142/10589,10590 protegido. Máximos nuevos: **cero PREPARADO, integración, productores, PDF, recepciones y guardados10590; un documento10589**,600HTTP/180SELECT/**una sesión**/15min. Requiere autorización propia y credenciales privadas; conservar todo y excluir76/10213.

preparedProof liga la preparación20169, revisiones, parada previa a efectos UI y reinicio/dos sesiones de948. integrationProof mantiene el PASS42/20168. Se verifican primero cierre20168, único activo20169, ausencia de intentos posteriores, revisiones24/7, pausa y hermano físico. Una consulta autenticada debe devolver PREPARADO_CANDIDATO/creación confirmada/cierre disponible para20169. Diferencia o estado desconocido detiene sin reset ni bypass.

El nuevo modo prohíbe cualquier llamada nativa y reanudación directa de control. No crea otro intento ni recicla deliberadamente otro pool: reutiliza el reinicio ya acreditado y abre una sola sesión. La UI debe consultar, cancelar sin efecto, cerrar20169, reanudar sin coordinación masiva y guardar únicamente10589. Son decisiones separadas, un cierre y un guardado máximos. Paquete/retorno certificado listos; no se abrió consola ni se consumió esa ventana.

No declarar7.7 completa, archivar, cerrar Jira, mergear a main o intervenir76/10213 hasta sus verificaciones y permisos correspondientes. El congelamiento del escritor9.2 sigue con el antecedente DOC132, sin cambiar su baseline.
