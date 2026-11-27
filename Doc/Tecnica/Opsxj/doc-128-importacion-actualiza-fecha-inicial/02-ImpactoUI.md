# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación local verificada; aceptación autenticada de DOC-128 no ejecutada.

## Superficies UI

El editor ofrece «Fecha indicada al importar» únicamente para fecha inicial del expediente y normaliza origen/tipo/etapa/formato. La obligatoriedad efectiva se muestra sin reescribir Obligatoria=false de reglas anteriores ni ensuciar un perfil por abrirlo.

La ventana de importación muestra calendario vacío con etiqueta «Fecha inicial de los expedientes» y ayuda «Se aplicará a todos los expedientes nuevos de esta importación». Revisión/recuperación distinguen fecha persistida de selección local. Cambiar fecha, perfil o inventario invalida plan, consentimiento y vigencia; una nueva selección usa nueva preparación/clave.

## Validacion visual

FI-12 debe comprobar teclado, móvil, error asociado al calendario, foco, grupos contraídos, botón agregar visible y publicados de solo lectura; FI-09 cubre respuestas tardías y ausencia de edición tras confirmar. La QA local de DOM/Chromium cubre estos controles con servicios sintéticos y pasó; no sustituye la QA del producto servido con cuentas reales, que sigue NO_EJECUTADO. Origen D-08/D-09 y RQ-08/RQ-09.

## Verificación local de la entrega

Build real net461 correcto, 166 pruebas locales aprobadas, sintaxis JavaScript y D-RI-07 intactos. La tabla de funciones y el inventario únicos están en el diseño vigente. La tarea 7.7 continúa abierta: falta aceptación real con autorización específica de ambiente, cuentas, datos y efectos. No hay despliegue. Ver [evidencia por FI](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md).
