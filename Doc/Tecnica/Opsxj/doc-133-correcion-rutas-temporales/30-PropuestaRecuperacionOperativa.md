# DOC-133: propuesta de recuperación operativa y continuidad

Continuación posterior: promovida a D-13–D-17/RQ-13–RQ-17 para implementación local. El [corte31](31-RevisionDocumentalImplementada.md) registra seis tareas adicionales verificadas y la capacidad real pendiente de lectura autorizada. Lo siguiente conserva la propuesta original; no acredita la recuperación integral.

Fecha: **2026-12-09**. Solicitud: analizar la solución como arquitecto y plantear una recuperación utilizable. **Propuesta, no implementación ni autorización de efectos.** El código desplegado y sus46/47 tareas conservan su estado. No se consultó SQL operativo, autenticó, desplegó o modificó datos durante este análisis.

## Decisión recomendada

Resolver en una misma entrega de producto dos capacidades independientes: **continuar pendientes elegibles conservando las incidencias**, y **restaurar metadatos acreditados del documento existente desde la interfaz**. Compartir un diagnóstico de servidor que explique ambas decisiones. Mantener D-06: continuar trabajo no equivale a levantar una incertidumbre ni a declarar completado el lote.

Priorizar la continuidad para que la reparación de un documento no paralice todos los demás. El flujo de reparación se incorpora a la misma entrega con pruebas transaccionales/E2E y retorno compatible; no se difiere a otra herramienta manual. Las etapas de implementación son revisables, pero la aceptación incluye ambos recorridos.

No modificar el escritor protegido, sustituir originales, recalcular planes históricos, normalizar nombres de forma silenciosa, borrar intentos o limpiar estados mediante SQL manual. No crear otra plataforma E2E ni flags de activación por usuario. Reutilizar ASMX, permisos, staging, controles independientes y diagnóstico existentes.

## 1. Hechos, datos aportados e incertidumbres

| Categoría | Evidencia y límite |
| --- | --- |
| Verificado operacionalmente |20163 se cerró sin invocación;10213 quedó recibido/NO_INICIADO, revisión6.9678/19093 permanece incierto con documento11455/inventario32858 y expediente717/relación1141. Las observaciones tienen fecha y no son una lectura actual posterior a cambios manuales. |
| Verificado por lectura1219 |34SELECT, parada DOCUMENT_VALUES_INVALID; no comparación completa antes/después. El fallo conjunto no identificó el campo. Ventana consumida. |
| Aportado por el usuario |Origen del archivo incluye una raya Unicode U+2014; el nombre leído del índice muestra U+00E2. El usuario dice haber cambiado el listado y aporta un objetivo durable cuyo Valor coincide con ese listado. No se recibieron bytes/charset/HEX que distingan corrupción persistida de visualización del cliente. |
| Sin confirmar |Qué UPDATE manual llegó a ejecutarse; nombres/índices actuales; cadena de conexión/charset efectivo del escritor y lector; motores de tablas físicas; prueba byte a byte del PDF almacenado. No asumir que una representación visible demuestra esos hechos. |
| Regla vigente |123447 es un marcador genérico sin antecedente causal validado. No convertirlo en CONSOLIDAR_CAUSAS_V1 ni atribuirlo a19093 por proximidad. |

La primera comprobación de implementación debe obtener en **una consulta de diagnóstico de producto** toda la evidencia necesaria, con resultado por campo y límites explícitos. No continuar una secuencia indefinida de sondas manuales ni cambiar la hipótesis después de cada consulta.30c7 sigue siendo una propuesta de lectura anterior, sin ejecutar; este documento no la autoriza ni la convierte en el flujo final.

