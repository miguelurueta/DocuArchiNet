# DOC-135: estados de lectura en Versiones

Fecha: 2026-12-18. Tarea 16.15 / UI-VERSIONS-STATES-01. Solo ambiente local.

Versiones abre inmediatamente con Consultando versiones. Si no hay registros, muestra Este documento no tiene versiones registradas en un modal compacto. Si hay registros, mantiene lista y visor; los fallos de lectura muestran un error dentro del modal y permiten cerrar/reabrir. No se identifica ausencia de versiones como error ni se deja el visor grande en blanco.

## Cambio localizado

Doc135LoadVersions en WebFormDaPrincipal.js adapta la presentacion y reutiliza los modales/tabla/callbacks del componente existente. JSVesrionDocumento agrega LoadReadPresentation opcional despues de crear su modal; show_version_document_visor agrega ReadVersionPreview opcional. Sin estas funciones, conserva el codigo anterior. Son tres lineas funcionales/comentario agregadas al componente compartido, sin cambiar sus defaults. Las siete paginas consumidoras versionan gestion_version_documento.js como 20261218-doc135-versions1; solo Gabinetes aporta el adaptador y CSS. WebFormDaPrincipal.js usa la misma version. El empaquetador verifica coherencia en los siete consumidores.

Las lecturas siguen los mismos ASMX y parametros con JSON.stringify y plazo AJAX de 15 s. Un ticket por fila/gabinete/generacion impide doble apertura y descarta respuestas despues de cerrar o cambiar contexto. Cerrar aborta XHR propios; no garantiza cancelar SQL. El preview comprueba el ID en la tabla de versiones y su secuencia antes de asignar el URL recibido. Una respuesta anterior no llena el iframe de la siguiente apertura. Los errores internos/responseText no se copian al usuario; Versiones no tiene un catalogo GAB nuevo ni nuevos codigos HTTP.

Se conservan visor y acciones del componente; post-body actualiza la presentacion cuando los callbacks agregan/quitan filas. La prueba utiliza insert/remove de la tabla de componente, sin escribir versiones reales. La lectura positiva del visor utiliza su callback existente con respuesta ASMX controlada. No se valida escritura/restauracion/eliminacion documental por esta prueba ni se modifican esas operaciones.

CSS limitado a #modal_version_document.doc135-versions: cabecera/cierre alcanzables, texto de estado, layout en columnas o apilado y cuerpo con scroll cuando el iframe es corto. La tabla/visor mantienen altura util; el foco y bloqueo de scroll del padre se restauran mediante el mecanismo local previo. La tabla compartida, Bootstrap/framework, almacenamiento, VB, Web.config y DLL activos no cambian.

## Validacion

- Regresion previa: la prueba nueva falla porque no existe estado de carga mientras espera metadatos. Se conserva red.log.
- Version final: 99 pruebas Node/Chromium PASS, cero fallos/skips, incluidos contratos globales y cinco pruebas del arnes. Cuatro casos nuevos cubren estados, cierre/aborto, visor tardio y defaults del componente compartido. Se conserva el resultado intermedio y la correccion de la fixture para esperar hidden en vez de 100 ms fijos, porque ahora el modal se abre durante la carga; las aserciones originales de cierre/contexto se mantienen.
- Cinco pruebas dirigidas de Versiones pasan tambien con capturas sinteticas y alturas de lista/visor: 1280x900, 390x844 y 844x390, dentro de iframe. Carga, error funcional, red, timeout, vacio, recuperacion, puntero/Escape, foco, contexto y respuestas tardias se ejercitan con frontera ASMX controlada.
- IIS real / yadira.duque-abo / MERCANTIL: 40 comprobaciones PASS. Navegacion normal y documento de la consulta vigente; tres aperturas en los mismos tamanos, seis lecturas (metadatos/lista), carga observada en las seis solicitudes y resultado empty real. Se comprueban resumen accesible, cantidad, modal compacto, cierre visible, foco y scroll del padre, filas/seleccion/generacion conservadas y ausencia de reconsulta documental. Cero solicitudes bloqueadas/postbacks/errores JavaScript. No se sustituyen respuestas ni se crean versiones para forzar el caso positivo.
- Reutilizacion: assertVersionReadState incorporado al arnes existente de acciones de lectura y vistas hijas. La primera sonda privada necesitaba recargar ese modulo en cache; su fallo del conductor queda preservado. No acredita un fallo de producto ni se suma como PASS.
- Validacion de proyecto: 12 entradas Compile/18 Content y versiones de cache coherentes. OpenSpec estricto y diff-check forman parte del cierre; no se afirma un nuevo build VB ni un paquete productivo publicado.

Evidencia privada: C:/Users/maum_/source/repos/_build/doc135-versions/final-regression.log; visual.log y visual/ready-*.png (datos sinteticos); iis-1797629399388/result.json y versions-0/1/2.png (capturas del modal con titulo/ID/lista/visor enmascarados). result.json incluye hashes de ASPX, main JS, componente compartido y DLL activa. SHA256 DLL: e8c8b0ef860074fc0cf58cc55f28a50028d15503a8ce7035aef1bc2826b871cc. Sin credenciales, cookies, conexion o respuestas con documentos en la evidencia compartida.

## Limites

16.15 queda completa en los niveles declarados. El documento real de IIS no tiene versiones; positivos/errores/timeout y preview tardio son de componente. La regresion autenticada de los otros seis consumidores sigue pendiente en 14.16; solo se verifican defaults y cache por contrato. 16.17/16.18 avanzan parcialmente, sin cerrar fechas, diagnostico privado, carga, aceptacion integral ni produccion. No se ejecutan importaciones SII, ediciones, borrados, adjuntos, restauraciones, DDL o despliegues productivos.
