# DOC-135: contexto aplicado y codificacion

Fecha: 2026-12-18. Tareas 16.10 y validacion local 16.8.

La lista ya derivaba el resumen del request ejecutado, pero no aclaraba que el selector general podia conservar un modo distinto como borrador. Ahora el resumen inicia con Busqueda avanzada y el hint general indica que esos controles aun no se han aplicado. La intro del formulario explica que los filtros se aplican solo al pulsar Buscar. Los valores/operadores generales permanecen intactos; no se modifica el SQL para hacer coincidir etiquetas.

## Implementacion

QueryTable guarda la ayuda general inicial. updateControls la sustituye solo cuando hay criteria avanzado y estado ready/empty; en los otros estados restaura la ayuda. Los filtros visibles siguen criteria.Filtros y la presentacion Rango -> Entre. Si cambia el hint, resizeHandler recalcula la instancia para no conservar una altura anterior. No hay elementos de interfaz nuevos, cambios al framework, a la tabla compartida o al estado de consulta.

Las reglas existentes invalidan filas/seleccion/criterio al editar o limpiar. Cerrar/reabrir no ejecuta esos cambios. Paginacion mantiene criteria; colapso conserva resumen, generacion y filas. EventActivaConsultaAvanzadaGabinete ya cierra el modal tras un resultado YES; el conductor E2E se ajusta a ese comportamiento sin cambiarlo.

ASPX y empaquetador usan consulta-gabinete-table.js?v=20261218-doc135-context1. No se modifica backend, DTO, SQL, almacenamiento, Web.config o DLL. SHA DLL conservado: b1c1ac8e51bc52a3ef85820437ece533d3c51a13ed6515cfecb25ec3f87e9492.

## Codificacion observada

Los cuatro archivos del alcance de 16.8 (ASPX, code-behind, main JS y tabla JS) son UTF-8 valido y no contienen U+FFFD. La version local no reproduce textos estaticos mal codificados: no corresponde recodificar fuentes ni valores de BD por conjetura. Se comparan ASPX/tabla con staging y main/code-behind sin cambios con las huellas de la evidencia compilada previa. Esto no valida los datos o el despliegue del servidor productivo del video.

IIS devuelve HTML text/html; charset=utf-8, JS application/javascript y document.characterSet=UTF-8. DOM y captura del control verifican Busqueda avanzada con acento, Pagina actual con acento, cierre × e icono, tambien al reabrir y tras diez postbacks parciales reales. Las consultas separadas con acento, ene, apostrofe, porcentaje y subrayado llegan aceptadas y con el termino conservado; no son una prueba exhaustiva de collation o de coincidencias sobre datos representativos de produccion.

El HTTP directo de main JS contiene su BOM y coincide exactamente con la fuente: 54331 bytes/SHA cb9fb9f400bc8d2a249dfa8a2c60b8e2e5e4d554fd093fcc58dd3ca01e8954e0. Chrome devuelve 54328 bytes al exponer su texto, omitiendo el BOM. La tabla no tiene BOM: HTTP y fuente coinciden en 23550 bytes/SHA 1bc4508b133c997835dae7697298aaa4635b61ef59568f44607af6aceb7a0c36. El oraculo compara bytes HTTP exactos y permite solo esa marca inicial en la lectura textual CDP; no cambia archivos por un falso positivo de ese comparador.

## Verificacion

- Una regresion nueva reproduce la ausencia del aviso antes del cambio y pasa despues. Comprueba Igual/Contiene/Rango, Prefijo general retenido, cancelar/reabrir y limpiar.
- 105 pruebas de regresion Node/Chromium PASS, cero fallos/skips, con dos casos nuevos de contexto aplicado al paginar/colapsar en 1280/390 px. La prueba adicional de UTF-8 y etiquetas tambien pasa: 106 casos distintos verificados. Incluye las regresiones previas de fechas, Versiones, detalle, errores y autocomplete. No se declara una nueva corrida compilada de 922 ni importacion SII.
- 108 comprobaciones IIS/Chrome reales PASS en LOCAL/yadira.duque-abo/MERCANTIL: tres operadores avanzados por controles visibles, borrador general retenido, editar/cancelar/reabrir, page-size y colapso; cinco literales; diez deltas reales del UpdatePanel; reapertura; fuentes/cabeceras/DOM y scripts servidos. Trece consultas de listado y diez postbacks, cero solicitudes bloqueadas/errores JS. No se editan/eliminan documentos ni se exporta en esta bateria.
- Se reutilizan openQuery/query/partialPostbacks del arnes existente. La sesion InProc de diez minutos caduco durante la preparacion; se recupero manualmente sin modificar timeout/configuracion. Los fallos previos de sesion, supuesto de modal abierto y comparador BOM se conservan fuera de la corrida aprobada.
- validateProject confirma 12 Compile/18 Content y version de tabla compatible. diff-check/OpenSpec estricto forman parte del cierre. No se genera ni se afirma un nuevo paquete binario del SHA final para produccion.

Evidencia privada: C:/Users/maum_/source/repos/_build/doc135-draft/red.log, green.log, regression.log, encoding-test.log, encoding-sources.json, encoding-wire.json e iis-1797633593484/result.json. busqueda-control.png contiene solo el control estatico, sin datos documentales. Los cuerpos HTML/scripts se contrastan en memoria; no se guardan credenciales, cookies, ViewState o filas de documentos en esta evidencia.

16.10 queda completa en ese alcance. 16.8 se cierra para textos estaticos de este candidato local validado, sin afirmar reparacion de datos/deploy productivos. 16.17/16.18 permanecen parciales: zoom nativo nuevo y otros casos/gates pendientes no se sustituyen por estas pruebas. Regresion autenticada transversal, rendimiento con millones de filas, observabilidad privada, piloto y produccion siguen abiertos.