**Cambio observado de runtime durante el análisis:** DLL en disco SHA256 `7ac4cd6c5232a1c874bea6e6ad01cc56e735cfca9c93c3d3a8f3c976dac027a4`; DLL/PDB con fecha2026-12-09T16:02:48UTC. Es diferente del candidato A4bf075d1...de la activación histórica. No se compiló ni reemplazó ese archivo en este turno y su origen no se atribuye a una acción concreta. El --check de30c7 devuelve **DOC133_SELECTED_WINDOW_RUNTIME_CHANGED** antes de SQL/consola/claim. Conservar esa negativa; no actualizar el manifiesto silenciosamente ni afirmar qué assembly está cargado en IIS o que A conserva sus bytes actuales. La propuesta no depende de restaurar el binario anterior: P01/P18 deben revalidar el baseline actual.

## 2. Causas de diseño comprobadas en código

| Hallazgo | Punto exacto | Consecuencia |
| --- | --- | --- |
| La incertidumbre se confunde con la posibilidad de levantar una pausa |`CoordinadorImportacionCarpetas.ReanudacionLote.vb:MotivoControlLote`, línea6, y `MySqlImportacionCarpetasRepository.ReanudacionLote.vb:PersistirReanudacionLote`, línea25 |Se rechaza PENDIENTE_VERIFICACION antes de permitir continuar otros recursos; el UPDATE exige DETENIDO. |
| El procesamiento independiente ya tolera incertidumbre aislada |`ServicioConsultaImportacion.vb:ProyectarEstado`, línea48; `MySqlImportacionCarpetasRepository.Control.vb:ValidarReservaDocumental`, línea138 |Con controles independientes válidos, sin pausa y sin escritor vivo, ya existen barreras para reservar otro archivo conservando lote/raíz inciertos. Falta la operación coherente que habilita ese recorrido desde la pausa. |
| La UI vuelve a bloquear al archivo recuperado por indicadores globales |`ImportacionCarpetas.js:accionesRecurso`, línea104 |Aunque se arregle la pausa, la rama continuidadPreparado exige ausencia global de incertidumbre/intentos;10213 podría seguir sin acción. Hay que alinear capacidad del recurso y servidor. |
| El editor actual no repara documentos existentes |`CorreccionNombreImportacion.vb:MotivoBloqueo`, línea174 |Exige NO_INICIADO, sin resultado/intento ni incertidumbre global. No puede reparar el índice de un documento ya creado como11455. |
| El cierre nuevo no es reconocido por el editor previo |`MySqlImportacionCarpetasRepository.CorreccionNombre.vb:HistorialNombreSinInicio`, línea43 |Sólo acepta RESERVA_CERRADA_SIN_INICIO y un diario exacto de dos eventos. No reconoce el cierre canónico RECUPERAR_PREPARADO_V1 ya usado en20163. |
| Hay conocimiento de campo en producto, pero no una revisión completa utilizable |`PerfilImportacionCatalogAdapter.Documento.vb:LeerAlmacenamientoConNombreListado`, línea140; `CampoComprobacion`, línea215 |El verificador termina en la primera diferencia y devuelve Boolean; nombre del índice se agrupa como INCORPORACION. No ofrece actual/esperado/acción por campo en un contrato de producto. Los13booleanos recientes pertenecen a herramientas de prueba. |
| Verificar intento puede modificar antes de concluir la comprobación |`CoordinadorImportacionCarpetas.Reconciliacion.vb:ReconciliarIntento`, línea43 |CompletarNombreListado se invoca antes del verificador. No reutilizar ese endpoint como consulta de diagnóstico. |
| Un conteo de eventos no es el certificado completo de aislamiento |`MySqlImportacionCarpetasRepository.ControlFocal.vb:HayEscritorVivoFocal`, línea170 |Sirve de preselección; la nueva continuidad debe validar cuerpos canónicos, identidad/claim, creación y exclusión actual. No declarar seguro un intento sólo porque existen tres filas. |

Estas brechas explican por qué cerrar20163 no completó la recuperación ni habilitó el resto. No es suficiente añadir una etiqueta al botón ni aceptar cualquier nombre como equivalente.

## 3. Modelo de operación: tres decisiones distintas

