# DOC-132 — Nombre del listado documental por perfil

## Why

El usuario necesita presentar el nombre completo o segmentos del archivo original, con la opción Quitar extensión, en la columna NOMBRE del listado documental. Hoy la importación usa el nombre efectivo de almacenamiento también para comprobar el inventario, el índice y el gabinete. Cambiarlo indiscriminadamente alteraría destinos ajenos al alcance.

## What Changes

- Configuración opcional de perfil y resolvedor puro compartido por ensayo/preparación.
- Objetivo por archivo sellado en planes clásicos/segmentados y accesible por IDs durante la ejecución.
- Asignación posterior exclusivamente a registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO mediante operación DA del módulo de importación.
- Intención, reconocimiento, comprobación y recuperación explícitos sin volver a llamar al escritor.
- Matriz y caracterización antes del producto; ampliación de harnesses y E2E existentes.

## Capabilities

### New Capabilities
- `importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension`: configuración, composición y asignación del nombre del listado documental.

### Modified Capabilities
- Ninguna especificación principal se sustituye en esta etapa; DOC130/DOC131 conservan sus contratos.

## Impact

Modelos/JSON del perfil y plan, preparación, repositorio de importación, adaptadores, editor y comprobación/recuperación. Inventario exacto en design.md. Sin endpoint de renombrado, flags globales, otro ejecutor o DDL previsto. workflow/ClassAlmacenamiento.vb, archivo físico, índices del gabinete e índice del expediente permanecen intactos.

Ampliación autorizada el2026-12-03: la protección del escritor admite exclusivamente observar la excepción de su Catch cuando hay captura de importación, conteniendo cualquier fallo del diagnóstico y conservando el retorno original. Alcance y verificación exactos en D-09; no modifica el cuerpo de almacenamiento ni autoriza la E2E pendiente.

## Fuente y estado

Continuación2026-12-03: la tarea18.1 entrega la propuesta D-11/RQ-11 para corregir explícitamente índices ARCHIVO/TEXTO elegibles del mismo PDF antes del almacenamiento, con confirmación conjunta opcional de nombre para evitar el bloqueo circular. A diferencia del alcance original, esta capacidad requiere dos tablas RA nuevas y contratos operativos aditivos. Diseño, requisitos y tareas diferencian esa propuesta de la implementación anterior: ni el registro del plan ni su validación implementan edición, aplican DDL, modifican el escritor o acreditan la E2E17.4. La fuente Jira original permanece intacta.

[Contexto Jira original](specs/importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension/jira-context.md), preservado íntegro. El refinamiento sobre58834545 fue seguido por implementación local sobre9757ed07, compilación y regresión. La validación real autorizada completó45/45 tareas por cadena de ventanas sobre67/4133: un almacenamiento/reconciliación confirmados y PASS final de lectura/reapertura; correspondencia y título RA/DA comprobados. [Verificación final y límites](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md). Los segmentos conservan orden de aparición y separador original.

Estado posterior2026-12-03: implementadas localmente18.2–18.17 y conservada la caracterización de nombre. La edición de índices aún no está activada en IIS ni tiene aceptación real. Instalar las dos tablas, acreditar candidato y preparar/ejecutar una ventana nueva siguen separados del PASS local; ver tasks y `doc132-indices-implementacion-local-20261203.md`.

Estado posterior2026-12-04: implementación/esquema/activación e integración de índices18.19 acreditadas por cadena70/5156 y control físico independiente PASS. Corrección de reserva null activa en DLL9c265b51. Ventana propia4241d47b9bb5 PASS sobre78730b7f completa17.4: único almacenamiento A5157/documento5921/intento8020, recepción B5158 mientras A permanece INCIERTO y su retorno/raíz/índices se conservan; DLL definitiva restaurada/secretos liberados. [Aceptación final y matriz RQ-11](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-aceptacion-final-20261204.md) registra18.20 y límites locales/reales, sin reescribir STOPPED ni archivar o cambiar Jira automáticamente.

Continuación por grabación140117:20.1–20.6 corrigen causa cerrada de nombre/foco/formulario conjunto/caché; reproducción inicial y regresión19nativos/base2/20Chromium/55cliente PASS. DLL97671274/PDB4df79cf9 activados bajo pausa explícita sólo de esta aplicación, con cuatro respaldos/ACL, mantenimiento retirado y sitio200; sin nuevas operaciones sobre68/4141.126/126 tareas. [Acta de la interacción y despliegue](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-grabacion140117-correccion-conjunta-20261204.md) conserva el impedimento anterior del monitor IIS, la autorización posterior y los límites de no haber ejecutado una E2E nueva del archivo del usuario.
