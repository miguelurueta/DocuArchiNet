# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: refinamiento técnico; implementación de producto no ejecutada.

## Superficies UI

El editor ofrece «Fecha indicada al importar» únicamente para fecha inicial del expediente y normaliza origen/tipo/etapa/formato. La obligatoriedad efectiva se muestra sin reescribir Obligatoria=false de reglas anteriores ni ensuciar un perfil por abrirlo.

La ventana de importación muestra calendario vacío con etiqueta «Fecha inicial de los expedientes» y ayuda «Se aplicará a todos los expedientes nuevos de esta importación». Revisión/recuperación distinguen fecha persistida de selección local. Cambiar fecha, perfil o inventario invalida plan, consentimiento y vigencia; una nueva selección usa nueva preparación/clave.

## Validacion visual

FI-12 debe comprobar teclado, móvil, error asociado al calendario, foco, grupos contraídos, botón agregar visible y publicados de solo lectura; FI-09 cubre respuestas tardías y ausencia de edición tras confirmar. Estas verificaciones de la nueva UI figuran NO_EJECUTADO durante refinamiento; no se adjunta una captura de capacidad inexistente. Origen D-08/D-09 y RQ-08/RQ-09.