| Decisión | Puede cambiar | Debe conservar |
| --- | --- | --- |
| Revisar inconsistencias |Nada: lectura de control/metadatos/original autorizado |Pausa, estados, revisiones, archivos, documentos y auditoría de negocio |
| Continuar pendientes elegibles |Pausa y revisión del lote mediante CAS; evento de control |INCIERTO/PENDIENTE_VERIFICACION, marcadores/claims de archivos apartados, IDs y documentos existentes |
| Reparar y verificar documento existente |Sólo metadatos textuales acreditados; después confirmación del mismo intento/archivo y consolidación común |PDF/IDs/origen/plan y marcadores no explicados |

```mermaid
flowchart TD
  A[Revisar lote] --> B[Pendientes elegibles]
  A --> C[Documentos con inconsistencias]
  B --> D{Exclusión y procedencia acreditadas}
  D -->|Sí| E[Continuar pendientes]
  D -->|No| F[Explicar bloqueo específico]
  C --> G[Actual / esperado / acción por campo]
  G --> H{Sólo metadatos reparables y PDF acreditado}
  H -->|Sí| I[Restaurar y verificar el documento existente]
  H -->|No| F
  E --> J[Incidencias conservadas]
  I --> J
```

La UI debe comunicar, por ejemplo: «Hay pendientes que pueden continuar y documentos por revisar». Al terminar los elegibles, mostrar «Pendientes procesados; quedan incidencias». No mostrar «Lote completado» mientras la evidencia causal no lo permita.

## 4. Contrato de diagnóstico único de producto

Proponer `ConsultarRevisionDocumento` y `ConsultarContinuidadPendientes` en el ASMX existente. Consulta POST con sesión/CSRF/propietario/contexto/permisos; sin escritura de negocio ni asignación de listado. Los IDs documentales y valores esperados se obtienen del servidor, no se aceptan del navegador.

Resultado documental versionado: lote/raíz/archivo/intento y revisiones, identidad documental, estado de las pruebas, campos con código cerrado, valor actual y esperado **sólo cuando el usuario está autorizado a verlos**, causa, reparable/no reparable y motivo. Texto renderizado con textContent. No rutas físicas, tokens de claim, conexiones, cookies, stacktrace o SQL.

Separar etiquetas «Nombre técnico del PDF», «Nombre de listado», «Índice: etiqueta del catálogo», «Formato» e «Identidad». No pedir al usuario interpretar nombres de tablas. El diagnóstico técnico interno sí liga cada campo a una ubicación de la allowlist.

Extraer el comparador del verificador de producto para obtener todas las diferencias sobre la misma lectura. Reutilizarlo desde ComprobarAlmacenamiento y la revisión; no mantener otro comparador paralelo DOC111 con reglas divergentes. Orden de resultados determinista, paginación y límites; si faltan filas, hay duplicidad, esquema desconocido o sobrepaso, devolver EVIDENCIA_INCOMPLETA, nunca éxito parcial.

Los esperados provienen de plan/snapshot sellados, proyección nativa de nombre/índices vinculada al intento y objetivo de listado validado. La ausencia de vínculo exige revisar también la secuencia de correcciones frente a la reserva; no usar automáticamente el nombre original si hay historia incoherente. Comprobar el origen actual contra su prueba sellada: una edición manual de origen_doc no se legitima recalculando su hash.

Una observación de diagnóstico se liga a contexto, revisiones, identidad, perfil/esquema, conjunto de diferencias, huellas de datos actuales/esperados y vencimiento breve. Puede representarse mediante un token protegido del servidor; el token no sustituye la relectura transaccional. Cualquier cambio manual o concurrente exige revisar de nuevo. Mantener DTO/snapshots históricos sin cambios; nuevos contratos versionados.

## 5. Continuar pendientes: prioridad operativa

Añadir una operación distinta de ReanudarLote: `ContinuarPendientesSeguros` (nombre de contrato propuesto). ReanudarLote conserva su comportamiento histórico. La acción nueva no llama EvaluarReanudacionLote ni escribe estado=EN_CURSO para superar sus restricciones.

