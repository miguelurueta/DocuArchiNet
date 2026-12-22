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

## Recuperación de confirmación

La consulta de preparación indica si esta ventana conserva el inventario local. Si hay un plan referenciado, incluso con preparación vencida, consulta su confirmación antes de proponer otra revisión. Un lote existente se abre en consulta; no inicia su coordinación ni transfiere originales por asociación automática.

El panel de confirmación ofrece consultar, confirmar la misma revisión o seleccionar originales para otra revisión según la decisión del servidor. Reintentar exige confirmación del usuario y no encadena recepción, creación ni almacenamiento. Una respuesta perdida conserva el plan y vuelve a consulta. Un servidor anterior sin decisiónVersion nunca concede la salida negativa.

## Recorrido manual disponible

Actualizar la aplicación local con Ctrl+F5, consultar el lote y elegir Ver acciones → Revisar recepción en el archivo. El servidor ofrece verificar el completo, cerrar el intento o resolución asistida según su evidencia. Reenviar requiere una capacidad posterior y seleccionar el mismo original; nunca se encadena al cierre. En el caso histórico lote 85/archivo 14972 corresponde resolución asistida, no desbloqueo por ausencia del temporal.

## Ajuste tras revisión manual del 22 de diciembre

Un intento histórico sin acciones acreditadas muestra PROTOCOLO_NO_ACREDITADO aunque el lote esté detenido. La explicación indica revisión asistida, diagnóstico del archivo y referencias para soporte; actualizar la revisión o reanudar el lote no resuelve ese intento incierto. No se agrega una acción de liberación ni se presenta el histórico como recuperable. Se versiona sólo el script principal para servir el texto actualizado.

## Creación: decisiones explícitas implementadas — 2026-12-22

Revisar creación consulta el intento activo de la carpeta. El panel identifica lote, carpeta e intento y muestra solo mensajes del catálogo local. Una identidad observada permite verificar el expediente existente mediante ReconciliarRecurso; la falta de identidad conserva resolución asistida sin botón de creación. Una reserva estructural sin inicio solicita actualizar el lote; Retomar creación conserva su predicado auditado y consentimiento. La capacidad caduca ante cambios de lote, intento o revisiones. El foco se aplica después de reconstruir contenido y pie, con diseño existente a 390 y 1280 píxeles. La compatibilidad con servidores sin versión se mantiene.

## Reevaluación de índices rechazada implementada

Revisar índices rechazados consulta una capacidad ligada a lote, archivo y revisiones. Reevaluar índices sin almacenar requiere confirmación explícita y no incluye edición manual. Los mensajes proceden de un catálogo local cerrado. Ante respuesta perdida se conserva una referencia separada de la recuperación de recepción y se ofrece Consultar resultado de reevaluación; recarga y consulta no vuelven al proveedor. El éxito actualiza el estado para que Almacenar archivo sea otra decisión. Un nuevo rechazo conserva recepción y expediente. Panel y teclado comprobados a 390 y 1280 píxeles. Clientes con servidor sin reevaluacionValoresVersion no emiten operaciones nuevas.

## Acciones V2 y cierre — tareas 10–11

Ver acciones permite revisar el intento y, con capacidad vigente, elegir Cerrar intento sin guardado para PREPARADO o Confirmar documento observado para RETORNO_OBSERVADO. AUTORIZADO sin retorno conserva diagnóstico y bloqueo. La confirmación requiere consentimiento propio; un documento devuelto al solicitar cierre se muestra como documento confirmado con sus IDs. No hay otro modal, framework o control compartido.

Una respuesta perdida conserva una referencia pública del intento y ofrece Consultar resultado documental. Recargar el componente restaura esa referencia, nunca una orden ejecutable. Un resultado todavía no confirmado mantiene el bloqueo local. Si falla la lectura tras un acuse positivo, la referencia sigue disponible. El cierre del lote y continuar otros recursos conservan botones, confirmación, límites y resultado por clave existentes.
