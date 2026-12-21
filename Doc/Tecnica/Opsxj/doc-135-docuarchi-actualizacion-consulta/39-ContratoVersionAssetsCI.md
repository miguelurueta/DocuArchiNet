# DOC-135 — Contrato de version de assets en CI

Fecha: 2026-12-21. Seguimiento de publicacion del PR #150; no cambia el alcance funcional cerrado ni la recuperacion SII aplazada.

## Fallo reproducido por GitHub Actions

El job OpenSpec and opsxj tests del run 50858867166 fallo en doc2WorkflowActivation.test.js, caso preserves the Workbench width by collapsing only the official shell in the intermediate range. La prueba exigia menu-vertical-responsivo.js?v=20260813-workbench-shell47, mientras que el ASPX ya declara la version 20261220-shell-click1 de la correccion documentada en el informe 34. El resultado remoto fue 135 pruebas aprobadas y una fallida; se conserva como antecedente, no como corrida aprobada.

## Ajuste acotado

Se actualiza solamente la expectativa de version en tools/opsxj/scripts/lib/doc2WorkflowActivation.test.js y se comprueba tambien el CSS con la misma version 20261220-shell-click1. Se conservan las comprobaciones de breakpoint 1199, identificacion del centro de trabajo, iframe y sincronizacion al cargar. No se elimina la prueba, no se amplian patrones para aceptar cualquier version y no se cambia el workflow para omitir validaciones.

El ASPX, JavaScript, CSS y comportamiento instalados permanecen iguales; almacenamiento, SII y Web.config no cambian por este ajuste.

## Verificacion

- npm.cmd --prefix tools/opsxj test: 136 pruebas aprobadas en 14 archivos.
- openspec.cmd validate --all --strict: 105 elementos aprobados, cero fallidos.
- git diff --check: aprobado.

Los logs locales quedan privados en C:/Users/maum_/source/repos/.tmp/doc135-ci-local.log y doc135-ci-openspec-all.log. El resultado de la corrida remota correspondiente al nuevo commit se consulta en el PR; la prueba local no se presenta como una nueva corrida remota aprobada. Las validaciones integrales aplazadas del informe 37 conservan su estado.
