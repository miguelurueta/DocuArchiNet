# DOC-133: cierre manual confirmado del lote76

Fecha:2026-12-10, America/Bogota. Evidencia del usuario: `Grabación 2026-12-10 185909-CORRECTO.mp4`. Resultado funcional observado: **lote76 COMPLETADO y raíz99 COMPLETADA**, con994 archivos encontrados en el visor del expediente.

## Observación de la grabación

- Desde el inicio: Importación finalizada, lote76/COMPLETADO, Importación completada y mensaje «Lote verificado y cerrado por el servidor. Se conserva la auditoría y los documentos existentes».
- A5,69s y7,59s: carpeta AGOSTO2025, referencia99, estado COMPLETADA.
- Entre9,49s y11,38s: acceso Ver expediente disponible, junto al botón Cerrar.
- Desde13,28s hasta el final: el visor informa994 archivos encontrados y muestra el listado documental del expediente.

La ficha del lote muestra una carpeta y994 archivos originales. El vídeo dura21,17s y comienza después del cierre: esa duración no mide el tiempo de verificación. No se afirma que se hayan abierto visualmente los994 PDF uno por uno.

## Vínculo con la entrega

Fuente de aplicación: commitc70366f2, optimización del corte45. Comprobación local posterior00:01:01UTC del11 de diciembre (19:01:01 del10 en Bogotá): DLLadbae67196ee032aa042a08604fe0e8f0ba0f1ad900d3c339500d577babd41e7 y seis assets/1022 inputs compilados concordantes, respaldos disponibles y mantenimiento ausente. Esta comprobación lee hashes y evidencia del despliegue; no ejecuta el cierre ni autentica una sesión.

La prueba manual confirma el resultado funcional: el lote ya no permanece en PENDIENTE_VERIFICACION por el marcador histórico de raíz99 y el acceso al expediente encuentra los994 documentos. El mensaje previo de agotamiento305/994 quedó superado en esta ejecución.

Identidad del vídeo:10497836bytes,1110×850,30fps, SHA256 `000494369eb9baf284a0c7914a4b2d3ce518c437b04f7f23c7c9b7b258749e57`. El original permanece en Downloads y las muestras/hoja de contacto en `.tmp/doc133-video-manual-185909/`, excluidas de Git. No se incorporan imágenes o datos del listado al repositorio.

## Alcance de aceptación

Se registra aceptación funcional manual positiva del cierre76 y navegación al expediente. No se ejecutaron SQL de negocio, nuevas autenticaciones, reparaciones o almacenamientos desde herramientas durante esta revisión. No se inspeccionó el nuevo evento de auditoría ni se compararon sus IDs mediante SELECT en esta revisión; los fotogramas no sustituyen rollback real, concurrencia o E2E aislada completa. Se conserva72/78 y se añade esta evidencia a16.7, sin cerrar automáticamente el cambio completo.
