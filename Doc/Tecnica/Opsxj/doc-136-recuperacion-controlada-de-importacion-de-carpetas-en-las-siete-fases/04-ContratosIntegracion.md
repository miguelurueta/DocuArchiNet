# DOC-136 — Contratos e integración

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Contratos e integraciones

Se conserva RespuestaPerfilImportacion, POST, sesión, guardas CSRF y autorización en servidor. Los contratos propuestos de recepción contienen referencias y revisiones, una acción explícita y clave de operación; nunca aceptan token privado o ruta del cliente. Las consultas de capacidades no sustituyen revalidación antes de modificar. La confirmación del lote y la capacidad V2 reciben extensiones aditivas para conservar clientes anteriores. Las recuperaciones usan SQL parametrizado y auditoría de tablas existentes, sin funciones JSON ni DDL. La reevaluación de índices no cambia el contrato de campos editables ni el perfil confirmado. La compilación y el paquete deben incluir explícitamente cualquier archivo nuevo. D-01, D-03, D-05, D-08, D-09 y D-16 sustentan estas fronteras.