Precondiciones: usuario/contexto/permiso vigentes; lote no terminal, pausado y con control independiente íntegro; revisión esperada y diagnóstico fresco; ausencia acreditada de ejecutores de recepción/creación/guardado; pendientes con prueba de origen/valores y creación concordante. Un incierto sólo se aparta si el diario V2 canónico acredita inicio/gate/retorno, correspondencia de claim/contexto/snapshot/resultado y que no queda escritor invocando. Reutilizar codecs V2 y guardas nativas cuando se necesiten para la exclusión; edad o conteos SQL solos no conceden capacidad.

La clasificación debe distinguir incertidumbre documental aislable, incertidumbre de creación/identidad y origen desconocido. Una raíz sin creación e identidad acreditadas impide avanzar sus archivos; otras raíces acreditadas pueden ser elegibles. Para una raíz marcada por un evento genérico, no levantar su marca: permitir recursos ajenos sólo con las pruebas independientes y de creación que ya exige la reserva focal. Si no se puede demostrar independencia, bloquear ese ámbito y explicar por qué.

Bajo bloqueo del lote y CAS, revalidar capacidad y levantar únicamente detencion_solicitada, aumentar revisión y registrar CONTINUAR_PENDIENTES_V1 con prueba/contexto y resumen de exclusiones. Mantener estado PENDIENTE_VERIFICACION si lo estaba; no actualizar estados de raíz, cerrar intentos o crear documentos en esta operación. Si el conjunto de exclusiones excede el límite, declarar capacidad insuficiente o paginar la revisión explícitamente; no truncarlo.

La UI confirma el alcance («continuar elegibles; conservar los apartados»), espera acuse comprobado y relee estado. Después usa la coordinación independiente existente. Una pérdida de acuse consulta el mismo control; no reenvía mutaciones o inicia guardados por inferencia. Nuevas pausas, reservas, revisiones o escritores revocan la capacidad.

La rama especial de10213 debe consumir la misma capacidad de recurso que el servidor; no exigir hayIncertidumbre=false global si la reserva independiente lo admite. Revalidar al guardar: NO_INICIADO, sin claim ni resultado confirmado, original/valores concordantes y capacidad por recurso. Los confirmados e inciertos se excluyen de la cola; las exclusiones sobreviven recarga mediante estado durable, no mediante una lista efímera o un flag de activación.

## 6. Reparación de metadatos del documento existente

Proponer `RestaurarMetadatosDocumento`: operación explícita, sin puerto al writer, con permiso de corrección documental además de autorización del lote. El navegador confirma observación y campos permitidos; no envía tabla/columna/ruta ni nuevo texto libre. Servidor deriva los destinos y esperados acreditados.

Allowlist inicial, únicamente cuando difieran y la identidad completa sea inequívoca:

| Ubicación interna | Valor autorizado |
| --- | --- |
| `ra_cert_indice_expediente.segundo_nombre` |Nombre técnico efectivo acreditado para ese intento |
| Tabla física del gabinete, `NOMBRE`, si corresponde al catálogo |Mismo nombre técnico; oculto/vacío permitido por el contrato existente no se rellena arbitrariamente |
| `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` |Valor del objetivo de listado sellado; no el nombre técnico por defecto |

No modificar tipología, IDs, relaciones, formato, contenido del PDF, origen_doc, ruta_hash, staging, plan o snapshots. Una discrepancia fuera de la allowlist recibe explicación de revisión especializada, sin «Aceptar como correcto» ni relanzar almacenamiento. Cambiar un nombre de negocio a otro texto es una corrección distinta de restaurar el esperado histórico.

### Integridad física y codificación

Unir por IDs todos los vínculos y probar unicidad/propiedad/clasificación. Resolver el documento original almacenado por los mecanismos de autorización existentes, nunca por un path enviado por el usuario. Abrir una lectura estable del **original**, no una previsualización derivada o marcada. Comparar bytes/SHA256 con la recepción cuando el contrato de almacenamiento conserve esos bytes; si hubo transformación legítima, definir y acreditar su prueba antes de habilitar reparación. No inventar equivalencia ni certificar PDF por existencia de una fila. Si no hay prueba física suficiente, sólo diagnóstico y continuidad de otros ámbitos seguros.

