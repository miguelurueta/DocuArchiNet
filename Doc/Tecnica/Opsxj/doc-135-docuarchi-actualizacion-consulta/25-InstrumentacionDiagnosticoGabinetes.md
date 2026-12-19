# DOC-135: captura por etapa y referencia de consulta

Fecha: 2026-12-18. 16.13 completa en código candidato; la DLL principal no se instala.

Query/Suggestions ya llaman al destino privado GAB del informe 24 cuando fallan, con exactamente la Correlacion del DTO que devuelven. La etapa es local por invocación; no se añade estado compartido, campo público, endpoint ni parámetro de activación. Los WebMethod ASMX, el cliente JavaScript, SQL, permisos y catálogo PublicError permanecen iguales.

## Qué identifica

| Etapa | Frontera real |
|---|---|
| REQUEST | Validación inicial del servicio o entrada del handler |
| AUTHORIZE | Identidad, gabinete permitido y permisos en Resolve |
| METADATA | Configuración de campos y composición del contexto autorizado |
| CONNECTION | Factory de conexión del repositorio |
| COMMAND | Creación y enlace del comando/parametrización |
| EXECUTE | ExecuteReader o llamada al repositorio sin etapa más profunda |
| READ | Lectura/proyección de filas del lector |
| DISPOSE | Cierre que falla sin una causa primaria previa |
| BUILD / CURSOR / PROJECT | Plan, cursor o proyección del servicio/sugerencias |
| BUDGET | Presupuesto de lectura vencido antes/después del comando; no demuestra SQL enviado |
| SERIALIZE | serializer.Serialize del handler; relanza el error original |

ReadRows deja que prevalezca una marca más profunda. El adapter marca AUTHORIZE hasta terminar permisos y METADATA desde la configuración de campos; las marcas del repositorio conservan CONNECTION/COMMAND/EXECUTE/READ/DISPOSE. Los helpers legacy que ya convierten un error a texto conservan solo la causa disponible; este cambio no recupera mensajes internos que esos helpers descartaron.

WithResource sustituye los Using del recorrido de lectura de este repositorio: si fallan cuerpo y cierres conserva la misma instancia/etapa primaria y sigue liberando los propietarios exteriores. Si solo falla un cierre, propaga DISPOSE y conserva el resto de liberaciones. No se registra una segunda causa Dispose descartada como si fuera la primaria. CreateCommand libera su recurso si BindCommand falla. No afecta ClassAlmacenamiento ni el repositorio/sink SII.

## HTTP y alcance de captura

Los errores funcionales de Query/Suggestions siguen HTTP 200 con Error y Correlacion. El handler conserva 405 para verbo y 415 para Content-Type; los otros rechazos funcionales conservan 200. Sus fallos de entrada generan ReadRequest/REQUEST con la referencia de su DTO. Los errores contenidos por Query/Suggestions no vuelven a registrarse por el handler.

Al fallar la serialización, el handler registra ReadRequest/SERIALIZE con la referencia del DTO que intentó enviar y relanza; no transforma el error en otra respuesta ni afirma que el navegador recibió ese DTO. Response.Write/transferencia, errores de configuración anteriores al bloque protegido y deserialización/binding ASP.NET anterior al WebMethod no quedan cubiertos. Se conservan los contratos públicos; no se agrega una cabecera ni un identificador nuevo al cliente.

ElapsedMs mide tiempo monotónico desde el inicio del servicio/handler hasta su catch, antes de intentar escribir el evento. El reloj ASMX empieza tras adquirir Session. No mide por separado duración SQL, espera previa de sesión, transferencia o render; esas mediciones siguen en 6.3. La etapa BUDGET evita atribuir a ExecuteReader un plazo agotado antes de llamar al repositorio.

La ruta/nombre y las cotas del informe 24 se conservan: App_Data/GabineteQueryDiagnostics/gab-errors-YYYYMMDD-pPID-GUID.jsonl. En el candidato se crea con el primer error si la identidad del pool dispone de permisos. La instalación principal mantiene la DLL anterior: no se promete que esa ruta ya capture sus solicitudes actuales.

## Evidencia

- Build aislado y paquete permitido PASS. 1.151 comprobaciones Gabinetes = 922 previas + 70 de destino + 159 nuevas de pipeline; 175 SII compiladas aparte. Incluye compatibilidad de constructores, errores/códigos por etapa, referencias exactas, logger indisponible, causas de Dispose, presupuestos previos al SQL, handler/serialización y 24 llamadas concurrentes sin cruzar referencia/etapa.
- El timeout de los códigos MySQL -2/3024 y el código desconocido se prueba con excepciones del proveedor construidas en la fixture. No es un CommandTimeout real de SQL; ese caso de 16.14 sigue pendiente.
- IIS Express privado: 55 comprobaciones HTTP PASS, ocho casos de fallo y dos éxitos. Usa los WebMethod productivos sin identidad (SESSION_EXPIRED), handler productivo y composición fija sintética para BUILD/CONNECTION/EXECUTE. Cada error tiene exactamente un evento con referencia/etapa coincidentes, sin centinela del criterio; los éxitos no generan eventos. Hubo fallo real del conector al abrir loopback cerrado y llamada ExecuteReader con conexión cerrada; no se ejecutó SQL en esa batería. App_Data bloqueó descarga de un archivo existente.
- MySQL Docker autorizado existente: siete comprobaciones, cinco SELECT y cuatro conexiones liberadas PASS. Lee ambos catálogos reales, tipos/índices, dos filas, lectura por parámetro y error real al exceder maximumRows; conserva READ y libera su conexión. No DDL/DML ni cambio de datos. No es prueba de rendimiento ni login/permisos de producción.
- Los dos textos SQL de metadatos son idénticos a HEAD anterior, así como sus parámetros/plazo. Los fixtures de auth/repositorio están solo en App_Code del host privado o en C# de tests; no hay hooks de fallo productivos, escrituras documentales ni nueva ventana SII real.

Evidencia compilada: .tmp/doc135-behavior-1J0wpP/evidence.json (SHA 342989c52eb0c0f4c542697d7275da4e348e620f21cd860df47a502f09cbc1aa), DLL candidata f98b1af4e8eec205583006d9c9917cd64ab66bb31c4fa3860940bc0513ae21c9, base 06879a8c04cd7f711442be3c13dab9fa610c394d. Evidencia HTTP: C:/Users/maum_/source/repos/_build/doc135-gab-stages/iis-d1a1ef533629408baebb364bc854ac68/result.json. SQL: C:/Users/maum_/source/repos/_build/doc135-gab-stages/sql-final.json. final-compiled.log conserva la corrida final; compiled.log es anterior a BUDGET. La primera fixture HTTP usó un nombre de enum TLS no disponible en el conector; dos hosts fallaron antes de ejecutar métodos. Se retiró solo esa opción privada, sin tocar la configuración TLS del producto. Se preservan esos intentos separados de las corridas PASS. Docker se inspeccionó fuera del aislamiento y se ajustó la lectura de su etiqueta por el escapado de PowerShell; no se modificó el contenedor.

Los procesos IIS propios se detuvieron; la aplicación principal conserva DLL B1C1AC8E51BC52A3EF85820437ECE533D3C51A13ED6515CFECB25EC3F87E9492. El candidato/paquete fue verificado antes del commit; no certifica el SHA final de publicación. No se renovó la batería visual de navegador ni se instaló/desplegó a producción. 16.14 permanece abierta por sus escenarios reales completos; 16.18 mantiene aceptación visual, permisos/cache/concurrencia de sesión y otros pendientes. El resto del DOC conserva sus gates.
