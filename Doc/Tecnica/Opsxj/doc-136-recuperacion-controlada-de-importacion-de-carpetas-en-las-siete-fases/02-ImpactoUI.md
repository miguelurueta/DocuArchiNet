# DOC-136 — Impacto de interfaz

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Superficies UI

La vista existente de ImportacionCarpetas conserva su framework y navegación. Las acciones nuevas se ubican sobre el recurso y fase observados: verificar recepción, cerrar un intento acreditado, reenviar por separado, reevaluar valores rechazados y confirmar un retorno documental. La pantalla explica por qué no hay una acción segura. Consultar y revisar bloqueo no se rotulan como recuperación ejecutada.

## Validacion visual

La aceptación comprueba teclado, foco, modal responsive en móvil/escritorio y bloqueo de doble clic. Después de recargar se recuperan referencias y se consulta el servidor; no se persiste una cola ejecutable. Continuar otros recursos no oculta el pendiente excluido. Los cambios visuales son locales al componente y solo se justifican por las acciones de D-12/RQ-12. No se ha ejecutado QA de una interfaz DOC-136 todavía inexistente.

## Acciones de recepción implementadas

En archivos sin efecto documental, «Ver acciones → Revisar recepción» obtiene una capacidad del servidor. El panel local muestra el significado y código del motivo, ofrece verificar o cerrar únicamente cuando corresponde y explica que ninguna acción almacena un documento ni reenvía el PDF. Un rechazo elegible permite vincular el mismo original; nombre, tamaño y fecha local deben coincidir. «Enviar archivo(s)» es otra decisión y usa una clave nueva.

Las respuestas se proyectan sobre un catálogo cerrado de mensajes; no se muestra texto técnico arbitrario de la capacidad. El panel recibe el foco al terminar la consulta y usa botones nativos accesibles por teclado. El CSS queda bajo #doc111-importacion; capturas sintéticas y comprobaciones de límites a 390 y 1280 px acreditan que las nuevas acciones se mantienen dentro de la ventana. No cambia BootstrapTable, Scoop ni el framework.

Una recuperación sin confirmar muestra una consulta propia incluso si el recurso salió de la página filtrada. Un servidor anterior conserva el diagnóstico y deshabilita esa consulta, sin recibir llamadas a operaciones nuevas. Los filtros y el lote se conservan.
