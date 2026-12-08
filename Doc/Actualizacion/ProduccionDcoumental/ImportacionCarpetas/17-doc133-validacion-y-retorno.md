# DOC-133: candidato local, validación y retorno

Resultado actual: **42/47; 7.7 completa por cadena de evidencias**. 20db autorizada almacenó sólo 10589, intento 20170/documento 19277/inventario 33394. Su comparación final confundía los contadores del expediente con el documento hermano; corregida sin cambiar producto. El control independiente 4eb sólo SELECT PASS confirma lote 77 COMPLETADO, ambos documentos físicos, hermano 19276/33393 y cierres durables 20168/20169. Retorno compatible, secretos liberados y sitio/pool detenido; 115 regresiones PASS. [Corte 14 y límites](../../../Tecnica/Opsxj/doc-133-correcion-rutas-temporales/14-E2EIntegradaYDocumento19277.md). No repetir efectos de 77/10589. Despliegue, 76/10213 y congelamiento preexistente siguen pendientes; lo siguiente conserva cortes históricos.

Último corte, 2026-12-08 UTC: **41/47**. d724 autorizada confirmó consulta/cancelación/cierre HTTP sin invocación de 20169; SELECT posterior conservó pausa y recursos protegidos. Reanudar respondió correctamente. El actor se detuvo antes de AvanzarLote al leer `estadoEfecto` en vez de `estado`; guardia corregido y 97 regresiones PASS. Retorno compatible 6/12 verificado, secretos liberados y sitio/pool propio detenido. Se preparó 20db3e5b002db27ed99a25a936978c26 sin autorización para verificar estado durable y guardar sólo 10589, sin repetir cierre, reanudación ni preparación nativa de prueba. [Corte 13 y límites](../../../Tecnica/Opsxj/doc-133-correcion-rutas-temporales/13-Cierre20169YGuardadoPendiente.md). Los apartados siguientes conservan los cortes históricos; no actuar 76/10213 ni declarar 7.7 completa.

Fecha: 2026-12-07. Estado: implementación parcial, no habilitada para aceptación operativa. Fuente: openspec/changes/doc-133-correcion-rutas-temporales. La continuación del usuario habilitó código y pruebas locales; no hubo SQL operativo, login, despliegue de DLL ni reinicio IIS en esta etapa.

Actualización posterior autorizada: se instaló el retorno compatible en un sitio/pool LOCAL nuevo. La ejecución se detuvo en LOGIN por bindingIPv4 frente a resoluciónIPv6 de localhost:1HTTP/2SELECT/1contexto, cero autenticación exitosa o recursos nuevos. Paquete compatible restaurado, secretos liberados. Se corrigió el binding y verificaron las tres rutas públicas antes de preparar otra ventana offline; todavía sin ejecución autorizada propia. Ver [evidencia09](../../../Tecnica/Opsxj/doc-133-correcion-rutas-temporales/09-LaboratorioAutorizado.md). No reutilizar la ventana consumida ni actuar sobre76/10213.

Siguiente corte autorizado: e991 autenticó y creó77/718/10589–10590;10590 quedó almacenado y verificado. Detención en el puente de PREPARE antes de entrar al método nativo por PSObject en argumento string. Corregido y probado offline; retorno compatible confirmado, originales/negocio conservados. Continuación42bcd03e3e25768e86383d93741ec42b preparada sin ejecutar: reutilizar77, cero productores/recepción/almacenamiento10590 y máximo un documento10589. Ver [corte10](../../../Tecnica/Opsxj/doc-133-correcion-rutas-temporales/10-Laboratorio77YContinuacion.md); exige su aprobación propia y lectura actual antes de efectos.

Actualización corte11:42 fue autorizada y acreditó7.5 MySQL real PASS, cinco rollbacks/un ganador/cierre20168 durable sin writer, con pausa/hermano/original preservados. Se detuvo después al reanudar por CSRF no inicializado; factoría corregida y82 regresiones PASS.41/47;7.7 abierta. Ventana948977790370559cf9254cecfa659fd1 preparada sólo E2E, sin repetir integración: máximo un PREPARADO y documento10589, cero productores/recepción/guardado10590; aprobación propia pendiente. Ver [corte11](../../../Tecnica/Opsxj/doc-133-correcion-rutas-temporales/11-IntegracionMySqlYE2EPendiente.md). No reusar42 ni actuar76/10213.

Actualización corte12:948 autorizada acreditó consulta/reanudaciónCSRF, PREPARADO20169, reinicio de pool propio y segunda sesión. UI no envió consulta porque el actor eligió un botón oculto del diagnóstico; selector corregido con92 regresiones PASS. Se conserva20169 pausado, sin documento10589; retorno6/12 compatible y sitio/pool detenido. d724b13b522a43f4cbf4032966644d92 está preparada sin ejecutar para20169 existente: cero preparación/integración/productores nuevos, una sesión y máximo un documento10589. Ver [corte12](../../../Tecnica/Opsxj/doc-133-correcion-rutas-temporales/12-Reinicio20169YActorVisible.md); requiere aprobación propia. No repetir948 ni actuar76/10213.

