# DOC-131 — Diagnóstico persistente, refinamiento

- Ticket: DOC-131
- Cambio OpenSpec: doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

ConsultarDiagnosticosImportacion: DTO cerrado con nivel y padre/recurso/correlación opcionales, cursor estable y tamaño20/máximo100 limitado también por política. Servidor resuelve propietario/empresa/destino. Devuelve historia segura, disponibilidad y cursor; el estado actual procede de consultas existentes. Metadato HTTP aditivo diagnóstico no altera datos/HTTP de negocio. Clientes previos y ausencia de esquema preservados. SQL11 manual propuesto, sin DDL ejecutado.
