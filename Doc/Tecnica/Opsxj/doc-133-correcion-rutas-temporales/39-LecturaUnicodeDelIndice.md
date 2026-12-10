# DOC-133: diferencia aparente por lectura latin1 del controlador

Fecha: 2026-12-10. Estado: **LOCAL_UNICODE_READER_INSTALLED_VERIFIED**, instalación finalizada15:59:44UTC y verificación independiente16:00:00UTC. Continúan 66/71 tareas y cinco pendientes de aceptación real.

## Evidencia de la última grabación

`Grabación 2026-12-10 103828-ultima.mp4` dura 156,57 segundos. Comprobar reparación acredita el original y muestra una diferencia del nombre del índice. Aproximadamente a los 75–80 segundos el usuario pulsa Restaurar y verificar y acepta la confirmación. Después aparece CONFLICTO_REVISION y la interfaz conserva el documento 11455 incierto, archivo 9678, lote 76, intento 19093. La grabación acredita una solicitud manual rechazada; no una restauración completada.

El avance respecto del corte38 es observable: la comprobación del original funciona mediante IIS y presenta la confirmación. Eso no acredita una E2E automatizada ni la aceptación integral.

## Lectura real autorizada y causa reproducida

La primera ventana b21cdfd6e6db2fd226ee53b75c2c7368 se cerró porque la consola no quedó visible: cero SELECT/HTTP/sesiones/mutaciones y credenciales liberadas. No se reutilizó.

La nueva ventana f5f36f52b99f1d901e2f8d6288604d24, autorizada mediante aprobación de su comando de consola visible, finalizó a las 15:51:11 UTC. Ejecutó dos SELECT iguales y acotados a LOCAL141/2/223, lote76/raíz99/archivo9678/intento19093, documento11455/inventario32858/expediente717. No inició sesión de aplicación, HTTP, UPDATE, reparación o almacenamiento. Valores privados y credenciales se utilizaron sólo en memoria; la evidencia excluida de Git conserva booleanos/referencias y credenciales liberadas.

Resultados estables: revisión lote5491/archivo6, intento INCIERTO con fin_utc NULL. La columna es latin1; contiene el byte hexadecimal97. El texto convertido por MySQL a utf8 coincide con Nombre del origen. La vuelta utf8→latin1 conserva exactamente los bytes almacenados. La decodificación ISO-8859-1 del mismo texto no coincide con ese nombre y la comparación Unicode anterior del CAS resulta falsa.

La comprobación independiente contra CharSetMap.GetEncoding de MySql.Data.dll instalado confirma que latin1 se resuelve como iso-8859-1 y transforma97 en U+0097. MySQL interpreta ese byte latin1 como U+2014. Esto explica tanto el cuadrado mostrado como el rechazo de la comparación previa al UPDATE: era una diferencia de lectura. La revisión no demuestra que una escritura se haya confirmado; tampoco atribuye al video una concurrencia real. No se solicitó otro UPDATE para investigar.

## Corrección y contratos conservados

| Función/archivo | Cambio | Consumidores y garantías |
|---|---|---|
| LeerRevisionAlmacenamiento, PerfilImportacionCatalogAdapter.Documento.vb | Proyecta nombre de gabinete, nombre de listado y nombre de índice mediante CONVERT(columna USING utf8). Índices dinámicos usan CAST AS CHAR CHARACTER SET utf8. | Revisión, verificación Boolean histórica y restauración reciben el mismo texto Unicode del servidor. |
| DocumentUnicodeProjectionCases, ImportacionCarpetasRevisionDocumentoBehaviorTests.cs | Usa el codec real del driver y un puerto SQL simulado; prueba cinco nombres y quince diferencias reales. | Reproduce el fallo anterior y comprueba que Unicode, espacios y diferencias verdaderas no se normalizan ni ocultan. |
| DocumentVerificationCases, ImportacionCarpetasBehaviorTests.cs | Actualiza la expectativa del CAST explícito. | Mantiene filtros por IDs, lectura acotada, nombre opcional, fechas y decimales. |

La conversión pertenece al SELECT. No cambia charset de tablas/conexión, datos, originales, plan, huellas, PDF, ruta histórica o escritor. No sustituye â, guiones ni caracteres de control mediante heurísticas en .NET. Se conservan comparación ordinal, NULL, CAS binario parametrizado, observación protegida, revalidación, exclusión NTFS, transacción única y retorno compatible. Una corrupción real continúa siendo una diferencia.

Para este caso, una lectura documental completa que coincida debe conducir a verificar el intento existente. No corresponde reescribir el nombre sólo para satisfacer una lectura defectuosa. Esa verificación cambia el control y necesita la decisión explícita del usuario; no se ejecutó desde herramientas en esta revisión.

## Verificación y candidato

La regresión específica falla antes del cambio con `correct native text appears different because of latin1 driver` y pasa después. La matriz mantiene cinco nombres con em dash, euro, comillas/ligaduras, espacios/acentos y Unicode no latin1, más cambios reales de espacios en cada uno de los tres destinos. Es una prueba con codec nativo y SQL simulado, diferenciada de los dos SELECT reales.

34 regresiones aprobadas, cero fallos/omisiones: harness .NET completo, restauración nativa/NTFS con dobles SQL, browser/API, revisión visual y alcance de instalación. Suite focal de revisión aprobada. Build completo aislado: cero errores y309 advertencias. Lectores de cuatro protocolos del candidato y retorno aprobados;60 vectores de dirección nativa contra padding histórico aprobados. Escritor congelado conserva su disposición previa y excepción exacta DOC132.

Candidato DLL: `22f9ec681f83bc14f5ea34740574b433577d6e6411cb19ddff299ef5b4f64c26`. Retorno compatible: `75776db1a3ac5ce18f23c7f253e9aacaefc1d7788ba9526feda39e154d2b78d7`. La DLL observada al iniciar estas comprobaciones era `271ba88d6c403617dd8d0ffa03bf25865b2490501262230e63b25fcc5fbdcb34`, fecha local10:33:38; difiere de la instalación histórica del corte38. Se conserva como baseline observado, sin atribuir su compilación ni certificarlo como retorno compatible. El build aislado no lo modificó.

## Prueba manual tras instalar

Ventana propia204b495db56e455874366dd0015d8021, paquete c72ee21a0171556a74e9d97f50981d0c, autorizada/consumida: PASS/committed. Se verificaron seis assets instalados,1015 inputs compilados,12 respaldos originales y12 copias de retorno. Mantenimiento propio retirado, tres observaciones AppDomain cero antes de instalar y tres GET públicos HTTP200 con controles de acceso. Se conserva identidad/ACL de ICWork; cero SQL, sesiones autenticadas, operaciones documentales y reinicios de pool. La baseline observada271ba88d... queda respaldada; el retorno compatible calificado es75776db1.... No se reutilizó la ventana histórica c915.

Recargar LOCAL con Ctrl+F5, consultar lote76 y archivo9678 y revisar documento. El resultado esperado es Los metadatos comparados coinciden, sin una diferencia ficticia entre cuadrado y em dash. Si la consulta actual ofrece Verificar intento, esa acción debe comprobar el documento existente; no almacenar otro PDF. Una diferencia nueva o cualquier rechazo exige conservar el diagnóstico actual y detener la operación.

No cerrar las tareas8.6,14.3,14.4,15.3 o15.4 con esta evidencia: continúan pendientes integración MySQL/NTFS mutable/rollback, E2E autenticada, aceptación integral y resolución efectiva de los casos existentes.
