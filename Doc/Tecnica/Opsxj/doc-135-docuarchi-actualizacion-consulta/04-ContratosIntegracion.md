# DOC-135 — Contratos de integracion

> Estado vigente 2026-12-21: cierre local del alcance probado aceptado por el usuario; [38-CierreDoc135.md](38-CierreDoc135.md). Las siete verificaciones integrales no ejecutadas se conservan en [37](37-VerificacionesFueraDelCierre.md) y la recuperacion SII aplazada en [36](36-RecuperacionSiiAplazada.md). Los cortes historicos no acreditan una nueva E2E integral, piloto/retorno productivo o despliegue.

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Contratos e integraciones

Metodos implementados en WebServiceDocuarchi.asmx.vb: ServiceConsultaGabinetePaginada(request), ServiceAutoCompleteGabinetePaginado(request), ServicePreparaExportacionGabinete(request) y ServiceEstadoExportacionGabinete(exportId). Todos conservan sesion y devuelven DTO aditivo. DTOs exactos en DTOs/Docuarchi/ConsultaGabinete/GabineteQueryDtos.vb; detalle en design.md. QueryClient envia JSON con nombre request, salvo estado de exportacion que usa exportId, y credenciales del mismo origen. No cambia ASMXClient global.

GabineteQueryResponseDto declara Estado, Filas como lista de diccionarios, Columnas, TieneMas, CursorSiguiente, Correlacion y Error. Las pruebas compiladas verifican limites 0/1/50/51/100/101 para paginas 50/100; el centinela no se expone. El contrato HTTP serializado por ASMX, incluidos DATE/DATETIME, aun no se acredita y permanece dentro de 3.1/7.2.

Las firmas antiguas ServiceConsultaGabinete y ServiceAutoCompleteConsultaGabinete, Error_result=YES, Obj_ilist_fileds_generic y Obj_ilist_row_generic se conservan para consumidores que aun las utilicen. Corregir vulnerabilidades en su construccion no justifica cambiar formatos o propagar excepciones crudas.

Autorizacion: identidad/grupo autenticados, gabinete permitido y metadatos efectivos en servidor. El cursor vincula filtros/orden/tamano/metadatos, identidad, gabinete y vencimiento; no sustituye permisos vigentes. Lista de campos internos preservados: ID, DBT, ESTADO_FIRMA_DIGITAL y los requeridos por acciones. No aceptar SQL, tablas, columnas o tipo de conexion arbitrarios.

La preparacion de filtrados recibe el mismo criterio normalizado y permiso EXPORTAR_LISTA_REGISTRO; el cliente incorpora IdGabinete del contexto capturado y borra Cursor para recorrer todo el filtro. Estado de trabajo: Working/Ready/Error; identificador opaco de 32 hexadecimales y correlacion estable. GET/HEAD webservice/GabineteQueryExport.ashx?id=... revalida propietario/permiso antes de transferir. La pagina actual usa filas vigentes y excluye columnas ocultas, seleccion y acciones. El archivo generado localmente se lee con ExcelDataReader; descarga real, formatos de pagina, cuotas y division de hojas siguen pendientes de aceptacion.

La segunda continuacion conserva el payload de ServiceActualizaIndiceBatchGabinete y su envoltorio previo. Los cambios del cliente DOCUARCHI afectan confirmacion, vigencia, seleccion y sincronizacion local; otro NameModulo mantiene su comportamiento. El paquete local incluye las directivas ASMX/ASHX, paginas/JS permitidos y DLL/dependencias de la compilacion. candidate-manifest.json es metadata tecnica de revision, no un DTO de producto ni una configuracion de ambiente; no incluye evidencia privada o secretos de ejecucion.

UI-TIF-HANDLER-01 / 16.45: ServiceSolicitaUrlVisorConsulta conserva Parameter y la respuesta Error_result/url_iframe/tipo_file. No hay DTO, endpoint o codigo HTTP nuevo. Los tres visores ImageDraw de Gabinetes mantienen sus parametros de generacion y resuelven ../ImageGenerator.axd en la raiz de la aplicacion. El candidato incluye esos tres ASPX. Informe 33 acredita la imagen real local del documento 9790 y distingue los limites de la prueba.
