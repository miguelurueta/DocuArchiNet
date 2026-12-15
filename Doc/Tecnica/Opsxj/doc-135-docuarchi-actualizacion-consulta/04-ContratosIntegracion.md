# DOC-135 — Contratos de integracion

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Contratos e integraciones

Nuevos metodos propuestos en WebServiceDocuarchi.asmx.vb: ServiceConsultaGabinetePaginada y ServiceAutoCompleteGabinetePaginado. DTOs exactos en DTOs/Docuarchi/ConsultaGabinete/GabineteQueryDtos.vb; contrato detallado y campos en design.md. Respuesta ASMX d contiene objeto tipado con Filas array, metadatos, estado, cursor y error seguro. El adaptador JS local no depende de que ASMXClient.call acepte un tipo distinto al de sus consumidores anteriores.

Las firmas antiguas ServiceConsultaGabinete y ServiceAutoCompleteConsultaGabinete, Error_result=YES, Obj_ilist_fileds_generic y Obj_ilist_row_generic se conservan para consumidores que aun las utilicen. Corregir vulnerabilidades en su construccion no justifica cambiar formatos o propagar excepciones crudas.

Autorizacion: identidad/grupo autenticados, gabinete permitido y metadatos efectivos en servidor. El cursor vincula filtros/orden/tamano/metadatos, identidad, gabinete y vencimiento; no sustituye permisos vigentes. Lista de campos internos preservados: ID, DBT, ESTADO_FIRMA_DIGITAL y los requeridos por acciones. No aceptar SQL, tablas, columnas o tipo de conexion arbitrarios.

Exportacion de filtrados por webservice/GabineteQueryExport.ashx con el mismo criterio normalizado y permiso EXPORTAR_LISTA_REGISTRO. La pagina actual usa las filas vigentes. Ambos alcances son visibles y el XLSX se comprueba como archivo. Validar formatos, cuotas, limites por hoja y errores de descarga; ninguna respuesta parcial se etiqueta completa.
