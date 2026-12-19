# DOC-135: laboratorio Docker de consultas

MySQL aislado para trabajar con la estructura MERCANTIL suministrada y, mediante un paso explicito, hasta 10 millones de registros sinteticos. La estructura conserva las 57 columnas, MyISAM, charset utf8 y los 11 indices originales, incluido el ID redundante. No cambia los indices de produccion ni conecta con sus bases.

La imagen local esta fijada por digest y corresponde a MySQL 5.7. Su version efectiva se registra al iniciar; **la version de produccion sigue sin confirmar**. Los datos sinteticos no reproducen automaticamente la distribucion, hardware, cache o configuracion productivos. Este entorno permite comparar planes y cambios, no certificar por si solo el SLA productivo.

Desde la raiz del repositorio:

```powershell
node tools/e2e/labs/doc135-query/lab.cjs start
node tools/e2e/labs/doc135-query/lab.cjs status
node tools/e2e/labs/doc135-query/lab.cjs verify
```

El servidor escucha solo en `127.0.0.1:33135`, base `doc135_lab`; 2 CPU, 2 GiB y red bridge exclusiva del proyecto Compose. Se publica loopback para los clientes Windows; no se declara aislamiento de trafico saliente del contenedor. No hay conexiones de produccion configuradas. Los datos residen en `.tmp/doc135-query-lab/data` bajo el repositorio (D: en este equipo). No usar volumen administrado en C: para esta carga, donde queda poco espacio. Docker Desktop debe estar en modo Linux y disponer de acceso a la carpeta D:. La imagen debe existir localmente; no se descarga ni se cambia de version automaticamente.