## Comportamiento implementado

Las copias V2 usan App_Data/ICWork/GUID32/nombre-efectivo. El GUID ocupa 32 caracteres; no crece con el nombre. Los nombres no se recortan, el original .bin permanece retenido y los límites completos son archivo menor de 260 y directorio menor de 248 caracteres. El rechazo RUTA_TRABAJO_NO_ADMITIDA ocurre antes de reservar. Cada lease conserva exclusión y sólo retira sus archivos propios; los huérfanos requieren GUID explícito, antigüedad, identidad y hash concordantes. No hay limpieza recursiva ni programada.

PREPARADO sólo puede cerrarse cuando diario, creación, recepción, permisos, revisiones, checkpoint y original NTFS concuerdan, sin autorización de invocación. El cierre mantiene la pausa, no escribe documentos y produce RECUPERAR_PREPARADO_V1. El mismo original puede acreditarse tras reinicio comparando la época histórica con su raíz física; cambiar los bytes, objeto, volumen o raíz no califica. AUTORIZADO sin retorno conserva bloqueo.

La interfaz consulta elegibilidad y pide confirmación para cerrar. Reanudar y guardar son otras dos decisiones. Reanudar desde este recorrido no inicia coordinación masiva. Guardar requiere raíz cargada y revisiones vigentes; despacha sólo el archivo seleccionado. Una respuesta ambigua detiene y exige consultar.

## Límites abiertos antes de operación

D-06 está implementada en tareas 3.1/3.2. CONSOLIDAR_ESTADO puede registrar una raíz INCIERTO sin identificar íntegramente el intento que lo causó; ese antecedente permanece bloqueado. CONSOLIDAR_CAUSAS_V1 sólo acredita una propagación nueva con causas completas, creación concordante y sin contradicciones. La ausencia actual de intentos no convierte un antecedente desconocido en saludable. El evaluador común conserva incertidumbre de otras raíces, actividad pertinente y marcas huérfanas. Con causas acreditadas resueltas y pausa, obtiene DETENIDO sin procesar otro archivo.

El lector causal admite 128 causas y 256 eventos posteriores con fila testigo. Conserva el marcador ante versión/evento/actor desconocido o presupuesto excedido. La proyección focal sin antecedente conserva el bloqueo sin leer todos los documentos; una nueva propagación o un antecedente v1 potencial se verifica en la vía integral. Las dos rutas usan el mismo evaluador, sin inferir creación por ID no nulo para levantar incertidumbre.

No se revalidaron 76/99/10213/20163. El evento de raíz 99 anterior a 20163 impide prometer que el cierre de 10213 libere el lote. Una nueva lectura autorizada debe identificar todas las causas, sin fabricar relaciones por hora, nombre o mera presencia de expedienteId.

La integración MySQL real y E2E IIS están sin ejecutar. El ensayo local de transacciones usa dobles; no acredita bloqueo, aislamiento o rollback reales de MySQL. La entrada nativa RunDoc133PreparedRepositoryIntegration está compilada: exige ventana propia, cuenta 141/empresa 2/nivel 7, hash del servidor/puerto/base, IDs/revisiones y fixture nueva del provisionador DOC120 (perfil 24/publicación 38), dos PDF de 677 bytes y un expediente ya poblado. La fixture debe tener un PREPARADO pausado. La entrada no prepara datos ni invoca escritor; prueba cinco puntos de rollback, dos competidores, preservación y lectura durable. Sólo se probaron sus guardas sin conexión. Su conductor debe consumir la ventana con los leases existentes antes de invocarla y detenerse sin retry tras fallo. La CLI actual cubre lectura/cierre del recurso existente; no habilita continuación ni almacenamiento real mediante este manifiesto.

El verificador D-RI-07 falla por una diferencia previa DOC132 del escritor contra su baseline. El hash del escritor antes/después es 54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb. No modificar baseline ni escritor para ocultar ese fallo; resolver su procedencia y aceptación por el flujo correspondiente antes de certificar 9.2.

## Ventana EXISTING_PREPARED

Se usa tools/e2e/scripts/run-doc111-importacion-carpetas.cjs, la spec DOC111, openSession, transporte/CSRF, controles SELECT y leases existentes. No hay login ni plataforma nuevos. Leer AGENTS.md y tools/e2e/AGENT-RUNBOOK.md antes de cualquier sesión real. Su instrucción es: «No ejecutar E2E real ni carga sin autorización explícita para el ambiente y las cuentas de prueba».

El manifiesto cerrado tiene: version=1, issueKey=DOC-133, kind=EXISTING_PREPARED, windowId hexadecimal nuevo de 32 caracteres, action INSPECT o CLOSE, actorRef, ambitoRef, nivelRef, loteId, raizId, archivoId, intentoId, revisionLoteEsperada, revisionArchivoEsperada, dllSha256 activo y maximumPages entre 1 y 50. IDs son strings positivos; revisiones son enteros positivos. La concesión exige environment/account/select, existingPrepared igual al windowId y discardable=false. effects sólo es true para CLOSE.