Infrastructure/Documentos/Streaming ofrece componentes reutilizables de autorización/transporte, pero sus lecturas con FileShare.ReadWrite/Delete no bastan como retención de integridad para esta operación. Se necesita el adaptador de lectura estable de original y su validación de contención/identidad. Este punto y los motores transaccionales son gates técnicos tempranos, no descubrimientos aplazados hasta producción.

Comparar texto ordinal y bytes convertidos a una codificación común; verificar charset de columnas y de la conexión y la representabilidad exacta del esperado. En latin1 del sistema se usa CP1252: una raya Unicode no debe reemplazarse por guion ASCII por conveniencia. No aplicar una conversión genérica «â→—» ni eliminar guiones/espacios. Restaurar el texto acreditado, volver a leer y comprobar. El antecedente DOC132 de comparación binaria latin1/utf8 es relevante, pero no demuestra la causa del caso actual.

### Atomicidad, auditoría y concurrencia

Antes de habilitar reparación, acreditar mismo origen/DB permitido y motores InnoDB de **todas** las tablas que se escribirán, incluidos gabinete/índice y control. Si la instalación no los satisface, la interfaz explica la limitación y la continuidad sigue disponible; no ejecutar una falsa transacción. Una solución para motores no transaccionales o bases separadas exige un protocolo durable de reparación/compensación y decisión adicional; no cambiar ENGINE/DDL automáticamente.

Con transacción única: bloquear lote→raíz→archivo→intento→filas físicas en orden estable; reautorizar y releer identidad, resultado, revisiones, prueba de original, diagnóstico y valores actuales. Actualizar sólo campos incluidos mediante parámetros y CAS de valor anterior con comparación binaria tras convertir ambos lados a utf8. Cero filas o cambios concurrentes revierten todo. Registrar REPARAR_METADATOS_V1 con observación, anterior/nuevo y actores en auditoría de negocio; los logs/evidencias públicas sólo contienen códigos/huellas.

Verificar de nuevo con el comparador de producto usando **la misma conexión/transacción**. No llamar dentro de ella al coordinador actual o a GuardarReconciliacion público si abren otra Operar/conexión: causaría bloqueo propio o perdería atomicidad. Extraer/reutilizar su núcleo transaccional de persistencia. Sólo si todas las pruebas pasan, confirmar el mismo intento/archivo con sus IDs y ejecutar consolidación A dentro de la misma transacción. Cualquier fallo revierte metadatos, control y eventos; jamás invoca ALMACENAR.

Idempotencia: clave de operación y hash de solicitud, correlación con la observación y el intento bajo bloqueo del lote. Un acuse ambiguo se resuelve por consulta del resultado durable; dos pestañas no producen dos reparaciones/eventos. Después de commit no existe «rollback» borrando auditoría; una compensación sería otra operación acreditada. El lote/raíz pueden seguir inciertos por D-06 aunque el archivo quede confirmado; la UI lo explica.

## 7. Edición previa al guardado de10213

Reutilizar el editor conjunto de nombre/índices DOC132. Para reconocer el cierre20163, sustituir la comprobación exclusivamente legacy por un clasificador compartido que admita **ambos** cierres canónicos: RESERVA_CERRADA_SIN_INICIO y RECUPERAR_PREPARADO_V1/EJECUCION_CERRADA_SIN_INVOCACION. Validar el diario íntegro mediante los lectores existentes; nunca aceptar sólo Estado=RECHAZADO/Codigo o contar dos eventos para todos los protocolos.

La elegibilidad pasa a ser por recurso con aislamiento acreditado, sin relajar V1 o lotes sin controles independientes. Mantener originales/plan; registrar overlay y huellas de la corrección efectiva. Quitar un separador puede afectar extracción de índices: revisar ambos en el mismo editor y mostrar exactamente qué cambia. Corregir no almacena; guardar10213 sigue siendo una decisión explícita e independiente.

