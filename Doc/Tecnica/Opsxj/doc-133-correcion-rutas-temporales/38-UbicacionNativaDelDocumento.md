# DOC-133: ubicación nativa del PDF y carga SQL comprobada

Fecha:2026-12-10. **LOCAL_NATIVE_STORAGE_ROUTE_INSTALLED_VERIFIED**. Instalación finalizada15:25:22UTC y verificación independiente15:27:42UTC. No se ejecutó reparación del documento11455.

## Error de la grabación

`Grabación 2026-12-10 091112-erro-indice.mp4`,106,03s, muestra lote76/archivo9678/documento11455. Revisar documento funciona y muestra una diferencia en el nombre del índice. Comprobar reparación devuelve CAPACIDAD_NO_DISPONIBLE con OPERACION_CONTROL_FALLIDA/FALLO_BASE_DATOS, referencia `ba68bc3f153343c694c40751ca4ea82a`. No aparece confirmación de restauración.

La carga añadida por DOC133 intentaba SELECT RUTA_ARCHIVO del inventario. RUTA_ARCHIVO es la propiedad del DTO usada por el escritor; el índice recibe ruta_documento. Las pruebas anteriores sustituían la vista que incluía esa carga. Una regresión que ejecuta las consultas nativas con contrato de columnas reproduce la selección inválida antes de corregir. No se leyó ni atribuyó un número interno de error MySQL a partir del video.

## Comprobaciones reales, sin modificaciones

Ventana propia `a135ece6a8fddd11d77dda3d886fde1c`, terminada14:32:22UTC: dos SELECT, dos observaciones iguales, una fila por documento11455/inventario32858/expediente717, LOCAL141/2/223 y76/99/9678/19093. La consulta a ruta_documento ejecuta correctamente, pero no se acreditó el PDF usando ese valor. Se conserva ese resultado negativo; no equivale a archivo ausente o dañado.

Ventana nueva autorizada `a426a72c5f4e6b57ba967407fb2bfb45`, terminada14:46:14UTC: seis SELECT en dos recorridos iguales de raíz activa SYSTEM1RUT, DISC/IDEX/DBT del gabinete poseído y extensión nativa. La dirección se construyó con las funciones de ceros del módulo histórico y el mismo esquema del lector Solicita_ruta_documento_gabinete. La guarda AbrirOriginalDocumental de la DLL instalada verificó el PDF existente con cabecera, bytes, SHA256 y retención NTFS; no lo copió ni transformó.

Resultados saneados: nativePdfVerified=true; indexHasControl=true; indexCanonical=false; indexEqualsNative=false. La ruta del índice contiene caracteres de control; el PDF sí se acredita desde su dirección nativa. Las rutas/valores privados se usaron sólo en memoria. Las dos ventanas terminaron con credenciales liberadas, cero HTTP/sesiones de aplicación/mutaciones SQL. La lectura física usó la identidad de consola: iisIdentityVerified=false; no sustituye la comprobación autenticada de IIS.

## Corrección

LeerRutaRestauracionDocumento, usado por la carga productiva y por sus tests, bloquea y verifica inventario→gabinete→índice, y obtiene la raíz activa única. Todas las consultas se ejecutan mediante el puerto de la misma cn/tx. IDs/propietario/empresa/expediente/gabinete se conservan como filtros parametrizados. Del documento del gabinete se obtienen DISC/IDEX/DBT; DBT debe coincidir con el formato PDF preparado por el catálogo nativo. La dirección se calcula con gabinete/disco, carpeta de cinco posiciones e ID/DIG de ocho, conforme al lector histórico. Raíz ambigua, metadatos inválidos, traversal, dirección no canónica o longitud incompatible deniegan con códigos públicos cerrados.

No se consulta RUTA_ARCHIVO del inventario ni se usa ruta_documento para abrir el PDF. No se actualiza la ruta del índice, el PDF, el original de recepción o las huellas. Los únicos destinos de reparación siguen siendo la allowlist textual previa. Se conservan exclusión NTFS, observación protegida, CAS, transacción única, auditoría y consolidación A.

La fixture de todos los casos de restauración ejecuta ahora también las consultas del cargador de ubicación, con columnas nativas y una ruta de índice intencionalmente dañada. Se evita que un doble de la vista vuelva a ocultar un error de columna o procedencia.

## Verificación y paquete

- 20 casos nativos PASS: restauración/replay y rollback en ambos retornos; carga SQL y procedencia nativas; ocho variantes de filas ausentes/duplicadas; propietarios, formato, rutas inválidas y recorrido de índices. Cero SQL real de escritura o writer en estas pruebas.
- 32 regresiones PASS, cero omisiones: harness .NET completo, servicio/core de restauración, API/browser y alcance de despliegue.
- Build completo aislado:0 errores/309 advertencias,1015 inputs; DLL candidata `9df9c9951c992138d960d0646e38dc140caa0f5fb74e92ff260c819403235030`, retorno compatible `68656b832c573378447cd2808c6bcb6c9ff8b0e256bef007a62fd6b833840275`. Runtime DLL/PDB/config conservados durante compilación.
- Lectores v3 de los cuatro protocolos PASS en ambas DLL. Además,60 comparaciones de construcción de dirección (30 por DLL) coinciden con las funciones históricas de ceros, incluidos los extremos de IDs/carpetas. No se modificaron lectores o escritores congelados.
- Paquete `cd81f688d8dc576ba1fa8a1ea64b7d51`, ventana nueva `c91547ecd483cce3db3f151aa8dc9058`: seis assets/STRICT_A/--check PASS y ACL de ICWork conservada. Baseline instalado e429d462... conocido del corte37. No repetir e760 o ventanas de lectura consumidas.

Evidencia privada excluida: `.tmp/doc133-index-route-read-a135ece6a8fddd11d77dda3d886fde1c/`, `.tmp/doc133-storage-route-read-a426a72c5f4e6b57ba967407fb2bfb45/`, `.tmp/doc133-index-route-before-fix.log`, `.tmp/doc133-native-route-after-fix.log`, `.tmp/doc133-native-storage-route-final-tests.log`, build `doc133-operational-review-build-00fb995892064c90a3b320736f985866`, lectores `doc133-restoration-readers-tolfH6` y paquete/ventana propios. Sin credenciales o rutas documentales en Git.

## Activación LOCAL

Ventana c915 propia autorizada y consumida: PASS/committed=true. Tres observaciones WMI de AppDomain ausente bajo mantenimiento propio. Seis assets/1015 inputs instalados con hashes concordantes; doce respaldos originales y doce copias compatibles comprobados independientemente. Tres GET públicos200 con controles de acceso esperados, cero SQL o sesión autenticada del instalador. ICWork/identidad/ACL conservados, sin reiniciar el pool. No quedó app_offline.htm. Baseline e429d462... conservado; DLL activa9df9c995... y retorno68656b83... acreditados por sus pruebas. No repetir c915.

Para probar: volver a entrar en Producción documental, Ctrl+F5, consultar lote76 y usar Revisar documento existente → Comprobar reparación en9678/11455. Confirmar Restaurar y verificar sólo después de revisar los valores y si la capacidad se acredita. La lectura física de consola no inicia esa mutación y el instalador no ejecutó reconciliación, reanudación o almacenamiento.

Continúa66/71 y cinco tareas pendientes. La comprobación de lectura del PDF no es reparación real, integración transaccional MySQL ni E2E autenticado. [Instalación anterior, histórica](37-RestauracionDeRetornoIncierto.md).
