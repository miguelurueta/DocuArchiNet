# DOC-133: productor corregido y nuevo ensayo preparado

Fecha: 2026-12-12, America/Bogota. Tras «continua» se corrige el productor de prueba y se prepara una ventana nueva, sin ejecutar efectos reales. **77/80 tareas**; 14.3, 14.4 y 15.3 siguen abiertas. El lote82 confirmado del corte62 se conserva.

## Corrección del ensayo

El escritor congelado obtiene `NombreArchivo` de `File.Name.Replace("/", "-")`, lo entrega al almacenamiento interno y lo devuelve al adaptador. Cambiar únicamente el argumento `NombreDocumento`, como hacía el productor60, no cambia esa expresión: alimenta el campo NOMBRE del gabinete. La lectura62 acreditó índice/listado originales y un intento confirmado; no se atribuye por inferencia un valor al campo NOMBRE que no fue leído.

El overlay nuevo envuelve sólo la llamada `InvocarAlmacenamiento` del constructor del adaptador legacy. El helper de laboratorio crea una copia adicional de los mismos677bytes con nombre fijo `DOC133 Diferencia controlada.pdf`, pasa su ruta al escritor y conserva la copia ICWork canónica, el original, el comando y sus huellas. No cambia fuentes productivas, escritor, vbproj, endpoints o estados SQL. El MSBuild aislado sustituye únicamente el adaptador generado e incluye el helper desde .tmp.

El helper exige raíz/archivo propios, contexto LOCAL/141/2/7, perfil24/versión38, cliente r1/a1, nombre/hash/677bytes exactos, runtime propio y vigencia. Rechaza rutas ajenas y enlaces en sus ancestros. Un marcador CreateNew permite una sola selección. Verifica la copia de origen y la adicional por SHA256; mantiene un handle de lectura que impide escritura y permite la copia y borrado usados por el legacy. Al salir cierra el handle y elimina sólo la copia adicional propia y su carpeta vacía, incluso si el escritor ya borró el archivo. El hermano pasa sin crear o eliminar archivos.

El marcador conserva `ARGUMENT_SELECTED` y `writerCompleted=false`; ahora incluye `argumentType=RutaArchivoAlmacenar` y `copySha256`. El sellador exige esos campos y rechaza el marcador antiguo. No acredita por sí mismo efecto, diferencia persistida, causalidad o reparación. La provisión sólo puede continuar si observa por el recorrido normal INCIERTO con IDs positivos para el seleccionado y CONFIRMADO para el hermano; un resultado inesperado detiene la ventana, sin reintento o estados fabricados.

## Verificación local

- **54 pruebas locales PASS**, sin omisiones, en una corrida conjunta de nueve suites DOC133 de fixture, lectura, integración, preparación, puente, laboratorio, continuidad, CSRF y matriz textual. Las corridas focales previas se solapan y no se suman.
- Dos sondas nativas del helper ejecutan las terminaciones con/sin borrado legacy: bytes idénticos, copia mediante File.Copy, rechazo de escritura, una selección concurrente, comando intacto y limpieza idempotente que conserva la copia canónica. Cubren runtime/vigencia/actor/hash/rutas ajenos y contenido alterado antes del marcador.
- La expresión del nombre se extrae del escritor real y se compila en la sonda: produce el nombre distinto para la copia adicional y el original para ICWork. Se invoca además `RetornoDocumentalConfirmable` real: rechaza el primero y acepta el segundo con un retorno sintético YES/IDs positivos. **No se ejecuta el cuerpo SQL del escritor.**
- Compilación completa aislada: **0 errores, 309 advertencias, 1022 entradas de proyecto**. Cinco lectores acreditados para candidato y retorno: preparado, causal, continuidad, restauración y cierre; guardas nativas sin conexión PASS.
- D-12 conserva el FAIL original del congelamiento y la excepción exacta de siete líneas DOC132 aceptada; baseline intacto, mismo escritor desde DOC132 y demás objetivos congelados conformes. No presentar ese FAIL como un PASS estricto nuevo.

El transporte/SQL de las pruebas de provisión es simulado; las pruebas de archivos usan NTFS local. Esto no acredita MySQL/IIS, reparación completa, rollback de negocio/control/auditoría, carrera real o la E2E de tres archivos.

