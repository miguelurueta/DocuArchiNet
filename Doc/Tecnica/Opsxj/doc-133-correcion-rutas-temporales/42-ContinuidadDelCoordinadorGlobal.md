# DOC-133: capacidad por archivo en la continuación global

Fecha:2026-12-10. Estado: **LOCAL_GLOBAL_CONTINUITY_INSTALLED_VERIFIED**. Instalación finalizada21:09:39UTC, comprobación independiente21:09:48UTC.66/71 tareas y cinco pendientes de aceptación real.

## Defecto observado y reproducido

`Grabación 2026-12-10 154703-no-continua-ya-no-mas.mp4`,74,13s, muestra dos inicios de Continuar importación. Se consulta el lote76 y se vuelve a pausa, sin mostrar otra fase. El contador permanece619/994 documentos guardados,375 pendientes,994/994 recibidos y1/1 expedientes. El estado sigue PENDIENTE_VERIFICACION; la raíz mostrada es99/expediente717/INCIERTO. No aparece un rechazo nuevo del escritor ni una referencia a un PDF que falle durante esta ejecución.

El corte41 corrigió la presentación de la acción individual. Quedaba un defecto en el recorrido global: choose construía el modelo de acciones sin continuidadSegura ni revisión de lectura de las raíces, y readFocal/readAll no obtenían una capacidad por archivo. accionesRecurso exigía esa capacidad cuando permanecía incertidumbre. Por tanto, los recibidos pendientes no podían seleccionarse y la ejecución terminaba SIN_AVANCE_DISPONIBLE. El caso unitario con una capacidad vigente falla antes del cambio con cero efectos y pasa después. No se ha deducido una corrupción de datos ni solicitado SQL de desbloqueo.

## Implementación y contratos

| Función en ImportacionCarpetas.js | Cambio | Garantías |
|---|---|---|
| crearCoordinacion.choose | Recibe continuidadSegura del snapshot y la revisión actual de raíces. | Conserva accionesRecurso y su denegación sin capacidad vigente; no transforma INCIERTO/COMPLETADO en pendiente. |
| acreditarSiguientePendiente(snapshot, consume, selection) | Tras la lectura integral/focal, consulta ConsultarContinuidadSegura para cada candidato necesario hasta encontrar uno elegible. | Consulta focal por archivo, mismo lote/revisión, IDs/revisiones de archivo y raíz, estado, paginación y caducidad; carga sólo la capacidad del ID acreditado. |
| leer del coordinador | Envuelve readFocal/readAll con la acreditación del siguiente candidato. | Repite la consulta tras cada fase; no conserva la capacidad anterior después de cambiar revisiones. |
| crearCoordinacion.read | Pasa al lector un contexto local con los IDs apartados por la decisión de continuar con los demás. | No vuelve a elegir el original no disponible que el usuario apartó; no agrega esos IDs al contrato HTTP ni los convierte en resultados confirmados. |
| capacidadContinuidad | Rechaza también una fecha no interpretable. | Se conservan todas las comparaciones de identidad/revisión y vencimiento. |

Cada consulta de capacidad consume el presupuesto existente de lecturas. El candidato debe seguir NO_INICIADO/RECIBIDO, sin intento activo y con padre acreditable sin claim. Si el servidor lo excluye, se consulta otro candidato; una capacidad no se transfiere entre archivos. Una respuesta incompatible o vencida detiene antes del efecto. Se mantienen permiso SOLICITAR_AVANCE, independencia, escritor ausente, pausa, reautorización nativa, CAS y comprobación después del acuse. AvanzarLote conserva su contrato y sus guardas propias.

No cambian VB, SQL, DTO, permisos, tablas, escritor o codecs. No se libera una pausa automáticamente ni se usa el botón individual para lanzar toda la importación. La acción global sigue necesitando el clic explícito Continuar importación. Versión del controlador:doc133-continuidad-coordinada-20261210-1.

## Verificación

109 pruebas aprobadas, cero fallos/omisiones: núcleo/fixture de coordinación, independencia, continuidad individual/global, revisión/restauración visual, API, flujo final y alcance de instalación. Ocho casos de navegador del recorrido global verifican:

- Capacidad nueva antes de cada fase e integridad de hermanos incierto/confirmado.
- Nueva consulta/revisiones entre MATERIALIZAR_VALORES y ALMACENAR del mismo ID.
- Caducidad y revisión ajena con cero efectos.
- Candidato excluido sin adoptar la capacidad del siguiente.
- Acuse perdido: consultar resultado sin repetir ni iniciar otro archivo.
- Original ausente: decisión explícita para continuar con los demás y capacidad propia del siguiente.
- Inventario994/619:10213 fuera de la página visible, una operación confirmada y pausa antes de otra;620 guardados/374 pendientes en el fixture.

Son pruebas de navegador/núcleo con servicios simulados; no prueban que los375 archivos operativos ya hayan sido procesados ni sustituyen la E2E autenticada. No se ejecutaron SQL, autenticación de aplicación o almacenamiento operativo desde herramientas en esta revisión.

Build completo aislado:0 errores/309 advertencias. DLL candidata `737132884f6ca85ad414c73aa1620bc2f9db28701cbb29778e83d72bc2d83b75`; retorno compatible `dc0520be8e76f919d96e3302fe3e164ea1314673e7e2a270816ecf5660493b3c`. Lectores de cuatro protocolos en ambos binarios y60 vectores nativos de dirección aprobados. Sin cambios de fuentes VB; no se repitió la suite nativa completa de comportamiento.

## Instalación y aceptación

Ventana propia475a1151b4ddcf6db374326eb9033553 y paquete684671b7f5ac8a8e295c37cb26fc0b08 autorizados/consumidos: PASS/committed. Se verificaron seis assets instalados,1015 inputs compilados,12 respaldos originales y12 copias compatibles. Baseline be906b1e... preservada; retorno compatible dc0520be.... Tres observaciones AppDomain cero bajo mantenimiento propio antes de instalar, mantenimiento retirado y tres GET públicos HTTP200 con controles de acceso. Identidad/ACL de ICWork conservadas. Cero SQL/login/operaciones documentales y sin reiniciar pool. No reutiliza3a73 ni ventanas históricas.

Prueba manual posterior: Ctrl+F5, consultar lote76 y Continuar importación. Debe comenzar la siguiente fase permitida y aumentar el contador cuando se confirme el almacenamiento. Pausa, acuse ambiguo, original no disponible o rechazo deben conservar lo confirmado y detener/consultar según el contrato. No declarar procesados10213 o los375 con pruebas simuladas, instalación o un contador anterior; continúan pendientes8.6,14.3,14.4,15.3 y15.4.
