# DOC-135 — Impacto UI

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Superficies UI

WebFormDaPrincipal mantiene tabla table_consulta_gabinete, consulta general/avanzada, modales, visor, iframe, versiones y acciones. Cambios visibles: modos de texto explicitos, siguiente/anterior con paginas 50/100, seleccion de pagina y alcance de exportacion. Mostrar estados loading/ready/empty/error y fin de resultados sin inventar totales. Limpiar seleccion al cambiar consulta/pagina/orden/gabinete y preservar foco/teclado.

Controles sensibles: textBox_buequeda_general_gabinete, consulta_gabinete, modal_option_search_gabinete, botones de actualizar/eliminar, btn_dow_load_gabonete y clases de operateEvents. Confirmar IDs del HTML renderizado; los 74 IDs unicos del ASPX estatico no certifican controles dinamicos.

## Validacion visual

La evidencia de aceptacion requiere navegador real, capturas saneadas y version candidata identificada: carga, modales, respuestas tardias, paginacion, errores, detalle, descarga XLSX y acciones de fixtures. No ejecutada: B-01. La suite local ejerce los modulos productivos con JSDOM, promesas retrasadas y transporte doblado; verifica vigencia, detalle como texto, inicializacion diez veces con un solo Enter, debounce 1/3/10, seleccion y cancelacion/doble clic/fallo parcial de eliminacion. No acredita HTML renderizado por IIS, navegacion real ni mutaciones de base.

El adaptador de tabla exporta pagina actual con columnas visibles permitidas y prepara filtrados con IdGabinete capturado del contexto, criterios completos y Cursor=null. Una respuesta de exportacion de otro contexto no modifica el mensaje vigente. Se verifica la matriz enviada a XLSX; el archivo descargado por navegador y sus formatos aun requieren E13. Revisar especialmente DATE/DATETIME serializados por ASMX, consola, red, Enter/postback parcial, resize, foco, spinner y fallos de dependencias.

La segunda continuacion comprueba tabla→estado→transporte con botones siguiente/anterior, orden y tamano de pagina. Una fixture de servicio en memoria entrega 5001 filas en 101 paginas de 50: el adaptador recorre todos sus IDs y conserva solo la pagina vigente y tokens acotados. Esto acredita el cliente; no sustituye la prueba MySQL/keyset de 3.2. El callback de orden de una tabla destruida compara gabinete/generacion antes de iniciar otra consulta.

JSIndiceGabinete confirma una sola vez por accion DOCUARCHI, captura IDs antes de esperar y preserva el contrato anterior de otros NameModulo. Cancelar y doble clic producen cero solicitudes adicionales. Una seleccion unica usa el ID capturado, aunque difiera del documento usado al abrir el formulario. Los campos actualizados se copian al estado vigente despues de actualizar Bootstrap; los exitos se desmarcan y el error parcial identifica el ID pendiente. La respuesta tardia no modifica tabla invalidada. Estas pruebas usan el componente productivo y los helpers compartidos reales con un doble de Bootstrap/transporte.

Los siete scripts locales de js/Docuarchi referenciados por WebFormDaPrincipal.aspx usan v=20261215-doc135-2. La version del componente compartido gestion_version_documento.js permanece en doc135-1 para sus siete paginas. El paquete comprueba exactamente una referencia por script local y una entrada Content por asset.

## Consumidores compartidos

Inventario de referencias explicitas obtenido con git grep el 2026-12-15. Las rutas se expresan respecto a la raiz. ASMXClient.js tiene tres paginas consumidoras: Docuarchi/WebFormDaPrincipal.aspx, radicador/WebFormRadicacionEntrante.aspx y workflow/Webworkflow.aspx.

BootstrapTable.js tiene 13 paginas; table_boot_config.js carga en las mismas y agrega una pagina, para 14:

| Pagina | BootstrapTable | table_boot_config |
| --- | --- | --- |
| Docuarchi/WebFormDaPrincipal.aspx | si | si |
| Gestion/WebFormProducionDocumental.aspx | si | si |
| Gestion_correspondencia/WebForm_interface_gestion_tramite.aspx | si | si |
| Gestion_migracion/Web_form_consulta_documentos_migrados.aspx | si | si |
| Gestion_migracion/Web_form_gestion_migracion_documento.aspx | si | si |
| Publico/web_form_consulta_publica.aspx | si | si |
| RadicadorSimplificado/Web_form_radicacion_simpilificada.aspx | si | si |
| Rues/WebFormListadoConsultaRue.aspx | si | si |
| radicador/WebFormConsultaRadicacion.aspx | si | si |
| radicador/WebFormRadicacionEntrante.aspx | si | si |
| radicador/WebFormRadicacionEntranteInterna.aspx | si | si |
| workflow/WebFormGestionFlujoTrabajoCamaras.aspx | si | si |
| workflow/Webworkflow.aspx | si | si |
| workflow/WebFormConsultaTareasWorkflow.aspx | no | si |

gestion_version_documento.js es el componente compartido modificado: agrega un predicado opcional de vigencia, con valor predeterminado compatible. Sus siete consumidores son Gabinetes, las tres paginas radicador anteriores, RadicadorSimplificado, Gestion_migracion/Web_form_gestion_migracion_documento.aspx y Workflow/Webworkflow.aspx; todos invalidan cache con v=20261215-doc135-1. La suite local compara el callback anterior y el predicado falso antes de escribir DOM/globales. La regresion real de las siete paginas sigue en E16.

Las coincidencias dentro de JSIndiceGabinete.js y gestion_version_documento.js son ejemplos comentados de dependencias. WebFormEscan.js contiene un import comentado del componente de versiones; no acredita carga dinamica activa. La busqueda focal de getScript/import/createElement(script) en js/Docuarchi y js/versiondocumento no encontro cargas activas. No se declara inventario exhaustivo de scripts construidos en servidor; verificar HTML real en E14/E16. Las bibliotecas ASMXClient, BootstrapTable y table_boot_config conservan sus hashes respecto a HEAD. La inclusion duplicada de general_code_java y versiones jQuery UI siguen presentes: 6.4 permanece abierta hasta caracterizarlas en navegador.
