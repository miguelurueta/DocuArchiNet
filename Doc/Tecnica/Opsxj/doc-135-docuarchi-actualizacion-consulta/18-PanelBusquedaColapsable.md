# DOC-135: panel de busqueda colapsable

Fecha: 2026-12-18. Tarea 16.39 / UI-SEARCH-COLLAPSE-01.

Buscar documentos dispone de un boton Mostrar/Ocultar. Al abrir un gabinete comienza expandido. El resumen aplicado permanece visible al contraer; valores, filas, seleccion y generacion de consulta se conservan. No guarda preferencias entre aperturas.

El cambio se limita al markup/CSS local de WebFormDaPrincipal.aspx y su JavaScript. Usa hidden, aria-expanded, aria-controls, etiqueta accesible, foco y resizeHandler de la instancia existente. La version del script es 20261218-doc135-collapse1, tambien reconocida por el empaquetador.

Antes del blur provocado por pointerdown se dispone el autocomplete para no consultar un borrador al contraer. Expandir vuelve a enlazar una sola suscripcion; focusin recupera el enlace si se cancela el click. Una consulta documental en curso continua. No cambia tabla compartida, almacenamiento, backend, DLL, framework ni configuracion.

## Verificacion dirigida

- Chromium: seis pruebas pasan, cero fallos/omisiones. Cuatro casos del panel (1280x900, 390x844, 844x390 y borrador/reaperturas) mas regresiones existentes de blur nativo y detalle largo.
- IIS local, usuario yadira.duque-abo, MERCANTIL: 25 comprobaciones pasan en contexto autenticado separado, navegando por menu y consultando datos reales. Verifica estado inicial, valores/filas/seleccion/resumen, teclado, borrador, reanudacion unica de sugerencias y busqueda explicita. Sin mutaciones, POST bloqueados ni errores JavaScript.
- Dos consultas documentales (inicial y explicita), dos solicitudes de sugerencias y cero postbacks del panel. Alternar no agrega consultas.
- Escritorio 1280x900: resultados de 460,5 a 580,3 px; panel de 229,8 a 110 px. Movil 390x844: panel de 421,6 a 110 px; resultados mantienen su minimo de 540 px y comienzan mas arriba. Horizontal 844x390: panel de 385,6 a 110 px; resultados mantienen 350 px.

Evidencia local: _build/doc135-search-collapse/targeted.log y _build/doc135-search-collapse/iis-1797626093821/result.json bajo C:/Users/maum_/source/repos. La ventana autenticada queda disponible para revision.

No se repite la suite integral previa de 954 comprobaciones y 106 regresiones del informe 17; esos resultados son historicos. Esta evidencia dirigida no sustituye homologacion productiva ni cierra otros pendientes de DOC-135. Flujo tecnico actualizado en el informe 14.
