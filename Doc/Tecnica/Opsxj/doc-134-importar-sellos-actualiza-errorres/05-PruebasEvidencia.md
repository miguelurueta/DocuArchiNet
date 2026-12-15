# Evidencia de refinamiento y puertas de validación

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Evidencia requerida

D-07/D-08/D-09 y RQ-07/RQ-08/RQ-09 exigen evidencia unit, build, documentation, e2e y manual_qa por SHA. La matriz06 desglosa integración y aceptación; no hay un tipo integration soportado por OPSXJ y no se inventa uno. El manifiesto exige las cinco categorías admitidas y la revisión de aceptación comprueba sus niveles y casos.

| Evidencia | Estado real en refinamiento | Referencia |
| --- | --- | --- |
| Baseline completa de ImportarServicioWeb | FAIL: 534 pruebas;530 PASS;4 FAIL;0 skip | SHA928e794c;126 archivos; 2026-12-15 12:32 UTC |
| Pruebas nuevas de clasificación/retry/generación | NO EJECUTADAS; producto sin implementar | Plan de casos en06 y tareas |
| Integración backend y E2E completa | NO EJECUTADAS | B-02; usar plataforma existente |
| Build/publicación de la corrección | NO EJECUTADOS | D-09; no hay fuentes nuevas de producto todavía |
| Refinamiento y OpenSpec | PASS: auditoria OPSXJ y validate estricto | Plan con nueve decisiones/requisitos; evidencia funcional no acreditada |

La baseline se ejecutó con node --test sobre los126 archivos tests/importar-servicio-web-*.test.cjs, equivalentes a la selección del verificador oficial. Salida local excluida: .tmp/doc134-refinement/baseline-importar-servicio-web.txt. El resumen versionado conserva solo conteos, fallos y hashes; no contiene datos del ambiente.

## QA/E2E WebForms

Obligatorias las diez E2E del documento06, integración compilada y smoke real con/sin sellos en ambiente autorizado. Aún no hay autorización concreta de ambiente/cuentas/recursos acreditada en DOC-134. No se iniciaron sesión, SII real, SQL de control del ambiente, importación ni cambios de configuración durante este refinamiento. El cierre permanece bloqueado por B-01 y B-02 hasta obtener evidencia real, sin reemplazarla por mocks ni omitir escenarios.

## Fallos de baseline

- tests/importar-servicio-web-legacy-regression.test.cjs: superficies legacy conservan huellas canónicas.
- tests/importar-servicio-web-legacy-surface-invariance.test.cjs: archivos legacy protegidos conservan sus blobs canónicos.
- tests/importar-servicio-web-storage-invariance-ui.test.cjs: ClassAlmacenamiento y JSProgresBar conservan sus huellas aprobadas.
- tests/importar-servicio-web-storage-invariance.test.cjs: ClassAlmacenamiento conserva la línea base DOC-81.

Las cuatro fallan en workflow/ClassAlmacenamiento.vb: esperado78e9fcd8bdd2325043a5b024db7eef49277fb76f, actualc1cbbd757afc5a0d67cc22f24022aa4e13cf0510, idéntico a origin/main. Entre blobs hay137 inserciones/19 eliminaciones. El historial por ruta incluye cambios DOC-90 y DOC-132; el refinamiento no atribuye a uno solo el diff completo. Se necesita revisión de procedencia antes de cualquier rebaseline. No se actualizaron hashes ni se modificó el escritor.