## Paquete revisable

| Elemento | Preparación nueva |
|---|---|
| Estado | **PREPARED_NOT_AUTHORIZED** |
| Ventana | `1e5f216fbaeeffda63c3e6381b2a3832` |
| FixtureRunId | `421a32ddb40f49cf535a0672d64f9361` |
| Propósito | RESTORATION_INTEGRATION |
| Manifiesto | `.tmp/doc133-lab-1e5f216fbaeeffda63c3e6381b2a3832/laboratory.json` |
| SHA256 del manifiesto | `f5a474f0826b74e150ef87c0ec4e905ca44fc7a79302e20bf8fecd41947947ba` |
| Candidato aislado | `0350d79e7df6e1d1b897412ff8ccc3f52fff6d1d54c1fafd884a192b731cc566` |
| Retorno compatible | `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |
| Copia offline | 8494 contenidos, 1307 fuentes/proyecto y 17 archivos nativos ligados por hash; seis assets y lease preparados sin activar |
| Sitio/pool propuestos | `DOC133Lab-1e5f216fbaeeffda63c3e6381b2a3832`, puerto8137, aplicación `/GestionDocumental-Docuarchi.net/` |
| Destino y cuenta | LOCAL, usuario141/empresa2/nivel7, perfil24/versión38; el IIS propio usa la base compartida configurada, no una base nueva |
| Vigencia del helper | Hasta `2026-12-13T12:31:18.1120000Z`; no ampliar o modificar silenciosamente |

Comprobación offline `2026-12-12T12:33:17.711Z`: **PASS_OFFLINE_FIXTURE_PREPARATION**. Cápsula, seis assets, nueve artefactos protegidos y fuentes/nativos conformes; sin installation, autorización ejecutiva, claim, journal, backup activado, resultado real o scope derivado de reparación. Cero conexiones SQL, sesiones de aplicación o cambios IIS. Configuración, binarios, propuesta de concesión y evidencia se conservan excluidos de Git; no hay credenciales.

DLL principal conservada: `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179`. El sitio anterior4f9b permanece con retorno compatible; manifiesto, resultado, referencias y marcador anteriores mantienen sus hashes. Se preservan propuesta/resultado/concesión237c; no se reabren sus consultas o presupuestos. Esta comprobación es de archivos, no otra lectura de datos o PDF.

## Alcance ejecutivo pendiente

Se propone instalar únicamente el sitio/pool propio8137 y ejecutar una vez el conductor existente con credenciales efímeras de consola privada. Máximos de provisión: un plan, un lote, un expediente, dos recepciones, dos llamadas de almacenamiento/dos documentos y una detención sobre la fixture nueva. No intervenir82 ni los casos aceptados.

La misma concesión debe autorizar explícitamente una entrada nativa RESTORE sobre los IDs propios observados: transacciones de reparación/rollback/carrera y consulta durable, sin writer ni nuevos documentos durante esa fase. Presupuesto exterior: una sesión,600HTTP,180SELECT instrumentados y900s. Presupuesto nativo:48transacciones,2048SELECT de control instrumentados y900s, con timeout de transporte120s. No atribuir al contador instrumentado las lecturas internas no instrumentadas. Al terminar se restauran los seis assets propios al retorno compatible y se conservan recursos/evidencia; no reiniciar o instalar la aplicación principal.

Después de aprobación de esta propuesta, los comandos previstos son `install-doc133-laboratory.ps1 -WindowId 1e5f216fbaeeffda63c3e6381b2a3832` y el recolector privado `run-doc133-restoration-laboratory.cjs <laboratory.json>`, con concesión ejecutiva ligada al SHA anterior. No se han ejecutado. El runbook exige autorización propia para esta ventana mutable; las autorizaciones consumidas4f9b/237c no la sustituyen.

14.3 requiere el resultado real del flujo integral; 14.4 mantiene la E2E de tres archivos separada y 15.3 el vínculo integral. No se cierra o archiva DOC-133 por esta preparación. La edición preexistente del vbproj queda fuera del commit de esta corrección.