## 8. Contratos propuestos y puntos de integración

Los nombres siguientes son candidatos; se concretan al promover esta propuesta a especificación normativa.

| Operación | Entrada pública mínima | Salida/garantía | Integración |
| --- | --- | --- | --- |
| ConsultarRevisionDocumento |loteId,intentoId y revisiones |Reporte versionado, actual/esperado permitido, causas, capacidad y observación protegida; sólo lectura |ASMX/DTO, coordinador y comparador extraído de PerfilImportacionCatalogAdapter.Documento |
| ConsultarContinuidadPendientes |loteId,revisionLote,cursor acotado |Conteos/páginas de elegibles/apartados, motivos y observación; sólo lectura |ServicioConsultaImportacion, controles focales, diario V2 |
| ContinuarPendientesSeguros |loteId,revisionEsperada,observación,claveOperacion |Acuse durable de pausa levantada conservando incertidumbre; cero writer |Nuevo núcleo del repositorio; ReanudarLote legacy intacto |
| RestaurarMetadatosDocumento |loteId,intentoId,revisiones,observación,campos enum,claveOperacion |Resultado durable; misma identidad documental; cero writer |Adaptador textual allowlist + núcleo transaccional de reconciliación A |
| ConsultarResultadoRecuperacion |loteId,claveOperacion |Lectura idempotente del acuse, sin reejecución |Repositorio/auditoría existentes |
| CorregirNombre/Indices existentes |Contratos existentes |Reconocer cierre PREPARADO canónico y elegibilidad focal |Clasificador compartido de historial y editor DOC132 |

No hay paths/SQL/conexiones/IDs de documento elegidos por el navegador. Los codecs de eventos nuevos deben integrarse en lectores de recuperación, diagnóstico y sufijo causal, con validación estricta; no ignorar eventos desconocidos. Evaluar índices/esquema antes de prometer «sin DDL»; la opción preferida reutiliza ra_integracion_evento y serialización existente, con idempotencia serializada por lote y lectura acotada.

Archivos nuevos candidatos, a registrar en el vbproj y ajustar al promover las tareas: `Modelo/.../RevisionDocumentoImportacion.vb` para reporte/capacidad/contratos; `Services/.../CoordinadorImportacionCarpetas.RecuperacionOperativa.vb` para decisiones; `Infrastructure/Repositories/.../MySqlImportacionCarpetasRepository.RecuperacionOperativa.vb` para CAS/transacción/auditoría; `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.RevisionDocumento.vb` para comparación; `ComposicionRecuperacionOperativaImportacion.vb` en esa última carpeta para puertos/permisos; `LectorOriginalDocumentalImportacion.vb` para lectura física estable. Las elipsis conservan las carpetas del módulo actual. Reutilizar los tres JS existentes para esta primera entrega, sin añadir otro frontend.

El preparador de despliegue A fija1.000 entradas de fuentes y prueba dos protocolos. Una entrega que añada archivos no puede usar esa cifra como criterio de completitud: P18 debe derivar y ligar el inventario completo desde el proyecto, verificar también los codecs nuevos y compilar un retorno compatible que los lea. Crear paquete/ventana propios; las ventanas A previas quedan consumidas y no se «actualizan» para aceptar estos binarios.

## 9. Pruebas y aceptación de una sola entrega

