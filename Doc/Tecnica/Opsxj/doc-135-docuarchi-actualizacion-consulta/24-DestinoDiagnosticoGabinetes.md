# DOC-135: destino privado de diagnóstico de Gabinetes

Fecha: 2026-12-18. 16.12 completa; 16.13 pendiente de conexión al recorrido real.

Se agrega Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryDiagnostics.vb con IGabineteQueryDiagnosticSink, GabineteQueryDiagnostics y GabineteQueryDiagnosticFileSink. El serializador y destino son independientes de SII. Se replica su patrón acotado con nombres/directorio/mutex propios; las clases y el contrato SII permanecen intactos.

**Este corte todavía no captura automáticamente las excepciones de Query/Suggestions/handler.** Implementa y prueba el destino; la instrumentación con la referencia que ve el usuario corresponde a 16.13 y su aceptación real a 16.14/16.18. No se instala la DLL candidata.

## Ruta y contenido

Desde la raíz física de la aplicación en cualquier servidor:

~~~text
<raíz de la aplicación>/App_Data/GabineteQueryDiagnostics/
gab-errors-YYYYMMDD-pPID-GUID.jsonl
~~~

Ejemplo de nomenclatura: gab-errors-20261218-p1234-0123456789abcdef0123456789abcdef.jsonl. La ruta no depende del request. App_Data conserva la protección del host; no se agrega endpoint de descarga. La sonda sobre un archivo existente en IIS local recibió 404.8 por segmento oculto.

Cada línea JSON v1 contiene Utc, Operation (Query/Suggestions/ReadRequest), Reference, Stage, ElapsedMs, Exceptions y Truncated. Las excepciones conservan Type/HResult/MySqlNumber y hasta ocho nombres de métodos sin rutas de fuente. Message solo admite categoría técnica o código GAB conocido: nunca ex.Message/ex.ToString arbitrarios, SQL, parámetros, usuarios, gabinete o documentos. Desconocidos se reducen a DETAIL_REDACTED. Mark/AtStage preservan la instancia original y una clave de etapa separada de SII.

## Límites y fallos

16 KiB por evento, ocho excepciones/ocho métodos por excepción, 1 MiB por segmento, 16 MiB y 32 segmentos propios; retención 14 días UTC. Rota por fecha/tamaño y no añade otra línea a un segmento incompleto. Conserva archivos de otros nombres y el directorio SII. Rechaza raíz UNC/ruta relativa y no sigue reparse points.

Mutex local por ruta canónica, 50 ms de espera y presupuesto cooperativo de 100 ms entre operaciones; no puede interrumpir una llamada de disco ya iniciada ni coordinar distintos servidores/sesiones Windows. Sin colas ilimitadas. TryRecord devuelve False si serializar/escribir/rotar/limpiar falla: no cambia el resultado original. Ausencia de log no acredita ausencia de fallo. Las ACL del pool se comprueban al desplegar; la sonda local ejecutó el componente desde el proceso de pruebas, no desde la identidad IIS.

## Verificación

- 70 comprobaciones nuevas sobre VB compilado PASS: secretos centinela, contexto de lista permitida, referencias/etapas, códigos MySQL, cadena/límite, métodos, independencia SII, logger que lanza/rechaza, escritores paralelos y dos procesos, rotación/retención/cotas/línea incompleta, acceso denegado real, junction, destino inválido y contención del mutex.
- 992 comprobaciones Gabinetes totales PASS (incluyen esas 70), 175 SII compiladas PASS. Se reutiliza el runner nativo existente y se incluye el nuevo C# en su snapshot de fuentes. No son 992 más 70.
- Build y paquete privados PASS: 13 Compile/18 Content; 203 archivos permitidos. El empaquetador exige gabDiagnosticAssertions y la fuente de su prueba además de la evidencia SII. El conteo general ahora extrae la línea DOC135_BEHAVIOR_PASS y no confunde el subtotal GAB con el total.
- HTTP real sobre un registro temporal existente: 404, hiddenSegment=true, publicEventExposed=false. Se guardó evidencia privada y se retiraron únicamente el archivo y el directorio vacío creados por la prueba. No se cambió Web.config ni se instaló la DLL.
- La primera aserción UTC intentó volver a analizar el texto de un JToken que Newtonsoft ya había convertido a DateTime. Se corrigió el oráculo para comprobar el tipo y Kind=Utc. El paquete rechazó correctamente la evidencia antigua tras ese fallo. La ejecución final regeneró prueba y paquete sin relajar la validación.

Evidencia compilada final: .tmp/doc135-behavior-suLxMH/evidence.json; SHA evidence 1dc2c6cd56e3d3f586421ff8fb6a556ef321ca0800f3c407471df2b077be434a. DLL candidata dbb1a3eb5f8f121ce7d89ed131d4ab549847f8a0c31ebc0933ae8c9adb51ef62. Base 05eddc2eb856bb974007d0a844ab92e577efd0b7, fuentes modificadas según sourceInputs; este paquete privado anterior al commit no certifica el SHA final de publicación.

La sonda HTTP usó la DLL aislada de .tmp/doc135-behavior-MtXae4, con el mismo archivo VB del destino, antes del ajuste del conteo del runner. El build final es .tmp/doc135-behavior-suLxMH. Los niveles de evidencia no se confunden con la DLL activa del sitio, que conserva SHA B1C1AC8E51BC52A3EF85820437ECE533D3C51A13ED6515CFECB25EC3F87E9492.

Artefactos privados adicionales: C:/Users/maum_/source/repos/_build/doc135-gab-diagnostic/{final-compiled.log,http-proof.json,private-event.jsonl,probe-file.json}. La copia inicial no incorporó las fuentes por un error de enumeración de PowerShell y produjo una corrida de la base anterior; compiled.log no es evidencia del candidato GAB. candidate.log/candidate-fixed.log conservan los intentos anteriores separados del final. No se ejecutaron importaciones SII ni nuevas pruebas de navegador completas; no se modificaron tablas, almacenamiento, consultas SQL, DTO o helpers compartidos.
