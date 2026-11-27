# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación y ventanas reales acotadas verificadas; corrección ASMX publicada, aceptación integral restante pendiente.

## Superficies UI

El editor ofrece «Fecha indicada al importar» únicamente para fecha inicial del expediente y normaliza origen/tipo/etapa/formato. La obligatoriedad efectiva se muestra sin reescribir Obligatoria=false de reglas anteriores ni ensuciar un perfil por abrirlo.

La ventana de importación muestra calendario vacío con etiqueta «Fecha inicial de los expedientes» y ayuda «Se aplicará a todos los expedientes nuevos de esta importación». Revisión/recuperación distinguen fecha persistida de selección local. Cambiar fecha, perfil o inventario invalida plan, consentimiento y vigencia; una nueva selección usa nueva preparación/clave.

## Validacion visual

FI-12 debe comprobar teclado, móvil, error asociado al calendario, foco, grupos contraídos, botón agregar visible y publicados de solo lectura; FI-09 cubre respuestas tardías y ausencia de edición tras confirmar. La QA local de DOM/Chromium pasó con servicios sintéticos. UI-FECHA también pasó contra IIS con la cuenta autorizada: calendario vacío, error asociado/foco, viewport375px, dos revisiones y primer plan conservado. La aceptación integral conserva sus casos pendientes en la evidencia; estos resultados automatizados no declaran QA humana. Origen D-08/D-09 y RQ-08/RQ-09.

## Verificación local de la entrega

Build real net461 correcto,185 pruebas locales aprobadas y D-RI-07 intacto. La corrección ASMX se publicó con autorización en IIS local y su continuación pasó7/7 con SELECT final sin nuevos efectos documentales. Se conservan los fallos originales y la procedencia de cada tramo. La tabla de funciones y el inventario únicos están en el diseño vigente.7.7 continúa abierta por el resto de la aceptación integral. Ver [evidencia vigente](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#publicacion-binding-validada).
