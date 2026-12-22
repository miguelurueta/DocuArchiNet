# DOC-136 — Resumen técnico

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Objetivo

Recuperar la importación de carpetas mediante decisiones verificables en sus siete fases, manteniendo documentos/expedientes confirmados. El diseño separa consulta, confirmación, cierre sin efectos y un nuevo intento. Una incertidumbre que carece de prueba suficiente sigue en resolución asistida; no se simula una recuperación completa.

## Alcance y compatibilidad

Impacto cross_cutting, perfil legacy-webforms-vb. Se reutilizan ASMX/ASHX, DTOs, servicios y tablas del módulo. La prioridad es recepción y diagnóstico. ClassAlmacenamiento.vb, Web.config, conexiones globales, controles compartidos, SII y DOC-135 no cambian. No se necesita DDL. Diseño trazado por D-01 a D-16 y RQ-01 a RQ-16. Estado: diagnóstico y recepción protegida implementados y verificados localmente (tareas 1.1, 2.1–2.4 y 3.1–3.3). La auditoría de protocolo y la carrera tienen implementación/pruebas nativas, con validación MySQL todavía abierta en 3.4/3.5. El backend y los endpoints de recuperación de recepción están implementados y probados de forma aislada; la UI, la integración SQL y las demás fases siguen pendientes. Sin despliegue.
