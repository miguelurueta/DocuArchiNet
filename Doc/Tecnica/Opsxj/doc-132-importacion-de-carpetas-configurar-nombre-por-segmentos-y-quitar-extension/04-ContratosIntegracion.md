# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

Se reutilizan contratos de perfil/plan y endpoints de ensayo, preparación y recuperación; no se publica un endpoint de nombre libre ni otra reserva documental. El escritor usa DA y el listado RA: se exige identidad física acreditada, tabla base InnoDB y capacidad de longitud/charset. CHAR con espacios finales se rechaza porque no satisface la comparación exacta; VARCHAR/TEXT mantienen esos espacios. Sin correspondencia demostrada se bloquea antes del escritor. La equivalencia real de esta instalación aún no fue probada.

[Acta y límites de implementación](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-implementacion-local-20261202.md). IIS actualizado con autorización; ventana real detenida. Ver [resultado y recursos conservados](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-ventana-autorizada-20261202.md#resultado-real-stopped-sin-retry). Sin aceptación E2E integral.
