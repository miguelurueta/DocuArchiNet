# DOC-135: fechas tipadas de lista y detalle

Fecha: 2026-12-18. UI-DATE-PRESENTATION-01 / tarea 16.9.

Estado: tarea 16.9 completada con componentes/build e IIS local en los niveles declarados. El acceso se restablecio manualmente tras reciclar la sesion InProc. No hay despliegue ni aceptacion productiva.

## Comportamiento

Lista y detalle comparten formatDateValue. DATE muestra dd/MM/yyyy; DATETIME/TIMESTAMP agrega HH:mm:ss y conserva la fraccion disponible. No usa new Date ni desplaza el calendario segun la zona del navegador. Texto que parece fecha, cero y false conservan su representacion.

El formato ASMX de DateTime no identifica por si solo el tipo fisico ni conserva sin ambiguedad el calendario nativo. GabineteQueryResponseDto agrega Fechas: diccionario por ID/campo publico con Tipo fisico y Valor ISO. GabineteQueryService.DatePresentation lo obtiene antes de serializar, solo para columnas Projected de INFORMATION_SCHEMA ya autorizadas. Filas, cursor, orden, parametros SQL y tipos originales permanecen intactos. QueryState mantiene el diccionario separado de las filas y lo limpia por generacion/error. No modifica el objeto compartido de columnas, repositorio, almacenamiento, esquema o configuracion.

Se admiten DateTime y MySqlDateTime validos con su calendario retornado. TIMESTAMP refleja la sesion SQL existente; no se cambia su zona. Un descriptor null muestra Sin dato y uno vacio Fecha no valida. DateTime.MinValue se trata como marcador invalido, compatible con conversion de zero-date del proveedor. Si el conector rechaza una zero-date al leer o su valor nativo no se puede serializar, persiste la salida de fallo existente: esta mejora no reconfigura el conector ni inventa valores recuperados. La sonda local confirma que JavaScriptSerializer no serializa el MySqlDateTime invalido por defecto.

La construccion MySqlDateTime(DateTime) del binario 9.4 observado descarta fracciones antes de llegar al servicio. La prueba nativa contrasta ese valor efectivamente retenido; DateTime con ticks y la UI si conservan microsegundos. No se atribuye al formatter la perdida previa del constructor.

Fechas es aditivo. Un servidor anterior sin Fechas conserva el formato anterior; para aplicar la mejora se requiere el conjunto compatible DLL/DTO/servicio y assets state/table/detail versionados 20261218-doc135-dates1. QueryClient, tabla compartida, componente de Versiones y framework conservan sus versiones/contratos del corte previo.

## Evidencia disponible

- Tres regresiones nuevas fallan antes y pasan despues: formatter de calendario, invalidacion por generacion y Chromium lista/detalle/exportacion sin mutar filas. Tres zonas: America/Bogota, UTC, Pacific/Kiritimati; escritorio 1280 y movil 390. Cubren DATE, DATETIME con fraccion, TIMESTAMP, ausencia/invalidez, literales HTML, texto ordinario, cero y false. El XLSX de este caso usa la frontera SheetJS controlada, sin descarga real.
- Regresion UI/contratos: 102 pruebas PASS, cero fallos/skips. El arnes reutilizable agrega assertDatePresentation a acciones de lectura; cinco contratos del runner pasan nuevamente despues de incorporarlo.
- Build privado y codigo VB productivo: 922 comprobaciones de consultas PASS y 175 de SII compilado PASS, sin red/SQL/importacion real. Se comprueba identidad de filas, calendario de DateTime con Kind Unspecified/Local/UTC, tipos nativos validos/invalidos, ausencia de descriptores para texto/no-proyectado y transporte ASHX real compilado conservando /Date(...)/ mas el descriptor ISO.
- La prueba inicial de transporte necesitaba DateParseHandling.None: Json.NET convertia automaticamente el texto ISO del oraculo. La prueba nativa adicional se ajusto al valor retenido por su constructor, sin cambiar la funcion ni retirar las comprobaciones de fraccion de DateTime. Se conservan logs previos fallidos y finales.
- Candidato local .tmp/doc135-candidate-jys6GF verificado: 203 archivos, 12 Compile/18 Content. Evidencia compilada .tmp/doc135-behavior-OW6zym/evidence.json. No se publican esos archivos ni sus dependencias a produccion.
- IIS local apunta a D:/imagenesda/DocuachiNet/DocuArchiNet. Se copio exclusivamente bin/GestionDocumental-Docuarchi.net.dll desde el candidato verificado. SHA previo e8c8b0ef860074fc0cf58cc55f28a50028d15503a8ce7035aef1bc2826b871cc; SHA instalado b1c1ac8e51bc52a3ef85820437ece533d3c51a13ed6515cfecb25ec3f87e9492. La sesion InProc se reinicio y se recupero mediante login manual en WORKFLOW REGISTRO/yadira.duque-abo. No se leen ni guardan contrasenas.

- IIS real: 35 comprobaciones PASS, seis documentos y cuatro campos visibles DATE de MERCANTIL. Lista y detalle coinciden con el calendario del descriptor; filas originales se conservan en America/Bogota, UTC y Pacific/Kiritimati combinadas con 1280, 390 y 844 px (nueve combinaciones). Una consulta real inicial; cambiar zona/tamano/abrir detalle no reconsulta ni muta datos. La prueba no atribuye DATETIME/TIMESTAMP al gabinete, que en este recorrido solo ofrece DATE.
- Exportacion real reutilizada en contexto autenticado separado: 10 comprobaciones PASS; pagina XLSX 23098 bytes y filtrado 3326 bytes, ambos seis filas/31 columnas, cero diferencias y cero formulas. El comparador existente normaliza las fechas segun el contrato anterior de cada XLSX y contrasta encabezados/celdas contra Filas originales; no compara contra el formato visual ni promete que ambos archivos tengan la misma representacion fisica. Se leen en memoria y los archivos se retiran al cerrar su contexto.
- Helper persistente assertDatePresentation: tres comprobaciones adicionales PASS contra IIS (cuatro campos DATE); ya integrado en el recorrido reutilizable de acciones de lectura. No se declara ejecutada toda la matriz E01..E16.

Evidencia privada en C:/Users/maum_/source/repos/_build/doc135-dates: red.log, green.log, regression.log, compiled.log, compiled-fixed.log, compiled-final.log, compiled-provider-fixed.log, e2e-contract.log, install-plan.json y sonda de login. La corrida inicial de navegador agoto espera despues de reciclar la aplicacion; no se cuenta como PASS ni demuestra un fallo del formato. Resultados posteriores: iis-1797631736571/result.json y helper-proof.json; exports-1797631821271/result.json/export-actions.json. Las evidencias contienen conteos/huellas y no filas documentales. La primera solicitud de acceso quedo resuelta antes de ejecutar estas pruebas.

## Limites

DATETIME/TIMESTAMP, fracciones, offsets del wire ASMX e invalidos tienen cobertura compilada/componente; IIS acredita los cuatro campos DATE presentes y ambos XLSX del conjunto de seis filas. La sonda de zero-date no convierte un valor que el proveedor no puede serializar en una respuesta exitosa. Fechas no cierra 16.1 completa, otros componentes de 16.17/16.18, negativos reales de permisos, escala, regresion transversal, piloto o produccion. ClassAlmacenamiento, Web.config, SQL/indices y helpers compartidos permanecen intactos.