Comprobación sin credenciales ni red:

```powershell
node tools/e2e/scripts/run-doc111-importacion-carpetas.cjs --profile <perfil-local.json> --scenario EXPEDIENTE --prepared-recovery-window <ventana-local.json> --check
```

Los archivos de ejecución se conservan en .tmp excluido de Git. No añadir conexiones, cookies, contraseñas o tokens al manifiesto. La ejecución real omite --check únicamente después de contar con autorización propia y runtime compatible. Consume la ventana antes del primer SELECT incluso si éste falla. Una ventana consumida no se repite; una respuesta perdida requiere otra INSPECT. CLOSE admite un envío como máximo y cero creación de plan/lote/expediente, recepción, reanudación o almacenamiento. Los efectos adicionales requieren otra ventana y su implementación correspondiente.

El presupuesto exterior es 180 SELECT, 600 HTTP, una sesión y 15 minutos. El lector usa páginas de 100 filas con testigo y cursores por PK; maximumPages es compartido por tablas protegidas, por cada snapshot. Más filas que el presupuesto provocan fallo, sin ampliar consultas ni conservar dumps. El control conocido por ID admite varios documentos en el expediente y verifica índices; compara huellas de hermanos y no deduce ausencia por nombre.

## Paquete y retorno

El paquete coherente incluye bin/GestionDocumental-Docuarchi.net.dll, su PDB, los tres scripts ImportacionCarpetas.js/Api.js/Vista.js y Gestion/WebFormProducionDocumental.aspx con su versión de caché. Antes de activar: completar requisitos abiertos, comprobar hashes de fuente/candidato, mapear sitio y pool reales, acreditar exclusión de actividad/mantenimiento y respaldar bytes/ACL de todos los archivos. Un contador desconocido no demuestra cero solicitudes. No activar una publicación parcial de cliente/backend.

El ensayo tests/doc133-runtime-rehearsal.test.cjs copió esos seis archivos a un sitio .tmp, tomó dos respaldos por archivo, activó candidatos allí y terminó el propietario sin finally. Un guardián independiente restauró los seis archivos y verificó sus bytes/respaldos; los archivos activos conservaron sus hashes. Las regresiones DOC117 acreditaron rechazo de cambios externos, respaldos dañados y plazo agotado. Esto no carga DLL ni inicia IIS y no prueba recuperación de datos.

Antes del primer evento nuevo puede restaurarse el paquete completo validado contra su respaldo, sin modificar originales ni negocio. Después de RECUPERAR_PREPARADO_V1 o CONSOLIDAR_CAUSAS_V1 sólo puede restaurarse un paquete que interprete ambos. La prueba de DLL completas confirmó que el binario previo es incompatible; candidato y variante de retorno leen los eventos. No armar un guardián que restaure el binario previo durante una ventana con efectos posibles.

build-doc133-compatible-return.cjs genera en .tmp una variante mediante overlay MSBuild: conserva lectores y omite únicamente la composición del cierre especializado. No cambia el fuente ni instala archivos. El build sólo produce COMPILED_COMPATIBLE_RETURN_NOT_CERTIFIED; tests/doc133-return-readers.test.cjs acredita los lectores de las DLL y genera reader-proof.json ligado a hashes exactos. No usar el resultado de compilación como prueba de lectura.

La política doc133-retorno.cjs se aplica al lease compartido mediante withCompatibleReturn. Verifica los respaldos reales y el hash original del lease, no un archivo compatible ajeno. El guardián debe usar ese wrapper y una lectura durable de protocolos observados o posibles, marcada antes de enviar el efecto; una respuesta perdida no equivale a cero eventos. Un estado desconocido bloquea el retorno. Los ensayos acreditaron rechazo del lector anterior ante ambos eventos, retorno del paquete compatible y conservación de historia sintética al aplicar corrección hacia adelante. No prueban restauración SQL real ni habilitan IIS.

Primero preparar, acreditar e instalar un retorno compatible en la ventana autorizada; después autorizar efectos. Si el retorno disponible es incompatible, conservar datos/eventos y aplicar corrección hacia adelante. No borrar auditoría, deshacer el intento por SQL ni recrear documentos.

## Evidencia y siguiente corte

Consultar Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales/05-PruebasEvidencia.md y los cortes 07/08 de evidencia. Los logs, binarios, copias y datos de ejecución permanecen locales excluidos de Git. El manifiesto histórico 06 conserva su corte de refinamiento y 07 el commit e2759d8b; no se reescriben retrospectivamente.

El cambio continúa abierto, con 40/47 tareas. No archivar DOC133, cerrar Jira, mergear a main ni certificar aceptación integral mientras falten integración/E2E reales, despliegue y controles operativos o siga pendiente el congelamiento. Conservar 76/10213 hasta su lectura y decisiones explícitas posteriores.
