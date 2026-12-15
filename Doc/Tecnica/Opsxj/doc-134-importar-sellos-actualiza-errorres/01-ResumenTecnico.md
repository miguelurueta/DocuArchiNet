# Diagnóstico y contexto de consultas SII — DOC-134

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Definir una corrección implementable que distinga consulta vacía, rechazo y token vencido, conserve mensajes/referencia y elimine resultados pertenecientes a otra tarea. El alcance y pruebas proceden del ticket y del prompt 14; los artefactos de implementación siguen sin ejecutar.

## Alcance y compatibilidad

D-01 a D-09 / RQ-01 a RQ-09 delimitan clasificador, cliente SII, DTO/ASMX, adaptadores JS/core/modal y telemetría. No se modifican almacenamiento, duplicados, endpoints legacy ni datos de negocio. Se conserva la experiencia moderna oficial, .NET Framework4.6.1, ExternalKey opaco y referencias autoritativas del servidor. Inventario en design.md; pruebas y bloqueos en 06-MatrizValidacion.md. El refinamiento aprobado no equivale a corrección desplegada o aceptación demostrada.

## Evidencia de esta fase

Baseline sobre 928e794c: 534 pruebas, 530 PASS, 4 FAIL, sin skip. B-01 identifica huellas históricas divergentes; B-02 identifica autorización/infraestructura real aún no acreditadas. No se ejecutaron importaciones ni peticiones al proveedor durante el refinamiento.
