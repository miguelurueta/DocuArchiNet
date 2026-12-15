# Contratos y recorrido de integración

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

D-01/D-02/D-03, RQ-01/RQ-02/RQ-03: consultarInformacionSello recibe el código de barras confiable en el campo externo radicado, después de solicitarToken. No se altera ese mapeo. DTO QueryItemsResponseDto añade solo MensajeVisible y conserva Items, ProviderResultCode, Radicado, CorrelationId y contadores. ErrorImportacionServicioDto conserva Codigo/MensajeVisible/ReferenciaTrazabilidad/EsReintentable. Empty válido no lleva Error. Errores desconocidos tienen fallback seguro y no se convierten en listas vacías.

D-04/RQ-04: el adaptador conserva metadatos de consulta y snapshot de generación; la UI nunca usa como autoridad el recibo anterior. D-05/RQ-05: la bitácora distingue código de dependencia original y código interno; no contiene cuerpos externos ni excepciones crudas.

D-06/D-08, RQ-06/RQ-08: integración exige ASMX, DTO, clasificador y transporte productivos compilados, con SII simulado controlado. Browser route mocking es una capa complementaria, no acredita renovación del backend. Se reutilizan runner, registro y autenticación de tools/e2e. Los perfiles nuevos contienen solo ejemplos sintéticos. La prueba real de lectura necesita alcance explícito; no se ejecutó en esta fase.
