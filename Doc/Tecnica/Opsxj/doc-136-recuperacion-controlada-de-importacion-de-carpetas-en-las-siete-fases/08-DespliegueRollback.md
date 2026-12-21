# DOC-136 — Despliegue y rollback

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Condiciones de actualización

La entrega requiere un paquete de servidor/cliente compatible y prueba de inclusión de nuevos archivos en el proyecto. El control de reclamación de recepción debe estar activo en todos los receptores cooperantes antes de autorizar cierres negativos; las solicitudes antiguas deben drenarse y el protocolo debe quedar identificable en auditoría. No se usa una espera arbitraria como prueba de drenaje. El permiso de despliegue no forma parte de esta planificación.

## Reversión sin pérdida de evidencia

La reversión no borra filas, no elimina originales ni reinicia estados para volver a importar. Se preservan auditorías y referencias de intentos nuevos. Un runtime anterior que no entiende el protocolo no puede procesar sus reclamaciones; debe mantenerse su consulta y diagnóstico o detenerse esa operación de forma explícita. Las superficies globales y ClassAlmacenamiento.vb conservan sus hashes. No se ejecutó despliegue ni rollback en el entorno real.
