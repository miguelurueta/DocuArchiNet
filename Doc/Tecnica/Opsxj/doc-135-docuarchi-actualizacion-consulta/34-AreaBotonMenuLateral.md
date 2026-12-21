# DOC-135 / UI-SHELL-TOGGLE-01: superficie del boton del menu lateral

## Problema y resultado

La grabacion 2026-12-20 161441 muestra el control del menu lateral principal de WebFormInicioDocuarchiGestion.aspx: varios intentos alrededor de 00:03..00:10 no contraen el menu; alrededor de 00:12 se contrae y vuelve a abrirse. Se revisaron los fotogramas del clip completo (15,4 s); no se inspecciono audio ni se ejecutaron acciones en produccion. Este control es del shell, no del panel Buscar documentos de Gabinetes.

La reproduccion en Chromium con markup de la cabecera, estilos externos/incrustados y Scoop actuales encontro dos causas: el texto absoluto del logo puede extender una caja transparente sobre el control, y el enlace de 44x44 no ocupa el contenedor de 44x47. En escritorio, el hit-test del centro (327,25) devuelve STRONG de la marca en lugar del enlace; el contador de cambios queda en cero. En tactil tambien hay puntos sin respuesta. No se infiere la causa solamente de los movimientos del cursor del video.

La correccion contiene la marca dentro de su cabecera izquierda, mantiene un ancho minimo del control y hace que su enlace ocupe toda la superficie. El manejador local acepta el contenedor completo y sigue interceptando el evento antes de Scoop, para evitar dos alternancias. Enter conserva el clic nativo del enlace; Espacio se implementa localmente, evita scroll y descarta repeticion por tecla mantenida. Se anuncian rol de boton, nombre y aria-expanded/aria-controls.

## Archivos y alcance

- Styles/menu-vertical-responsivo.css: position:relative/overflow:hidden solo en la cabecera izquierda del shell; flex:0 0 44px en el control y enlace de ancho/alto 100 %. No se cambia el CSS del plugin.
- js/inicio/menu-vertical-responsivo.js: manejarClickMenu usa closest sobre #scoop .sidebar_toggle; manejarTeclaMenu procesa Espacio solo en los enlaces de esos controles. establecerEstado actualiza la semantica accesible. El estado y las reglas de breakpoint existentes se conservan.
- Defaul/WebFormInicioDocuarchiGestion.aspx: referencias CSS/JS propias con version 20261220-shell-click1. Es versionado de assets; no implementa una cache de resultados.
- El empaquetador DOC-135 incluye la pagina, el CSS y el JS y exige las dos referencias versionadas. Sus Content ya existian en el proyecto: inventario del paquete, 13 Compile/24 Content.

No se modifican Scoop, Bootstrap Table, framework, backend, permisos, Web.config, ClassAlmacenamiento o DLL instalada. No se agregan controles/frameworks. Se conserva el enlace existente y su compatibilidad con el plugin.

## Flujo final

```text
[Pagina del shell / iniciar]
 -> sincronizarVista -> establecerEstado(menu, vistaReducida())
 -> registrar click y keydown en captura; resize y load del iframe existentes

[Click sobre enlace, icono, borde o espacio interno del control]
 -> manejarClickMenu(evento)
 -> closest("#scoop .sidebar_toggle")
    -> fuera del shell: continuar con el comportamiento del control original
    -> dentro: alternarMenu(evento)
       -> preventDefault + stopImmediatePropagation
       -> establecerEstado(menu, !da-menu-cerrado)
       -> clase, margenes y aria coherentes; el iframe conserva su documento

[Enter sobre el enlace]
 -> clic nativo -> mismo recorrido de click, una alternancia
[Espacio sobre el enlace]
 -> manejarTeclaMenu
    -> repeticion: impedir scroll/propagacion y no alternar otra vez
    -> primera pulsacion: alternarMenu -> mismo estado

[Resize / carga de otro modulo]
 -> sincronizarVista existente
 -> centro de trabajo oficial: breakpoint 1199; otros modulos: 992
```

No hay Controller/Service/Repository ni SQL nuevos en este flujo; la correccion es de presentacion y eventos del shell. No se agregan codigos HTTP ni se altera el documento visualizado.

## Verificacion

tests/shell-menu-toggle.browser.test.cjs contiene seis casos. Reutiliza la cabecera real del ASPX, el orden de estilos enlazados e incrustados, Scoop original y la configuracion de scrope extraida del JS existente. Las paginas del iframe son HTML sintetico servido por intercepcion del navegador, sin autenticacion, backend o documentos reales.

- Nueve puntos del control en 1280x900 y nueve con tactil en 390x844: un cambio por pulsacion y aria coherente. Marca visible en escritorio. Se comprueba que el nodo iframe, su documento y su contenido permanecen iguales, sin nuevas cargas.
- Enter, Espacio y tecla mantenida: una activacion, sin scroll. Icono SVG incluido. El cierre heredado, oculto por Scoop en esta configuracion, se verifica por evento DOM de compatibilidad; no se presenta como un nuevo control visible.
- Texto del header y control externo no cambian el estado local. Fuera de #scoop, Scoop conserva su manejador propio; la prueba no exige desactivar el plugin fuera del alcance de esta correccion.
- Transiciones de viewport 1280 -> 1100 -> 900 y cambio de ruta del iframe conservan los breakpoints existentes del centro de trabajo y de otros modulos.
- Pagina y assets del shell incluidos una sola vez en el candidato y referencias versionadas verificadas.

Resultado final conjunto: 129 pruebas Node/Chromium PASS, cero fallos/omisiones, incluidas las seis nuevas y las regresiones de consulta, avanzada, modales y TIF. Build aislado y pruebas compiladas: 1474 comprobaciones Gabinetes (229 GAB incluidas) y 175 SII PASS; dos pruebas de comportamiento/paquete PASS y candidato de 209 archivos. No se suman las corridas dirigidas como pruebas adicionales. Hashes protegidos y sintaxis/diff se verifican al cierre.

Las capturas sinteticas quedan fuera de Git en C:/Users/maum_/source/repos/.tmp/doc135-shell-click-evidence/. Se revisaron ambas anchuras y la marca en escritorio. Las fuentes de iconos de la fixture no representan una aceptacion visual de fuentes remotas. No es una E2E autenticada del sitio productivo ni acredita todos los modulos o un despliegue remoto. Los intentos previos de fixture incompleta y las aserciones ajustadas al comportamiento real de Scoop no se cuentan como aprobacion del producto; la reproduccion relevante incluye los estilos incrustados y confirma el hit-test sobre la marca antes del cambio.

## Publicacion y reversa

Publicar juntos la pagina Defaul/WebFormInicioDocuarchiGestion.aspx, Styles/menu-vertical-responsivo.css y js/inicio/menu-vertical-responsivo.js con la misma version 20261220-shell-click1. La correccion no requiere instalar una DLL nueva. Verificar el boton desde centro y bordes, teclado y viewport movil en el destino autorizado; no dar por desplegado desde las pruebas locales. Reversa: restaurar esos tres archivos y sus referencias previas conjuntamente.
