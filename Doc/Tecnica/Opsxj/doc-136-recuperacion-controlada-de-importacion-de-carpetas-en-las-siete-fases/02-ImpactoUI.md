# DOC-136 — Impacto de interfaz

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Superficies UI

La vista existente de ImportacionCarpetas conserva su framework y navegación. Las acciones nuevas se ubican sobre el recurso y fase observados: verificar recepción, cerrar un intento acreditado, reenviar por separado, reevaluar valores rechazados y confirmar un retorno documental. La pantalla explica por qué no hay una acción segura. Consultar y revisar bloqueo no se rotulan como recuperación ejecutada.

## Validacion visual

La aceptación comprueba teclado, foco, modal responsive en móvil/escritorio y bloqueo de doble clic. Después de recargar se recuperan referencias y se consulta el servidor; no se persiste una cola ejecutable. Continuar otros recursos no oculta el pendiente excluido. Los cambios visuales son locales al componente y solo se justifican por las acciones de D-12/RQ-12. No se ha ejecutado QA de una interfaz DOC-136 todavía inexistente.
