# Alineación y acceso a la última fila — DOC-135 / 16.44

Fecha: 2026-12-19. Origen: grabación 203731 y autorización de corregir conservando las funciones existentes. Cambio local de presentación de Gabinetes, sin publicación.

## Reproducción

En el video el contador y pie indican seis registros; al desplazar la tabla quedan filas debajo del paginador. El campo Valor a buscar aparece más arriba que Campo/Coincidencia/Buscar.

La reproducción sintética con seis filas y 26 columnas confirmó ambos mecanismos: el aviso del autocomplete, aun vacío, añade 22 px al contenedor del valor; align-items:end alinea sus contenedores por abajo y desplaza solo ese input. La tabla se construye antes de que Consulta aplicada y el pie redistribuyan el espacio. Se midió el área de scroll hasta y=825,69 frente a host/paginador en y=769: unos 57 px quedan cortados. Un resetView explícito deja su límite en y=768,69 y hace accesible el final. Esto demuestra un recorte de presentación local, sin afirmar haber inspeccionado los seis registros productivos en Network/BD.

## Corrección acotada

WebFormDaPrincipal.aspx alinea por el inicio de cada columna del grid; Buscar reserva los mismos 25 px de etiqueta/margen y vuelve a margen cero en el diseño de dos columnas de hasta 1000 px. Los avisos conservan su altura natural y su texto completo, sin modificar bindAutocomplete ni la lista controlada.

QueryTable.hooks.render conserva render/message/updateControls y solicita resizeHandler al final. Es necesario incluso con ResizeObserver: una consulta que termina entre dos frames puede ocultar/restablecer el resumen sin cambiar la medida final observada, pero construir la tabla con una altura transitoria.

La instancia observa solo contenido_table_boot_migracion mediante ResizeObserver cuando está disponible; el callback reutiliza resizeHandler agrupado por requestAnimationFrame. Cubre variaciones de selección, mensajes y resumen sin cambiar el viewport. resize mantiene toggleView/resetView y los controles existentes. height usa el alto disponible, con mínimo técnico de 1 px en lugar de forzar 120 px sobre un host menor; mantiene el fallback anterior de 200 px para host ausente/cero. No se llama nuevamente al servicio para redimensionar. Dispose desconecta el observador y conserva la cancelación del frame pendiente.

Un mensaje de estado excepcionalmente largo también podía consumir el área de filas. El mismo ASPX limita su alto a 96 px con overflow:auto y tabindex=0; todo el texto permanece en el DOM, se puede recorrer por teclado y sigue anunciado por role=status/aria-live. No se recorta la cadena ni se altera el contrato de errores.

ASPX conserva firma EF BB BF y ResponseEncoding. Solo la referencia del script de tabla y su validador pasan a 20261219-doc135-layout1. Los scripts de autocomplete mantienen sus versiones listbox1.

## Verificación

Pasada final: 110 pruebas Node/Chromium PASS, cero fallos y cero omitidas:

```text
node --test --test-concurrency=1 tests/doc135-consulta-gabinete-ui.test.cjs tests/doc135-gabinete-lifecycle.browser.test.cjs tests/doc135-advanced-search.browser.test.cjs
```

Incluye las 104 regresiones anteriores y seis nuevas, sin sumar aparte las corridas dirigidas. Sintaxis del script de tabla, git diff --check y validateProject (13 Compile/18 Content) PASS; BOM del ASPX EF BB BF conservado.

Captura sintética revisada: C:/Users/maum_/source/repos/.tmp/doc135-layout-final-1900.png. Las medidas finales automáticas, antes de cualquier resize manual de contraste, son cuerpo hasta y=768,69, última fila hasta y=768,19 y paginador desde y=769; selectores/input/Buscar parten de y=205,69. Son medidas de la fixture, no coordenadas del servidor productivo. Los assets externos de iconos están bloqueados en la fixture.

Seis regresiones nuevas reutilizan controlledGeneralFixture/responsiveCabinetFixture y Bootstrap Table 1.23.1 reales, con transportes y registros sintéticos. Cubren:

- Alineación en 1900/1280/390 px con mínimo, debounce, loading y error de sugerencias de varias líneas; blur hacia Buscar conserva su posición y el aviso completo.
- Seis filas/26 campos, límite inferior del cuerpo y última fila dentro del host y antes del paginador; selección y scroll horizontal/vertical accesibles.
- Desktop directo e iframe en 1280x900/390x844; mensaje largo completo y recorrido con End cuando desborda, selección y dos ciclos de colapso/reapertura sin nuevas consultas ni cambios de IDs/generación/criterio.
- Recálculo que se estabiliza y desconexión del observador al disponer la instancia.

Las iteraciones fallidas se mantienen como evidencia de diagnóstico: los casos originales fallaron antes del ajuste; la prueba de mensaje largo mostró el mínimo de 120 px incompatible con hosts pequeños; otra iteración detectó la consulta que mantiene igual medida entre frames y requirió el recálculo posterior a render. No se relajaron las aserciones de geometría para cerrar esos fallos.

Sin cambios de SQL/BD, permisos, almacenamiento, cliente de autocomplete, Bootstrap Table/helpers compartidos, framework o Web.config. No se recompiló ni instaló DLL. La evidencia es de componente Chrome local; no renueva login/IIS/producción, escala o zoom nativo. Los pendientes integrales anteriores conservan su estado.

Publicación de este ajuste: Docuarchi/WebFormDaPrincipal.aspx y js/Docuarchi/consulta-gabinete-table.js juntos, preservando UTF-8 del ASPX. Requiere conservar los recursos listbox1 del cambio previo ya publicado por el usuario.
