# DOC-137 — Revisión de la parte pública de 7.7

**Auditoría estática aprobada; no es una prueba E2E anónima de un documento.** Se revisaron 17 archivos de entradas públicas, visores, servicio de consulta pública, Global.asax y Web.config. Sus contenidos normalizados por fin de línea coinciden con el estado anterior a la implementación DOC-137 (2c44740d40e6406c990ac3de838add95e972bbae). No se registró el nuevo componente de continuidad autenticada en esas entradas o sus dependencias directas inspeccionadas.

## Recorridos encontrados

- Publico/WebFormDefaultPublico.aspx recibe path_confir e inicializa el contexto del módulo público. Utiliza el usuario técnico CONSULTAPUBLICO, distinto del login personal de Workflow.
- Publico/WebFormConsultaPublico.aspx necesita ese contexto público inicializado.
- Los visores WebFormDaVisorExternoPublico y WebFormDaVisorVersionPublico utilizan las claves existentes DA_IMAGEN y DA_GABINETE_CONSULTA. El nombre Público no acredita por sí solo que un documento se pueda abrir anónimamente desde una URL directa sin contexto.
- El diseño de fase 1 excluye incorporar el script de renovación autenticada a visores públicos o masters globales. La inspección mantiene esa separación; no demuestra por sí sola un recorrido funcional público completo.

## Dependencias ya ausentes

Los scripts js/Publico/WebFormDefaultPublico.js, js/Publico/WebFormConsultaPublico.js y js/Publico/web_form_consulta_publica.js están referenciados pero no existen en este repositorio, tampoco en el corte anterior a DOC-137. Esta observación no demuestra qué archivos tenga una instalación externa. No se añadió una implementación de otro módulo para sustituirlos ni se atribuye su ausencia a DOC-137.

## Resultado y condición pendiente

No se lanzó IIS ni un navegador público, no se enviaron HTTP/SQL y no se modificaron datos, código productivo o configuración. La regresión autenticada de consulta, PDF/TIF, selección, detalle y exportaciones ya tiene su evidencia real en 11-PDFYTransporte-20261226.md y 12-PDFYTransporteResumen.json. La recuperación SII posterior está acreditada en 26-Recuperacion5251Verificada-20261226.md.

Para completar la parte funcional pública de 7.7 falta confirmar si se usa en esta entrega. Si aplica, hace falta la URL local configurada y un documento público de prueba disponible. Si el usuario confirma que no se usa, podrá documentarse No aplica para esa parte. No se crea ni publica un enlace a un documento privado para forzar el escenario y no se infiere No aplica por silencio.

DOC-137 permanece en **33/34**, con 7.7 y aceptación manual pendientes. No se marca una E2E pública aprobada ni se cierra Jira. [Inventario, hashes y dependencias directas](29-LimiteConsultaPublicaResumen.json).