| ID | Prueba obligatoria y resultado observable |
| --- | --- |
| A01 |Lote pausado/PENDIENTE_VERIFICACION, documento incierto con retorno íntegro y pendiente ajeno elegible: UI continúa el ajeno; conserva el incierto, su claim, sus IDs y marcadores. |
| A02 |Misma raíz99 con creación acreditada y control de archivo válido: pendiente10213 puede elegirse pese al aviso histórico. Sin esa prueba, ese ámbito permanece bloqueado; otra raíz acreditada puede avanzar. |
| A03 |RESERVADO/EN_CURSO, recepción incierta, gate sin retorno, evento duplicado/adulterado, creación sin acreditar o escritor/handle vivo: rechazo con causa concreta, cero pausa levantada/writer. |
| A04 |Doble clic/pestañas, revisión vieja, nueva pausa entre consulta y mutación, acuse perdido, recarga: un efecto de control; ningún reenvío automático de guardado. |
| A05 |Raya U+2014, guion U+002D, â, mojibake completo, acentos, espacios dobles, mayúsculas, NULL y nombre oculto: diferencias exactas y reparación sólo al esperado acreditado/representable. |
| A06 |Listado independiente y correcto mientras índice técnico difiere: cambiar únicamente el índice y gabinete si corresponde; conservar listado, IDs, clasificación, folios, hermanos y PDF. |
| A07 |PDF falta/cambia/hash distinto, identidad/propietario equivocados, varias filas o campo fuera de allowlist: diagnóstico específico y cero reparación/confirmación. |
| A08 |Integración MySQL real en laboratorio: fallos tras cada escritura física, antes de evento, antes de confirmación y antes de commit revierten todos los cambios; dos concurrentes producen un ganador. |
| A09 |Cierre PREPARADO genuino permite editor conjunto; cierre falsificado/diario incompleto o invocado no. Corregir sólo genera overlay; guardar posterior se cuenta aparte. |
| A10 |Consulta de diagnóstico sin mutación, permiso/CSRF/contexto revocados, texto HTML malicioso y límites: resultado seguro, sin SQL/rutas/tokens y sin falso PASS. |
| A11 |E2E IIS de laboratorio de tres archivos: confirmado intacto, incierto reparado sin writer, pendiente guardado una vez; fallo/cancelación conserva pausa y datos. Reabrir conserva resultado. |
| A12 |Persistencia D-06: reparar/continuar no convierte123447 en causa conocida ni marca lote completo. Lectores viejos fallan cerrados ante protocolos nuevos; retorno certificado lee todos los eventos nuevos. |
| A13 |Caracterización de capacidad real equivalente: mismos motores/charsets/origen/almacenamiento que destino; documentar diferencias antes de activar. |

Reutilizar harness .NET DOC110 y sus suites ReanudacionLote/Independiente/RecuperacionPreparado/Reconciliacion, pruebas de interfaz DOC120/131/132 y el driver/SQL/reporteros de tools/e2e. SQL de control sólo SELECT. Las pruebas con dobles no sustituyen A08/A11; no escribirlas como aprobadas por terminar este documento.

## 10. Plan atómico de implementación propuesto

No son nuevas casillas completas de DOC133. Complejidad S/M/L relativa; L señala una integración que necesita revisión temprana, no una promesa de duración.

