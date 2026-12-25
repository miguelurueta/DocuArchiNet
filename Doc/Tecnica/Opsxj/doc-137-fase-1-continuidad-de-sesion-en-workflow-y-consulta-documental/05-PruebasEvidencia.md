# DOC-137 — Pruebas y evidencia

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Clasificación: cross_cutting.

## Evidencia requerida

Regresión actual: 659/659 pruebas locales PASS; fixture .NET de sesión 100 aserciones PASS; fixture compilada de criterios/diagnóstico SII 177 aserciones PASS. Build candidato aislado y cinco hashes protegidos coincidentes. El [acta de IIS](../../../Actualizacion/Sesion/Validacion/Fase01/06-E2EIISLocal.md) conserva los intentos detenidos y la confirmación final, sin convertirlos en un único PASS global.

## QA/E2E WebForms

El usuario autorizó lectura/logout con YADIRA.DUQUE-ABO en el laboratorio propio. Se mantuvo sesión 610008 ms con 23 renovaciones; la consulta independiente continuó tras cerrar principal y el logout invalidó ticket/Session. ResolveCapabilities devolvió 401/código/significado/referencia antes de otra renovación. La confirmación visual final pasó 18/18 controles y mostró 5 documentos. Hubo un bloqueo de CDN del arnés en la corrida larga, corregido para la confirmación breve.

Evidencia por capas y límites: no se ejecutaron importaciones reales, recuperación incierta mutable, varias horas SII o aceptación completa de PDF/TIF/exportación. Manual QA pendiente y DOC abierto: 28/34 tareas verificadas. Sitio/pool de laboratorio detenidos; sin despliegue productivo. Se conservaron runtime principal, writer, configuración y lectura ReadOnly. El documento 06-RevisionPlan.md corresponde al historial documental anterior.
