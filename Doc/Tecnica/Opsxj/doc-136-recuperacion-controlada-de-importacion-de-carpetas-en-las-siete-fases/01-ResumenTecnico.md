# DOC-136 — Resumen técnico

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Objetivo

Recuperar la importación de carpetas mediante decisiones verificables en sus siete fases, manteniendo documentos/expedientes confirmados. El diseño separa consulta, confirmación, cierre sin efectos y un nuevo intento. Una incertidumbre que carece de prueba suficiente sigue en resolución asistida; no se simula una recuperación completa.

## Alcance y compatibilidad

Impacto cross_cutting, perfil legacy-webforms-vb. Se reutilizan ASMX/ASHX, DTOs, servicios y tablas del módulo. La prioridad es recepción y diagnóstico. ClassAlmacenamiento.vb, Web.config, conexiones globales, controles compartidos, SII y DOC-135 no cambian. No se necesita DDL. Diseño trazado por D-01 a D-16 y RQ-01 a RQ-16. Estado: diagnóstico de recepción implementado y verificado localmente (tareas 1.1 y 2.1–2.4). Las recuperaciones de las siete fases siguen en implementación. Sin despliegue.
