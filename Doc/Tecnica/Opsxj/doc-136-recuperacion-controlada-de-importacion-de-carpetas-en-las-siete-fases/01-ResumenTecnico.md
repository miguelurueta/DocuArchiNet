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

## Decisión de alcance — 2026-12-23

El usuario aclara que los intentos anteriores de importación de carpetas corresponden a pruebas y que no existe una necesidad de recuperar importaciones históricas de producción en este cambio. Por esa razón se cancela, en lugar de aplazar, la ampliación de resolución asistida histórica 5.8–5.21. Sus catorce tareas se conservan como decisiones canceladas, fuera del listado ejecutable y de los criterios de cierre de DOC-136; no se marcan como implementadas.

La recuperación del flujo actual y sus validaciones se mantienen. También se conservan los diagnósticos, las comprobaciones que rechazan evidencia insuficiente y las pruebas ya ejecutadas. La decisión no elimina lotes, intentos, archivos ni auditoría, y no cambia código de producto. La matriz SQL integral, E2E autenticada y validación de despliegue/cierre pendientes se refieren al alcance vigente, sin exigir un cierre de intentos históricos.

Seguimiento vigente: 60 tareas ejecutables, 56 completadas y cuatro pendientes (12.1, 12.3, 12.6 y 12.7). Las catorce tareas canceladas no se cuentan como completadas ni bloquean el cierre. Los recuentos y referencias a aplazamiento del 22 de diciembre son evidencia de la decisión anterior, sustituida por esta aclaración. No se han ejecutado nuevas pruebas de producto ni actuaciones en producción en esta actualización documental.

## Estado de validación — 2026-12-23

12.1 completada con 40 casos SQL aislados y staging/guardias reales según el alcance y límites de 05-PruebasEvidencia.md. 12.6 completada con lectores de dos DLL, siete archivos restaurados por guardián independiente y cuatro pruebas negativas, todo en carpeta privada. Se mantienen la DLL activa y las superficies protegidas. No hay cambios de producto en este avance ni recuperación histórica nueva.

58 de 60 tareas completadas. Quedan 12.3 (E2E autenticada posterior a la prueba manual, con ambiente y cuenta autorizados) y 12.7 (cierre documental posterior). Las catorce tareas históricas están canceladas, fuera del cómputo ejecutable. DOC-136 sigue abierto; la matriz SQL no se presenta como E2E ni como prueba productiva.