| Tarea | Área / dependencias | Verificación |
| --- | --- | --- |
| P01 M |Caracterizar capacidad de tablas, charsets, orígenes y lector físico; primero |A13; conclusión explícita sobre transacción/retención antes de programar mutaciones |
| P02 M |Extraer comparador puro de producto con diferencias tipadas; P01 |A05/A06; mismo resultado que verificador actual, sin criterios paralelos |
| P03 M |Proyección nativa de esperados y clasificación compartida de cierres; P02 |A09; overlays/objetivos/cierres íntegros, originales intocables |
| P04 M |DTO/observación protegida y consulta documental sólo lectura; P02–03 |A07/A10; sin CompletarNombreListado ni escrituras |
| P05 M |Clasificador de continuidad por recurso/ámbito con diario/exclusión; P01/P03 |A01–03; no basta conteo de eventos o ID no nulo |
| P06 M |Contrato y lectura paginada de elegibles/apartados; P05 |Límites/cursores y capacidad revocable, sin listas efímeras como autoridad |
| P07 M |Persistencia CAS/idempotencia de pausa independiente; P05–06 |A03/A04; conserva estados/claims/documentos y guarda legacy |
| P08 M |UI Continuar pendientes y capacidad individual/recarga; P06–07 |A01/A02/A04;10213 no bloqueado sólo por indicador global |
| P09 M |Clasificador de cierres en editor DOC132; P03/P05 |A09; sólo corrección previa a guardado elegible |
| P10 L |Adaptador de lectura estable de documento original; P01 |A07/A13; no usar preview derivado ni path cliente |
| P11 M |Reparador textual parametrizado con allowlist/capacidad; P02–04/P10 |A05–07; fuente esperado fija y comparación ordinal |
| P12 L |Núcleo único transaccional reparación→verificación→reconciliación A; P11 |A08; sin otra conexión anidada y cero writer |
| P13 M |Codecs/auditoría/idempotencia/consulta de acuse; P07/P12 |A04/A12; lectores estrictos y replay íntegro |
| P14 M |Panel UI actual/esperado y Restaurar y verificar; P04/P12–13 |A06/A10; botones sólo con capacidad, cancelación sin efectos |
| P15 M |Prevención de charset/longitud y diagnóstico antes del claim; P01–03 |A05; sin tocar escritor o reescribir nombres/plan |
| P16 L |Integración MySQL, NTFS y carreras, recursos descartables propios |A03/A07/A08/A13 con evidencia real y presupuestos |
| P17 M |Navegador simulado y E2E IIS autorizada integral; P08–16 |A01/A04/A09–12; tres archivos y conteos reales de writer/documento |
| P18 M |Build, lectores de retorno, activación y acta operativa |A12/A13; paquetes compatibles y aceptación antes de efectos sobre76 |

Orden práctico: P01–09 entrega el recorrido de continuidad para revisión local; P10–15 completa reparación en la misma entrega; P16–18 acreditan ambos antes de la aceptación. No publicar una interfaz que anuncie reparación sin que el servidor la implemente o que ofrezca seguir con un archivo no elegible.

## 11. Aplicación al caso y límites que permanecen

1. Leer de nuevo el estado actual autorizado una vez disponible el diagnóstico de producto: los cambios manuales reportados invalidan tratar las observaciones antiguas como estado presente.
2. Mostrar cuáles pendientes pueden continuar, y apartar9678/19093.10213 sólo será elegible si sus pruebas originales y cierre siguen íntegros y no existe un escritor vivo. Habilitar pausa no almacena automáticamente este archivo en una prueba operativa.
3. Para11455/32858, comprobar nombre técnico real, listado sellado y PDF. Si la diferencia está en los nombres permitidos, ofrecer restauración exacta y confirmación del mismo intento, sin otro documento. Si el texto sólo se ve mal en el cliente, no modificarlo.
4. Conservar origen_doc/plan134/objetivos/huellas e historia20163. Una edición manual que haya roto esas pruebas se diagnostica; no «repararla» recalculando firmas sobre el dato cambiado.
5. Mantener aviso causal de123447. La continuidad independiente no necesita inventar su origen; el lote no se declarará COMPLETADO por esa vía. Si se exige levantar ese marcador histórico sin prueba causal, se requiere una decisión normativa distinta sobre una revisión actual de integridad; **esta propuesta no la acepta** y no modifica D-06 elegido por el usuario.

La instalación actual no ofrece estas capacidades nuevas. Las pruebas previas y el despliegue A siguen siendo antecedentes, no aceptación de esta propuesta. La autorización solicitada ahora por el usuario cubre análisis/propuesta; despliegue, integración/E2E y operaciones reales conservarán un alcance concreto y revisable. El usuario final debe operar desde el panel, sin recibir nuevas instrucciones para editar tablas.

## 12. Criterio de éxito

Se considera resuelta la necesidad operativa cuando una aceptación demuestra desde la interfaz: **otro pendiente se procesa sin tocar el incierto; el documento existente se repara/verifica sin segunda invocación; el archivo recuperado puede corregirse/guardarse una vez si corresponde; y cada incidencia restante conserva una explicación y un alcance claros**. No usar un porcentaje de tareas ni un número de pruebas como sustituto de ese recorrido.
