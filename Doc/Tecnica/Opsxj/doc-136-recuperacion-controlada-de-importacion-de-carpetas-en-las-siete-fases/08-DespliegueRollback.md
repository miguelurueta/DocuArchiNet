# DOC-136 — Despliegue y rollback

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Condiciones de actualización

La entrega requiere un paquete de servidor/cliente compatible y prueba de inclusión de nuevos archivos en el proyecto. El control de reclamación de recepción debe estar activo en todos los receptores cooperantes antes de autorizar cierres negativos; las solicitudes antiguas deben drenarse y el protocolo debe quedar identificable en auditoría. No se usa una espera arbitraria como prueba de drenaje. El permiso de despliegue no forma parte de esta planificación.

## Reversión sin pérdida de evidencia

La reversión no borra filas, no elimina originales ni reinicia estados para volver a importar. Se preservan auditorías y referencias de intentos nuevos. Un runtime anterior que no entiende el protocolo no puede procesar sus reclamaciones; debe mantenerse su consulta y diagnóstico o detenerse esa operación de forma explícita. Las superficies globales y ClassAlmacenamiento.vb conservan sus hashes. No se ejecutó despliegue ni rollback en el entorno real.

## Alcance del bloque de diagnóstico

El bloque verificado solo incorpora el archivo VB de diagnóstico al Compile del proyecto y el catálogo aditivo del cliente. No incluye DDL ni nuevas acciones de recuperación. La compilación y pruebas se hicieron con salida temporal; no se copió a producción ni a bin local. El runtime decidirá la ubicación del JSONL con Server.MapPath(~/). El usuario de IIS necesita escritura en esa carpeta privada; si no está disponible se registra el estado interno NO_DISPONIBLE sin conceder reintentos. No se cambian permisos automáticamente.

Los archivos de diagnóstico son evidencia de soporte; no son backups y no se usan para inferir ausencia de documentos. El límite de 256 KiB corresponde a cada operación, sin retención automática. Su mantenimiento debe conservar la evidencia requerida y realizarse fuera de las transacciones de importación.
