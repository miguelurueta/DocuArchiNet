# DOC-137 — Pruebas y evidencia

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Clasificación: cross_cutting.

## Evidencia requerida

La continuación actual sólo refina documentación. El plan activo de tasks.md contiene 34 tareas sin ejecutar y sus orígenes D/RQ; la propuesta anterior de 28 tareas queda referenciada como historial, no como lista paralela. Las pruebas futuras de producto se mantienen abiertas.

La revisión documental acreditó formato atómico, cobertura de 12 decisiones y 12 requisitos, 29 escenarios específicos y OpenSpec estricto válido. La auditoría de refinement tiene 14 comprobaciones PASS y una FAIL: refinement:approved, porque no se registró aprobación del borrador. Esto no acredita compilación, sesión IIS, E2E ni cambios funcionales.

## QA/E2E WebForms

La implementación no está autorizada por la petición actual. No se ejecutaron nuevas E2E autenticadas, consultas SQL, llamadas SII o despliegues. Si se solicita esa etapa, leer tools/e2e/AGENT-RUNBOOK.md, reutilizar arnés y preparar ambiente/cuenta/datos/efectos antes de solicitar una autorización realmente faltante. No utilizar fixtures o permisos consumidos de otros DOC.

Unitarias/compiladas, build aislado y E2E tendrán resultados separados. Se comprobaron diez hashes de fuentes/runtime de la línea base sin modificaciones, incluyendo ClassAlmacenamiento.vb, Web.config y DLL activa. La revisión documental detallada está en 06-RevisionPlan.md.
