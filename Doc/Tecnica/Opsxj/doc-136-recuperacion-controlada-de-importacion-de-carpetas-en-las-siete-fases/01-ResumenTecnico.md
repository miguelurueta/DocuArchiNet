# DOC-136 — Resumen técnico

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Objetivo

Recuperar la importación de carpetas mediante decisiones verificables en sus siete fases, manteniendo documentos/expedientes confirmados. El diseño separa consulta, confirmación, cierre sin efectos y un nuevo intento. Una incertidumbre que carece de prueba suficiente sigue en resolución asistida; no se simula una recuperación completa.

## Alcance y compatibilidad

Impacto cross_cutting, perfil legacy-webforms-vb. Se reutilizan ASMX/ASHX, DTOs, servicios y tablas del módulo. La prioridad es recepción y diagnóstico. ClassAlmacenamiento.vb, Web.config, conexiones globales, controles compartidos, SII y DOC-135 no cambian. No se necesita DDL. Diseño trazado por D-01 a D-16 y RQ-01 a RQ-16. Estado: diagnóstico y recepción protegida implementados y verificados localmente (tareas 1.1, 2.1–2.4 y 3.1–3.3). La auditoría de protocolo y la carrera tienen implementación/pruebas nativas, con validación MySQL todavía abierta en 3.4/3.5. El backend y los endpoints de recuperación de recepción están implementados y probados de forma aislada; la UI de recepción también está implementada y validada en Chrome sintético; la integración SQL y las demás fases siguen abiertas. Sin despliegue.

## Recepción en pantalla — 2026-12-22

La recuperación de recepción está integrada en la interfaz existente, con 23 de 60 tareas acreditadas. Incluye revisión de capacidades, verificación del PDF completo, cierre condicionado sin efectos, reselección y envío posterior explícito. Conserva referencias mínimas ante respuesta perdida y las consulta al volver a abrir. Las tareas SQL y E2E autenticada continúan abiertas; el código no está desplegado ni publicado.

## Preparación y confirmación — 2026-12-22

Seguimiento actual: 27 de 60 tareas acreditadas. Se agregaron 7.1, 7.2, 7.4 y 7.5: continuidad local distinguida de inventario perdido, recuperación del lote por plan, decisión de reintentar el mismo plan y nueva revisión sólo cuando el servidor acredita vencimiento sin lote. El SQL de consulta ya serializa por plan, pero 7.3 y 7.6 siguen abiertos hasta ejecutar su comportamiento concurrente contra MySQL aislado. Las fases 8–11, la validación SQL de recepción y la E2E autorizada continúan abiertas.

## Candidato para revisión manual — 2026-12-22

Seguimiento actual: 35 de 60 tareas acreditadas. Se ejecutaron 15 casos de integración SQL de recepción/confirmación en un contenedor MySQL 5.7 propio, con esquema del módulo vacío y datos sintéticos. Quedan acreditadas 3.4, 3.5, 4.4, 5.2, 5.7, 7.3 y 7.6. El candidato de 12.2 contiene siete archivos de servidor/cliente con manifiesto de hashes y diez entradas Compile verificadas.

El sitio local fue encontrado con una DLL que ya contiene los endpoints nuevos y las propiedades de protocolo; el agente no la reemplazó. Se comprobó el script servido y el POST anónimo de consulta respondió HTTP 401/SESION_REQUERIDA. Está disponible para revisión manual autenticada por el usuario. Esto no es aceptación final ni E2E: 12.3 sigue abierta, por instrucción de probar manualmente antes. Las fases 8–11 siguen abiertas.

## Avance vigente de importaciones nuevas — 2026-12-22

Bloques 1–11 implementados o conservados y verificados al nivel descrito en 05-PruebasEvidencia.md. En este último avance se exponen las capacidades V2 y la confirmación explícita del retorno conocido; cierre y continuidad mantienen su lógica previa. No se cambia ClassAlmacenamiento.vb, configuración global ni el caso histórico. La implementación local no equivale a instalación ni aceptación manual. 12.1 (matriz SQL integral) y 12.3 (E2E autenticada posterior a la revisión manual) continúan pendientes. Las tareas históricas 5.8–5.21 están aplazadas por decisión del usuario.
