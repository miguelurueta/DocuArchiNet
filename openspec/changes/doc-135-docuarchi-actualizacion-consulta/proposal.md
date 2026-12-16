## Why

La consulta de Gabinetes puede examinar una gran parte de tablas de mas de 4,5 millones de registros mientras el navegador pagina solo un lote de 5000. Se comprobaron ademas SQL concatenado, agrupacion incorrecta de DBT, listeners acumulados y respuestas aplicadas fuera de contexto; la correccion debe preservar acciones y consumidores compartidos.

## What Changes

- Consulta tipada y autorizada en servidor, filtros parametrizados y agrupados, modos de busqueda explicitos.
- Listado realmente paginado, autocomplete acotado y estado de interfaz vinculado al gabinete/generacion vigentes.
- Seleccion por pagina, acciones por ID estable y detalle independiente; exportacion con alcance visible.
- Contrato ASMX aditivo y adaptadores locales, conservando los clientes existentes.
- Aceptacion mediante integracion real, E2E de navegador, regresion transversal y carga representativa con limites acordados.

## Capabilities

### New Capabilities

- `docuarchi-actualizacion-consulta`: consulta y navegacion segura de Gabinetes a gran volumen, vigencia de resultados y aceptacion observable.

### Modified Capabilities

Ninguna especificacion publicada se reemplaza. Se mantienen los contratos de capacidades de Workflow, Radicacion, Migracion y Produccion.

## Impact

Superficies: `Docuarchi/WebFormDaPrincipal.aspx`, controladores JavaScript de Gabinetes y `webservice/WebServiceDocuarchi.asmx.vb`; nuevas responsabilidades en `Modelo/Docuarchi/ConsultaGabinete/`, `DTOs/Docuarchi/ConsultaGabinete/`, `Services/Docuarchi/ConsultaGabinete/` e `Infrastructure/Repositories/Docuarchi/ConsultaGabinete/`. Inventario exacto, contratos y limites en design.md. DDL solo como scripts revisados para el motor objetivo, sin aplicacion automatica a produccion.

Fuente funcional: DOC-135 y `Doc/Diagnostico/DocuArchi/Prompt/prompt-implementacion.md`. El refinamiento no acredita codigo implementado, E2E ejecutadas ni rendimiento de produccion.

## Seguimiento SII solicitado el 2026-12-16

Se agrega a la seccion 10 el respeto generico de los indicadores estado_unico/estado_obligatorio de todos los campos del autorregistro, y la entrega/presentacion del error publico completo con significado y referencia. D-15/RQ-15 y D-16/RQ-16 contienen la ampliacion. El alcance previo de consulta de Gabinetes se conserva y los cambios de producto SII se revisan por separado.