Las credenciales se generan para este laboratorio y quedan en `.tmp/doc135-query-lab`, excluido de Git. El cliente de medicion usa `reader.json`, con permiso exclusivamente SELECT. La administracion entra por `docker compose exec` con fichero privado, sin contrasenas en argumentos. No imprimir esos ficheros ni usar `docker compose config` como evidencia con secretos externos. Compose monta los [secretos como archivos](https://docs.docker.com/compose/how-tos/use-secrets/) y la base mediante [bind mount](https://docs.docker.com/engine/storage/bind-mounts/).

`mysql-client.sh` copia las opciones a un fichero 0600 dentro de tmpfs y lo retira al terminar: MySQL ignora ficheros de opciones que aparecen como world-writable en bind mounts de Windows. La salud ejecuta SELECT 1 autenticado; no usa mysqladmin ping, cuyo codigo de salida puede indicar servidor activo incluso ante rechazo de credenciales.

Carga sintetica, solo tras elegir esta fuente de datos:

```powershell
node tools/e2e/labs/doc135-query/lab.cjs seed 7100000
node tools/e2e/labs/doc135-query/lab.cjs verify
```

Genera lotes de hasta 100.000, IDs consecutivos, valores frecuentes/raros/NULL, DBT variados, identificadores de texto con ceros, fechas, acentos, apostrofes y literales `%/_`. Temporalmente deshabilita indices no unicos de **esta tabla nueva de laboratorio** para cargar; los reconstruye antes de declarar la carga completa. La llave primaria permanece. Una interrupcion puede dejar carga parcial; `status` indica fuente/meta y `seed` solo reanuda su propio conjunto contiguo, nunca borra filas. No medir hasta `seedComplete=true` y `verify` correcto. No se afirma que abortar el cliente Docker cancele una sentencia ya enviada; ante plazo agotado comprobar el contenedor antes de reintentar.

Para registros reales hace falta un volcado autorizado y la version/collation/sql_mode de produccion. No se descubre ni extrae produccion con estos comandos; la carga de ese volcado se prepara contra este servidor aislado cuando exista su ruta, sin tratarlo como un backup obligatorio. No sustituir silenciosamente una copia real por datos sinteticos.

Este laboratorio incluye la base; Web Forms/ASMX permanece en IIS de Windows. No cambia `Web.config`, DLL activa, autenticacion, conexiones de la aplicacion existente ni ClassAlmacenamiento. La prueba completa de interfaz requerira un sitio IIS aislado y sus metadatos/autorizacion compatibles; no basta cambiar una cadena de conexion al esquema que solo contiene MERCANTIL. La medicion de espera ASP.NET/serializacion/render tambien requiere esa fase.

Detener sin eliminar datos:

```powershell
node tools/e2e/labs/doc135-query/lab.cjs stop
```

No hay comandos de borrado, prune, reset ni importacion productiva en este lanzador. La evidencia privada `status.json` indica version/motor/filas/tamano/indices y origen de datos; debe mantenerse separada de aceptacion productiva y E2E.

## Comparar SQL de dos builds privados

Conservar las DLL y dependencias de un build anterior y del candidato en .tmp/doc135-query-lab/baseline-bin y candidate-bin. No usar el bin activo como destino de compilacion ni cambiar su configuracion. El capturador compila una fixture C# que invoca las clases productivas y lee metadatos reales del Docker; la fixture define sus propias columnas, no acredita autorizacion de la aplicacion.

```powershell
.\tools\e2e\labs\doc135-query\capture-plans.ps1 -Role baseline -BinaryDirectory "$PWD\.tmp\doc135-query-lab\baseline-bin"
.\tools\e2e\labs\doc135-query\capture-plans.ps1 -Role candidate -BinaryDirectory "$PWD\.tmp\doc135-query-lab\candidate-bin"
node tools/e2e/labs/doc135-query/benchmark.cjs
```

El runner valida el dataset, ejecuta 240 oraculos SELECT inline (120 por build) y compara doce casos con tres repeticiones exitosas maximas. Tras un fallo de una alternativa deja de repetirla; SQL identico se mide como unchanged. Solo usa SELECT y variables de sesion para query cache/profiling/max_execution_time; no vacia cache del SO, cambia indices o permite conexiones fuera de 127.0.0.1:33135/doc135_lab. Registra medianas/min/max de completados, tiempos reportados por MySQL, planes estimados, contadores Handler y digests, sin convertir timeout en resultado exitoso ni llamar Rows_examined a Handler. El vigilante solo cancela su propia consulta; el limite del motor no garantiza tiempo de pared exacto.

Salida privada: measurement-product.json con hashes de DLL y resultado antes/despues. Credenciales/datos no se imprimen. Los tiempos Node/mysql2 no son los de .NET/ASMX/IIS/Session. Informe del corte inicial: Doc/Tecnica/Opsxj/doc-135-docuarchi-actualizacion-consulta/11-MedicionSQLDocker.md.

## Medir Contiene y autocomplete desde .NET

El segundo arnes invoca GabineteQueryService/SqlBuilder/Repository compilados con MySql.Data real. Usa autorizacion pre-resuelta de fixture (no usuario IIS), metadatos reales del laboratorio y cuatro campos consultables elegidos para la muestra: MATRICULA, RAZONSOCIAL, NITCEDULA y RECIBOCAJA. La proyeccion tiene siete columnas. El tiempo incluye servicio y lecturas, pero excluye resolver metadatos de la fixture; no mide HTTP, permisos reales, Session ni render. No instala DLL ni configura IIS.

Antes de los oraculos, crear/reanudar solo las dos tablas auxiliares de 170 filas (CI y binaria). El script comprueba la etiqueta del contenedor, usa CREATE IF NOT EXISTS/INSERT IGNORE sobre nombres fijos y no modifica MERCANTIL:

```powershell
node tools/e2e/labs/doc135-query/contains-fixtures.cjs
.\tools\e2e\labs\doc135-query\measure-contains.ps1 -Role baseline -BinaryDirectory "$PWD\.tmp\doc135-query-lab\contains-baseline-bin"
.\tools\e2e\labs\doc135-query\measure-contains.ps1 -Role candidate -BinaryDirectory "$PWD\.tmp\doc135-query-lab\contains-closed-bin"
.\tools\e2e\labs\doc135-query\measure-contains.ps1 -Role baseline -BinaryDirectory "$PWD\.tmp\doc135-query-lab\contains-baseline-bin" -Mode oracles
.\tools\e2e\labs\doc135-query\measure-contains.ps1 -Role candidate -BinaryDirectory "$PWD\.tmp\doc135-query-lab\contains-closed-bin" -Mode oracles
```

Comparar por id, error, count y digest los 134 pares de oraculos; un codigo de proceso cero solo indica que termino el arnes, no que todos los escenarios completaron. Conserva tres muestras grandes exitosas como maximo y deja de repetir un caso tras un fallo. Los casos -reference se identifican aparte: hasta 60 s; las referencias de filas usan ORDER BY (ID+0), equivalente para el ID INT conocido pero distinto plan del original. Sirven para contrastar conjuntos, no para atribuir ese tiempo al SQL anterior original. Mode references-only repite esas tres referencias de filas, plans-only obtiene EXPLAIN con parametros reales para cuatro casos fuera del lote de tiempos y numeric-only repite el autocomplete numerico aislado.

Las salidas contains-ROLE-MODE.json quedan privadas y tienen hash de DLL, SQL, lecturas, estado, tiempos y digests sinteticos; no credenciales. No reutilizar el arnes para datos reales sin revisar alcance de evidencia. No limpiar cache del SO ni elevar el timeout del candidato. Un CommandTimeout no garantiza cancelacion inmediata del SQL en servidor; observar variacion despues de un fallo, sin ocultar muestras fallidas. Informe de este corte: 13-MedicionContainsYAutocomplete.md y flujo 14-FlujoContainsYAutocomplete.txt. Los scripts antiguos de prefijo conservan su alcance historico.

## Diagnostico posterior: sesion y cache

observe-timeout.ps1 compila TimeoutSequence.cs en un build privado y ejecuta secuencias con/sin pooling; -StatusOnly limita a una secuencia. Solo lee Docker y observa IDs propios con etiquetas, no texto SQL, ademas de EXPLAIN y deltas globales. Es instrumentacion diagnostica con sobrecoste, no un benchmark limpio ni una prueba de produccion. Requiere laboratorio sin otras pruebas SQL para atribuir deltas.

```powershell
.\tools\e2e\labs\doc135-query\observe-timeout.ps1 -BinaryDirectory "$PWD\.tmp\doc135-query-lab\contains-closed-bin" -StatusOnly
.\tools\e2e\labs\doc135-query\measure-session.ps1
```

measure-session.ps1 usa IIS Express instalado, copia tres DLL privadas y crea una configuracion propia ligada a loopback con puerto dinamico. IisSessionFixture.cs y measure-session.cjs no se instalan en el sitio principal: utilizan sesiones sinteticas, cuatro campos de fixture y ningun login real. SLEEP(0.8) y Service compilado distinguen serializacion de sesion del tiempo de SQL. El conductor usa 40 s para observar terminacion; no cambia los 15 s del cliente de la aplicacion. Detiene solo el proceso que creo, conserva evidencia privada y restaura el entorno del proceso padre. Requiere tener contains-closed-bin como build privado validado.

Experimento opcional, solo cuando se autorice cambiar temporalmente memoria del Docker: despues de compilar TimeoutSequence.exe con el comando anterior, ejecutar node tools/e2e/labs/doc135-query/compare-keycache.cjs. Verifica etiqueta propia y 256 MiB iniciales; usa 768 MiB en dos secuencias y restaura 256 MiB en finally. No cambiar esta cifra en produccion por inferencia. No hay restart, DDL, cambio de compose o permisos adicionales para el lector. No ejecutar en paralelo con otras pruebas del laboratorio.

Informe 15-DiagnosticoSesionYCache.md documenta muestras frias/fallidas, limites de pooling/monitor y el prototipo SQL descartado. Los seis pares HTTP son fixture de IIS, no E2E autenticada del sitio. 16.7/8.4 permanecen abiertos y el sitio principal/configuracion/almacenamiento se conservan.

## Probar el handler ReadOnly con autorizacion real sobre datos sinteticos

setup-readonly-fixture.cjs crea solo en el Docker etiquetado doc135 tablas sinteticas system1/permisos de grupo y usuario/DETALLE_GABIENETE y un segundo gabinete de cuatro filas. Rechaza tablas anteriores sin marcador de propiedad. MERCANTIL queda intacta; RA y DA de estas sesiones apuntan al mismo laboratorio, no a bases reales. El usuario lector conserva solo SELECT; el seeder y los cambios temporales de un permiso usan el cliente administrativo privado del contenedor.

```powershell
node tools/e2e/labs/doc135-query/setup-readonly-fixture.cjs
.\tools\e2e\labs\doc135-query\measure-readonly.ps1 -BinaryDirectory "$PWD\.tmp\doc135-query-lab\readonly-bin"
```

El build debe contener el nuevo GabineteQueryReadHandler. El runner admite tambien el directorio privado de un build doc135-behavior para ligar la prueba al binario empaquetado. ReadOnlyFixture.cs inicia cuatro perfiles ficticios e invoca los metodos ASMX compilados mediante un proxy de laboratorio; el nuevo handler, Service, Resolve y helpers son los productivos, sin overrides de autorizacion. Comprueba d/fechas/cursor, dos gabinetes, identidad falsificada, precedencia/fallback/revocacion de permisos, sesiones ausentes/expiradas y Snapshot de claves sin publicar secretos. Global.asax de fixture registra modo de sesion/intervalos, no cambia el Global de la aplicacion. El escritor positivo solo agrega/retira una clave sintetica y un marcador privado.

measure-readonly.cjs restaura el permiso de fixture en finally; el proceso IIS propio se detiene al terminar. Ejecutar sin otras pruebas que cambien estas tablas. No usar cuentas, sesiones o registros de negocio; no habilitar endpoints de fixture en la aplicacion. La prueba no acredita SSO real o proveedores de sesion distintos del InProc medido. Los errores/prototipos anteriores se conservan como historia. Informe 16-LecturasSesionReadOnly.md y flujo 14 documentan el codigo final y 8.4 pendiente.

El sitio principal conserva su DLL/configuracion: para usar el frontend nuevo es necesario instalar conjuntamente el binario, ASHX y assets de un paquete compatible. Este runner solo los copia al sitio privado de prueba y no realiza ese despliegue.


## Verificar diagnostico y errores reales del proveedor

Con el Docker existente y reader.json autorizado, desde la raiz del repo:

~~~powershell
node --test tests/doc135-consulta-gabinete.behavior.test.cjs tests/doc135-gab-provider-proof.test.cjs
.\tools\e2e\labs\doc135-query\verify-diagnostics.ps1
~~~

El primer comando compila sin red y verifica las regresiones/paquete. El segundo usa por defecto ese build privado; -BinaryDirectory permite otro directorio bajo .tmp del mismo repo. Comprueba etiqueta doc135 y destino de reader.json (127.0.0.1:33135/doc135_lab), compila la fixture junto a las dependencias de ese build y registra hashes/evidencia en .tmp/doc135-query-lab/gab-diagnostic-provider-latest.json. No instala DLL. Las credenciales se leen solo en memoria; no se imprimen ni se pasan como argumentos.

14 casos de Query/Suggestions prueban timeout real con CommandTimeout=1 y SELECT SLEEP(2), tabla inexistente, conexion a loopback cerrado sin credenciales, limite del lector, cierre controlado de recurso, autorizacion/metadatos bajo identidad/permisos sinteticos y recuperacion. Dos casos mas preservan el timeout con logger que lanza. Cada fallo compara codigo, mensaje completo/reintentabilidad, referencia y etapa. El numero 0 de MySQL no se compara como texto de mensaje: se inspecciona su TimeoutException interno. No se inventa un timeout en navegador ni se modifica SQL del producto.

Se envian solo SELECT fijos (24 planes de fixture y un preflight en la corrida documentada); no hay CREATE, GRANT, KILL, cambios de datos o indices. Si existe doc135_gab_missing_fixture, la fixture se detiene sin alterarla. MySql.Data puede ejecutar su propia gestion de timeout; no se declara que terminar la solicitud pruebe cancelar SQL en el servidor. El fallo Dispose es un wrapper que cierra conexion real y luego lanza; no un defecto espontaneo del conector.

validate-diagnostics.cjs exige matriz completa, recuperacion/recursos y diagnostico permitido antes de aceptar PASS. La salida no contiene SQL, criterios, nombres de usuario, conexiones o credenciales. Es prueba nativa de proveedor y del servicio; no es ASMX/IIS/Chrome ni acredita permisos/login reales, distribucion productiva o rendimiento. Detalle: Doc/Tecnica/Opsxj/doc-135-docuarchi-actualizacion-consulta/26-VerificacionProveedorDiagnostico.md.

## Autocomplete por prefijo: equivalencia y medicion del candidato

Con la evidencia compilada actual, ejecutar .\tools\e2e\labs\doc135-query\verify-suggestion-prefix.ps1. Reutiliza doc135_reader/127.0.0.1:33135/doc135_lab y las tablas sinteticas existentes, sin DDL/DML. -BinaryDirectory admite solo build bajo .tmp del repositorio. La etiqueta Docker, version 5.7.44 y 7,1 M se comprueban antes de medir.

SuggestionPrefixMeasurement.cs contrasta 216 conjuntos SQL independientes con Service/Builder/Repository compilados (dos collations, tres campos y tres modos), incluyendo DBT 2/NULL/-2/0/1, ceros, negativos, Unicode y signos literales. Mide ocho casos grandes con tres muestras y EXPLAIN del plan efectivo fuera del cronometro. Guarda parcial RUNNING/FAIL, exige 216/24 para PASS y registra SHA de assembly/fuente/runner/evidencia en suggestion-prefix-latest.json. Un exit 0 con matriz incompleta se rechaza. No mide login, HTTP, resolver metadatos real, concurrencia, cache fria o SLA productivo; no afirmar equivalencia entre Prefijo y Contiene. Informe 29 documenta resultados y limites.

## Codificacion del ASPX en IIS aislado

.\tools\e2e\labs\doc135-query\verify-encoding.ps1 reutiliza solo DLL privadas bajo .tmp y levanta un IIS Express propio en loopback. La configuracion windows-1252 se crea solo dentro de la fixture; nunca se edita/copia Web.config del producto. Original sin BOM, variante solo con cabecera y archivo candidato real se contrastan por HTTP y DOM en Chrome con JavaScript deshabilitado y recursos externos bloqueados. Sin login, consultas de datos ni cookies persistidas. El proceso propio se detiene en finally. Resultado privado y puntero .tmp/doc135-encoding-latest.json; diez comprobaciones requeridas por el recorrido. No demuestra la configuracion ni reparacion de produccion; ver informe 30.
