<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14,D-15,D-16,D-17,D-18 -->
## Purpose

Garantizar copias temporales documentales compatibles e íntegras y recuperar importaciones interrumpidas mediante decisiones explícitas, verificables y auditadas, conservando documentos, originales, identidades e historia confirmados.

## ADDED Requirements

### Requirement: RQ-01 Copia de trabajo V2 privada e íntegra

El sistema SHALL satisfacer D-01 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-01 Nombre y contenido conservados

- **WHEN** se prepara una copia V2 de un archivo recibido con nombre efectivo autorizado
- **THEN** la copia SHALL residir en App_Data/ICWork/<GUID32>/<nombre efectivo>, conservar bytes y SHA256 y dejar intacto el original y su referencia

#### Scenario: RQ-01 Escritor consume la copia

- **WHEN** el escritor elimina su copia privada antes de completar la invocación
- **THEN** el lease SHALL terminar sin recrearla y sin cambiar el resultado documental confirmado

#### Scenario: RQ-01 Limpieza ajena o activa

- **WHEN** un retiro de huérfanos encuentra un lease ocupado, una ruta ajena, un enlace o identidad no acreditada
- **THEN** el retiro SHALL denegar esa eliminación y conservar originales y evidencia

#### Scenario: RQ-01 Huérfano propio acreditado

- **WHEN** una copia propia tiene más de 24 horas, su lease puede adquirirse en exclusiva y sus identidades coinciden
- **THEN** el mantenimiento acotado SHALL retirar sólo su copia, marcador y directorio exactos sin borrar recursivamente otros recursos

### Requirement: RQ-02 Rechazo de ruta antes de reservar

El sistema SHALL satisfacer D-02 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-02 Límite legacy

- **WHEN** la ruta calculada alcanza 260 caracteres o su directorio alcanza 248 bajo el runtime objetivo
- **THEN** el coordinador SHALL devolver RUTA_TRABAJO_NO_ADMITIDA sin reservar, iniciar intento ni invocar escritor y sin exponer la ruta interna

#### Scenario: RQ-02 Ruta compatible

- **WHEN** la ruta cumple los límites efectivos y todas las condiciones de nombre/contención
- **THEN** el preflight SHALL permitir continuar y la materialización SHALL revalidar ruta, handles, espacio y contenido antes del escritor

#### Scenario: RQ-02 Repetición histórica

- **WHEN** existe un resultado histórico autorizado para la misma operación antes del preflight
- **THEN** el coordinador SHALL devolverlo sin crear copia ni rechazarlo por una ruta nueva incompatible

#### Scenario: RQ-02 Cambio posterior al preflight

- **WHEN** la materialización falla por ruta o directorio cambiado después de persistir PREPARADO
- **THEN** el sistema SHALL mantener evidencia de etapa, diagnóstico cerrado y cero invocaciones sin cerrar automáticamente el intento

#### Scenario: RQ-02 Revisión inicial del nombre completo

- **WHEN** Preparar revisión clásica o segmentada recibe nombres de 160/161 caracteres incluida `.pdf`, aunque las reglas descarten prefijos
- **THEN** el sistema SHALL validar el nombre completo y registrar una incidencia bloqueante por archivo cuando supere 160, conservando inventario y valores sin truncarlos

#### Scenario: RQ-02 Capacidad inicial de instalación y destinos

- **WHEN** la revisión calcula rutas de 259/260 caracteres, directorios de 247/248 o nombres que exceden la capacidad física del índice, listado o gabinete autorizado
- **THEN** SHALL comprobar la raíz real con GUID32 y los destinos mediante SELECT acotados, devolver identidad/campo y longitud actual/máximo admitido cuando aplique, y omitir únicamente columnas opcionales acreditadas como ausentes

#### Scenario: RQ-02 Incidencia inicial sin importación

- **WHEN** un archivo tiene una incompatibilidad de nombre/ruta/capacidad, o falta la composición del validador inicial
- **THEN** SHALL excluirlo según la integridad parcial/expediente/lote, sin enviar PDF, crear expedientes ni reservar intentos; SHALL preservar las revalidaciones posteriores y mostrar la incidencia sin exponer rutas privadas o mensajes técnicos arbitrarios

#### Scenario: RQ-02 Caracteres incompatibles antes de importar

- **WHEN** una revisión clásica o segmentada recibe un PDF con apóstrofo o caracteres de archivo incompatibles, o resuelve textos con apóstrofos, barras inversas, controles o sustitutos Unicode que TextoLegacy rechaza
- **THEN** SHALL publicar incidencias por raíz/archivo/campo antes de confirmar, conservando valores e inventario y sin enviar PDF, crear expedientes ni reservar intentos

#### Scenario: RQ-02 Texto consumido y caracteres admisibles

- **WHEN** una regla descarta un segmento incompatible de una carpeta o un texto contiene acentos, ampersand, comillas curvas o comillas dobles admitidas por el recorrido y destino
- **THEN** SHALL evaluar el resultado consumido y su capacidad/codificación sin una prohibición global ni sustitución automática, pero SHALL comprobar el nombre completo del PDF aunque sus reglas descarten el segmento incompatible

#### Scenario: RQ-02 Catálogos y valores pendientes

- **WHEN** la preparación utiliza nombres de catálogos de creación, responsable/identificación o descripción de tipología, o contiene valores diferidos y omisiones opcionales
- **THEN** SHALL comprobar sólo los textos realmente consumidos mediante consultas autorizadas parametrizadas y acotadas, conservar los valores diferidos/omisiones y revalidaciones posteriores, y bloquear cuando falte la capacidad de comprobación sin fabricar IDs o mutaciones

### Requirement: RQ-03 Prueba completa de no invocación

El sistema SHALL satisfacer D-03 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-03 Expediente poblado y pausa

- **WHEN** un intento PREPARADO del lote EN_CURSO satisface contexto, recepción, creación, claim y diario completo sin autorización/retorno/resultado, y puede adquirir sus guardas
- **THEN** la rama especializada SHALL permitir el cierre aunque el expediente tenga documentos previos y la detención esté solicitada

#### Scenario: RQ-03 Gate autorizado sin retorno

- **WHEN** el diario acredita AUTORIZADO pero no retorno durable
- **THEN** la rama especializada SHALL rechazar el cierre sin invocación aun si una consulta documental devuelve cero filas

#### Scenario: RQ-03 Diario insuficiente

- **WHEN** faltan eventos, hay mezcla de protocolo, evidencia no canónica o acción documental desconocida
- **THEN** el sistema SHALL conservar el intento y denegar sin escritor ni nuevas escrituras de negocio

#### Scenario: RQ-03 Vías existentes

- **WHEN** se recupera un retorno observado por la vía V2 positiva o una reserva sin inicio por su operación vigente
- **THEN** la especialización SHALL conservar sus contratos, garantías y pruebas sin redirigirlas al cierre PREPARADO

### Requirement: RQ-04 Revalidación histórica y exclusión nativa

El sistema SHALL satisfacer D-04 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-04 Otra época acreditada

- **WHEN** la prueba durable NTFS_LOCAL_V2 vincula el mismo volumen, objeto y raíz física, y el proceso nuevo fija ancestros y adquiere el original en exclusiva
- **THEN** la rama especializada SHALL admitir la prueba histórica sin alterar NodoRef, ProveedorRef ni el checkpoint y SHALL registrar la observación nueva por separado

#### Scenario: RQ-04 Mismos bytes distinto objeto

- **WHEN** el .bin o su raíz fueron sustituidos conservando contenido
- **THEN** la revalidación SHALL rechazar por identidad física/proveedor sin escrituras de recuperación

#### Scenario: RQ-04 Ejecutor vivo

- **WHEN** otro proceso mantiene la retención del original
- **THEN** la guardia SHALL impedir el cierre hasta su liberación, sin usar timeout o declaración del operador como prueba de ausencia

#### Scenario: RQ-04 Ejecutor rezagado

- **WHEN** un ejecutor perdió su retención antes de autorizar y otro proceso cerró el intento con CAS
- **THEN** su autorización durable posterior SHALL fallar por estado/reclamación y el escritor SHALL no ejecutarse

#### Scenario: RQ-04 Proveedor no acreditable

- **WHEN** el original está en UNC, volumen incompatible, enlace o evidencia histórica insuficiente
- **THEN** la recuperación especializada SHALL denegar y el puerto V2 general SHALL seguir exigiendo su misma época

### Requirement: RQ-05 Cierre transaccional e historial idempotente

El sistema SHALL satisfacer D-05 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-05 Commit sin documento

- **WHEN** el cierre satisface revisiones vigentes, permiso revalidado y guarda mantenida hasta commit
- **THEN** la transacción SHALL cerrar el intento RECHAZADO con EJECUCION_CERRADA_SIN_INVOCACION, liberar la marca del archivo, dejar efecto NO_INICIADO sin IDs documentales y preservar detención y documentos previos

#### Scenario: RQ-05 Fallo intermedio

- **WHEN** falla cualquier escritura, auditoría, consolidación o validación final de guarda
- **THEN** la transacción SHALL revertir íntegramente intento, archivo, lote, evento y estados agregados

#### Scenario: RQ-05 Replay tras respuesta perdida

- **WHEN** un cierre ya confirmado se consulta con su solicitud original autorizada, incluso después de una reclamación posterior
- **THEN** el lector SHALL devolver el mismo resultado con repeticion=true sin tomar guardas, cambiar revisiones ni tocar la reclamación posterior

#### Scenario: RQ-05 Carrera o revisión antigua

- **WHEN** dos solicitudes compiten o una primera ejecución aporta revisiones antiguas
- **THEN** sólo una transacción SHALL confirmar el cierre y la otra SHALL observar historia coherente o conflicto sin duplicar evento ni invocar escritor

#### Scenario: RQ-05 Auditoría versionada

- **WHEN** se persiste el nuevo cierre
- **THEN** el evento RECUPERAR_PREPARADO_V1 SHALL tener esquema cerrado v1, vínculo a inicio/resultado/actor/revisiones y hashes históricos/actuales, sin reescribir el inicio ni requerir DDL

### Requirement: RQ-06 Consolidación por causas verificadas

El sistema SHALL satisfacer D-06 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-06 Única causa resuelta

- **WHEN** la creación está confirmada y concordante y todas las causas identificadas de incertidumbre quedaron resueltas
- **THEN** las evaluaciones focal e integral SHALL coincidir y SHALL dejar de mantener INCIERTO sólo por su estado anterior

#### Scenario: RQ-06 Causa ajena o no atribuible

- **WHEN** existen originales, archivos, intentos o marcadores huérfanos inciertos, o un antecedente no puede explicarse
- **THEN** la consolidación SHALL conservar el bloqueo pertinente y SHALL no atribuir salud al lote por cerrar un archivo

#### Scenario: RQ-06 Pausa conservada

- **WHEN** no quedan causas inciertas ni activas y el lote mantiene detención solicitada
- **THEN** el lote SHALL quedar DETENIDO y SHALL no reanudarse por consolidar

#### Scenario: RQ-06 Identidad sin prueba

- **WHEN** la raíz tiene expedienteId pero no creación confirmada concordante
- **THEN** la consolidación SHALL no considerar demostrada la creación ni liberar su incertidumbre

#### Scenario: RQ-06 Reconciliación documental y antecedente desconocido

- **WHEN** la reconciliación acredita un resultado documental y la raíz o el lote tienen marcadores de incertidumbre sin antecedente atribuible
- **THEN** la persistencia SHALL confirmar sólo el recurso documental y conservar los marcadores para que el evaluador común decida dentro de la misma transacción, sin desmarcarlos antes de consolidar, sin reanudar ni ejecutar otro escritor

#### Scenario: RQ-06 Reconciliación documental con causa acreditada

- **WHEN** la reconciliación confirma la causa documental y los antecedentes versionados de los agregados son concordantes y quedan resueltos
- **THEN** la consolidación común SHALL poder liberar únicamente esos agregados, manteniendo causas ajenas, pausa, CAS y replay sin escrituras adicionales

### Requirement: RQ-18 Verificar y cerrar lote explícitamente

El sistema SHALL permitir resolver marcadores históricos mediante la operación D-18 autorizada, conservando la consolidación automática D06 estricta.

#### Scenario: RQ-18 Prueba integral positiva

- **WHEN** el propietario autorizado confirma el cierre y la transacción verifica creación, documentos, inventarios, metadatos y PDF de todo el lote sin actividad, incertidumbre vigente o duplicados
- **THEN** SHALL cerrar raíz/lote con CAS y auditoría nueva vinculada al marcador histórico, manteniendo guardas hasta commit y sin invocar almacenamiento.

#### Scenario: RQ-18 Inconsistencia o presupuesto

- **WHEN** falta una prueba, hay concurrencia, origen/motor incompatible, PDF divergente o se agota el presupuesto
- **THEN** SHALL conservar estados/auditoría y devolver diagnóstico con referencia de recurso, sin aprobar fragmentos ni declarar cierre por contador.

#### Scenario: RQ-18 Idempotencia y rollback

- **WHEN** se repite una clave, se pierde el acuse o falla una escritura intermedia
- **THEN** SHALL devolver el cierre anterior sólo para la misma solicitud, permitir consultar resultado sin ejecutar y revertir estados/evento juntos ante fallo; SHALL conservar los marcadores en las rutas automáticas.

### Requirement: RQ-07 Consulta focal de elegibilidad

El sistema SHALL satisfacer D-07 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-07 Consulta de candidato

- **WHEN** el usuario autorizado solicita ConsultarRecuperacionDocumentoV2 con IDs y revisiones actuales
- **THEN** el ASMX existente SHALL devolver exclusivamente la forma cerrada definida en design.md, con fase, creación, elegibilidad indicativa y motivo, sin tomar claim ni ejecutar writer

#### Scenario: RQ-07 Consulta ajena

- **WHEN** la identidad no pertenece al propietario/contexto o carece de permiso o CSRF válido
- **THEN** la consulta SHALL rechazar sin revelar datos ni alterar estado de negocio

#### Scenario: RQ-07 Estado cambia

- **WHEN** una consulta favorable es seguida por autorización de invocación, revocación o cambio de revisión
- **THEN** la mutación SHALL releer y denegar según la evidencia vigente sin confiar en la respuesta previa

#### Scenario: RQ-07 Compatibilidad de lectura

- **WHEN** un cliente previo usa respuestas y consulta focal v1/v2 existentes
- **THEN** el sistema SHALL conservar esas formas/serialización y SHALL no añadir evidencia interna a HTTP

### Requirement: RQ-08 Interfaz por archivo y decisiones separadas

El sistema SHALL satisfacer D-08 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-08 Fase documental real

- **WHEN** la raíz INCIERTO tiene creación acreditada y un archivo con intento documental activo
- **THEN** la UI SHALL mostrar el bloqueo de guardado del archivo y no inferir un fallo de creación del expediente

#### Scenario: RQ-08 Cancelar o doble clic

- **WHEN** se cancela el diálogo de cierre o se repite clic mientras hay una respuesta pendiente
- **THEN** la UI SHALL despachar cero o una recuperación respectivamente y SHALL no almacenar ni reanudar

#### Scenario: RQ-08 Respuesta ambigua

- **WHEN** se pierde el acuse, llega un resultado ajeno o falla la consulta posterior
- **THEN** la UI SHALL detener mutaciones y exigir lectura sin retry automático ni almacenamiento

#### Scenario: RQ-08 Continuidad seleccionada

- **WHEN** el cierre fue confirmado y el usuario decide reanudar cuando procede y luego guardar un archivo
- **THEN** la UI SHALL ejecutar esas decisiones por separado, SHALL no iniciar coordinación masiva en esa reanudación y SHALL despachar ALMACENAR sólo para el archivo elegido si el servidor lo permite

### Requirement: RQ-09 Reutilización E2E con recurso conservado

El sistema SHALL satisfacer D-09 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-09 Ventana propia

- **WHEN** se habilita el modo EXISTING_PREPARED con identidad, recursos, operaciones, revisiones y presupuesto explícitamente autorizados
- **THEN** el selector/driver existente SHALL aceptar sólo ese alcance, sin declarar descartable el lote real ni crear productores nuevos

#### Scenario: RQ-09 Ventana incompatible

- **WHEN** se aporta una concesión consumida, otro ticket/recurso, una operación adicional o un presupuesto excedido
- **THEN** el ejecutor SHALL detener antes del envío y SHALL no ampliar ni reintentar la ventana

#### Scenario: RQ-09 Lector físico sobre expediente poblado

- **WHEN** se verifica un documento del archivo seleccionado entre documentos previos
- **THEN** el control SHALL correlacionar los IDs exactos y conservar hermanos/índices sin exigir cero o un documento en todo el expediente ni inferir identidad por nombre

#### Scenario: RQ-09 Consulta focal o paginada

- **WHEN** el historial de un lote excede los supuestos del fixture de 1000 filas
- **THEN** la suite SHALL usar consultas con alcance/paginación y límite explícitos, sin volcar filas privadas ni ampliar límites silenciosamente

### Requirement: RQ-10 Validación por niveles y regresión

El sistema SHALL satisfacer D-10 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-10 Pruebas locales aprobadas

- **WHEN** pasan arneses .NET o navegador con transporte/SQL simulados
- **THEN** la evidencia SHALL clasificarlas como locales y SHALL no presentarlas como integración MySQL o E2E IIS

#### Scenario: RQ-10 Integración y E2E requeridas

- **WHEN** se ejecuta una ventana real autorizada de laboratorio
- **THEN** las pruebas SHALL comprobar exclusión interproceso, CAS/rollback real, originales e índices preservados, UI y ausencia de doble escritor con evidencia saneada

#### Scenario: RQ-10 Sin autorización real

- **WHEN** faltan ambiente, cuentas, datos o permiso de efectos para integración/E2E
- **THEN** la entrega SHALL registrar NO_EJECUTADO con motivo y SHALL no declarar aceptación integral ni sustituirla por mocks

#### Scenario: RQ-10 Regresión V2 y nombres

- **WHEN** se ejecuta la matriz posterior a la implementación
- **THEN** Q2 SHALL continuar bloqueado y Q3, V1, snapshots, corrección de nombres DOC132 y documentos confirmados SHALL conservar su semántica

### Requirement: RQ-11 Despliegue y retorno compatibles

El sistema SHALL satisfacer D-11 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-11 Retorno antes del primer evento nuevo

- **WHEN** falla una activación autorizada antes de consumir la nueva auditoría
- **THEN** el ensayo SHALL restaurar exactamente el conjunto respaldado y verificar hashes, configuración y lectura esperada

#### Scenario: RQ-11 Retorno después del cierre

- **WHEN** existe RECUPERAR_PREPARADO_V1 y el binario anterior no entiende su contrato
- **THEN** el plan SHALL impedir downgrade incompatible, conservar un lector compatible o forward fix y SHALL no borrar el evento ni reabrir el intento

#### Scenario: RQ-11 Caída y restauración

- **WHEN** muere el propietario o vence el lease del ensayo de activación
- **THEN** el guardián SHALL restaurar con respaldo íntegro sin sobrescribir un cambio externo no reconocido

#### Scenario: RQ-11 Intervención del caso histórico

- **WHEN** se propone actuar sobre 76/10213
- **THEN** el operador SHALL revalidar el intento y otras causas, obtener ventana propia y separar cierre de reanudación/guardado; el plan SHALL no prometer liberar todo el lote

### Requirement: RQ-12 Compatibilidad, compilación y documentación

El sistema SHALL satisfacer D-12 del diseño y los siguientes escenarios verificables.

#### Scenario: RQ-12 Congelamiento del escritor

- **WHEN** se implementa la corrección en las capas de importación
- **THEN** workflow/ClassAlmacenamiento.vb y su baseline SHALL permanecer idénticos y las interfaces históricas SHALL conservar compatibilidad

#### Scenario: RQ-12 Excepción histórica explícita de DOC-132

- **WHEN** se evalúa la diferencia previa de las siete líneas de diagnóstico del commit DOC-132 d6fe8b464b581f35a0d9df44d34b4408df53d99a, aceptada por el usuario el 2026-12-08 como D-12-EXC-DOC132-01
- **THEN** la disposición de 9.2 SHALL admitir sólo esa excepción exacta con el escritor conservado, baseline original intacta por commit y huella y demás fuentes congeladas sin cambios; SHALL mantener visible el FAIL original antes/después y SHALL rechazar diferencias adicionales, ampliaciones de la aceptación o permisos de despliegue/efectos inferidos de esta decisión

#### Scenario: RQ-12 Archivos y build

- **WHEN** se agregan o cambian archivos VB/ASMX/JS
- **THEN** la implementación SHALL registrarlos en el vbproj conforme al patrón, compilar la aplicación con MSBuild en salida aislada y ejecutar node --check y pruebas pertinentes

#### Scenario: RQ-12 Documentación trazable

- **WHEN** se cierra el refinamiento o una etapa de implementación
- **THEN** los documentos SHALL identificar D/RQ, funciones/rutas/firmas, tareas y evidencia por SHA, separando diseño, código y despliegue reales

#### Scenario: RQ-12 Límite actual

- **WHEN** el usuario solicita sólo refinamiento
- **THEN** la ejecución SHALL modificar únicamente artefactos/documentación y SHALL no implementar, desplegar ni modificar el lote

### Requirement: RQ-13 Diagnóstico documental completo y capacidad comprobada

El sistema SHALL satisfacer D-13 sin modificar datos mediante la consulta.

#### Scenario: RQ-13 Diferencias completas

- **WHEN** una lectura autorizada encuentra más de una diferencia de nombre, listado, formato o índices
- **THEN** el mismo comparador de producto SHALL devolver todas las diferencias tipadas y conservar la decisión Boolean histórica, distinguiendo NULL, espacios, Unicode y equivalencia decimal

#### Scenario: RQ-13 Capacidad insuficiente

- **WHEN** falta una relación única, evidencia de esperados, permisos, origen/esquema compatible o motor transaccional
- **THEN** la revisión SHALL devolver capacidad denegada con causa concreta, sin asignar listado, modificar control, emitir un certificado favorable o ejecutar DDL

#### Scenario: RQ-13 Protección de valores

- **WHEN** la UI presenta actual/esperado
- **THEN** SHALL comprobar propietario/contexto/permiso, renderizar texto seguro y no exponer SQL, rutas, tokens o conexiones; logs y evidencias públicas SHALL conservar sólo códigos/huellas

#### Scenario: RQ-13 Resultado visible con listas largas

- **WHEN** finaliza la revisión documental desde una fila de una lista larga
- **THEN** SHALL mostrar su panel antes de las listas y enfocar su título una sola vez, dejando accesible la comprobación de reparación sin buscar el resultado al final de la página

#### Scenario: RQ-13 Codificación nativa del texto documental

- **WHEN** una columna latin1 contiene caracteres cp1252 cuya lectura por el controlador histórico difiere de la interpretación del servidor
- **THEN** la comparación documental SHALL proyectar Unicode explícito en el SELECT, conservar NULL, espacios y diferencias verdaderas y SHALL no modificar datos para corregir una diferencia aparente de decodificación

#### Scenario: RQ-13 Verificación visible de metadatos coincidentes

- **WHEN** la revisión completa coincide y el estado actual permite reconciliar el mismo archivo e intento con las mismas revisiones
- **THEN** SHALL ofrecer Verificar intento junto al resultado, sin navegar a otra vista, y SHALL usar la operación existente con IDs/revisión del servidor; consultar la revisión SHALL no ejecutar esa operación automáticamente ni habilitarla sin permiso

### Requirement: RQ-14 Continuidad de pendientes independientes

El sistema SHALL satisfacer D-14 conservando D-06 y la reanudación legacy.

#### Scenario: RQ-14 Lote pausado con incidencia aislable

- **WHEN** hay un documento incierto con retorno canónico/exclusión acreditados y otro pendiente con procedencia y creación comprobadas
- **THEN** la nueva acción SHALL poder levantar sólo la pausa con CAS/evento e iniciar el recorrido autorizado de elegibles, conservando estados, claim e IDs del incierto y el marcador histórico

#### Scenario: RQ-14 Incertidumbre no aislable

- **WHEN** hay ejecutor/handle vivo, gate sin retorno, diario adulterado, creación no acreditada o procedencia inválida
- **THEN** SHALL bloquear el ámbito afectado, no deducir disponibilidad por tiempo/conteo y no liberar la pausa mediante una capacidad insuficiente

#### Scenario: RQ-14 Concurrencia y selección

- **WHEN** hay dos pestañas, una pausa nueva, acuse perdido o recarga
- **THEN** SHALL producir un solo control durable, consultar antes de reenviar y usar capacidades por recurso también para el archivo recuperado, sin procesar confirmados o inciertos como pendientes

#### Scenario: RQ-14 Resultado de continuidad visible con listas largas

- **WHEN** termina una consulta de continuidad o su consulta posterior al levantamiento explícito de pausa
- **THEN** SHALL mostrar y enfocar una sola vez el resultado antes de editores y listas, conservar el archivo seleccionado y ofrecer su almacenamiento explícito sólo con capacidad, revisión y acción vigentes; consultar o levantar la pausa SHALL no almacenar automáticamente

#### Scenario: RQ-14 Continuación global con capacidad vigente por archivo

- **WHEN** Continuar importación enumera un lote independiente con incertidumbre conservada y pendientes recibidos
- **THEN** SHALL consultar la capacidad del siguiente candidato y transmitirla al selector con las revisiones actuales de lote, archivo y raíz; SHALL renovarla después de cada fase y SHALL no extenderla a otros IDs, reutilizar una capacidad vencida o seleccionar un archivo apartado por decisión del usuario

### Requirement: RQ-15 Restauración acreditada de metadatos

El sistema SHALL satisfacer D-15 mediante una operación explícita sin writer.

#### Scenario: RQ-15 Nombre técnico y listado independientes

- **WHEN** el índice técnico difiere y el listado coincide con su objetivo
- **THEN** SHALL restaurar sólo los destinos textuales acreditados en la allowlist y conservar listado, PDF, IDs, tipología, originales, plan y hermanos

#### Scenario: RQ-15 Atomicidad y verificación

- **WHEN** falla cualquier escritura, comprobación, auditoría o confirmación antes de commit
- **THEN** SHALL revertir metadatos/control/eventos en la misma transacción; una ejecución completa SHALL verificar y confirmar el mismo documento con cero invocaciones de almacenamiento y sin borrar marcadores desconocidos

#### Scenario: RQ-15 Prueba física y replay

- **WHEN** falta/cambia el PDF original, motor/origen no permite atomicidad, la observación caduca, hay una fila ambigua o cambia el valor anterior
- **THEN** SHALL denegar la operación sin efectos; una repetición/acuse perdido SHALL consultar el resultado durable sin duplicar reparación o documento

#### Scenario: RQ-15 Listado ya coincidente sin intención previa

- **WHEN** una verificación explícita acredita retorno durable, objetivo sellado e identidad del mismo intento y la comparación documental completa coincide antes de existir intención de listado
- **THEN** SHALL poder registrar la intención y comprobación actuales mediante el protocolo existente, conservar el texto y los eventos históricos y SHALL no ejecutar UPDATE documental o almacenamiento; texto coincidente aislado sin retorno acreditado SHALL seguir denegado

#### Scenario: RQ-15 Comprobación visible antes de decidir

- **WHEN** finaliza la comprobación de reparación desde la revisión documental
- **THEN** SHALL mostrar y enfocar el panel de valores/eligibilidad antes de la revisión y las listas; cerrar la comprobación SHALL devolver el foco a la revisión sin solicitar una escritura

#### Scenario: RQ-15 Retorno incierto con referencias acreditables

- **WHEN** el diario V2 contiene un retorno observado INCIERTO con documento e inventario positivos idénticos al resultado del intento y se satisfacen las comprobaciones documentales, de origen, bytes, exclusión física y transacción
- **THEN** SHALL permitir comprobar y solicitar la restauración del documento existente sin exigir que el retorno histórico ya fuera CONFIRMADO, sin modificar ese retorno ni autorizar almacenamiento o continuidad automáticamente

#### Scenario: RQ-15 Rechazo distinguible y capacidad invalidada

- **WHEN** la comprobación rechaza diario, identidad, recepción o contexto, o detecta una revisión actual diferente
- **THEN** SHALL distinguir esas causas con códigos públicos cerrados y exigir actualizar/revisar antes de repetir la comprobación; referencias ausentes o distintas y AUTORIZADO sin retorno SHALL conservar su rechazo

#### Scenario: RQ-15 Ruta histórica del índice no utilizable

- **WHEN** ruta_documento del índice no es canónica y el documento tiene una ubicación nativa inequívoca por raíz activa de gabinete, DISC/IDEX, formato e ID autorizado
- **THEN** SHALL usar esa ubicación nativa bajo los mismos locks para comprobar el PDF y su identidad/bytes, conservar la ruta histórica y denegar ante ambigüedad o metadatos físicos inválidos; SHALL probar el cargador SQL contra el contrato de columnas nativo

### Requirement: RQ-16 Corrección previa al guardado tras cierre PREPARADO

El sistema SHALL satisfacer D-16 reutilizando el editor conjunto.

#### Scenario: RQ-16 Cierre nuevo acreditado

- **WHEN** el historial valida RECUPERAR_PREPARADO_V1 y ausencia de invocación junto con original/claim/revisiones elegibles
- **THEN** SHALL ofrecer corrección auditada de nombre/índices por recurso sin alterar el original y sin guardar automáticamente

#### Scenario: RQ-16 Evidencia parcial

- **WHEN** sólo coincide Estado/Codigo o el diario acredita invocación, es incompleto o pertenece a otro recurso
- **THEN** SHALL rechazar la corrección y conservar historia, archivo y originales

### Requirement: RQ-17 Entrega y aceptación integral de recuperación operativa

El sistema SHALL satisfacer D-17 con evidencia diferenciada.

#### Scenario: RQ-17 Tres archivos y retorno

- **WHEN** la entrega se acepta en laboratorio autorizado con un confirmado, un incierto y un pendiente
- **THEN** SHALL acreditar continuidad del pendiente, reparación del incierto sin writer, conservación del confirmado, carreras/rollbacks/recarga y lector compatible con los eventos nuevos

#### Scenario: RQ-17 Retorno incierto exige reparación antes de continuidad

- **WHEN** el usuario conserva la regla vigente de continuidad y el retorno observado del archivo incierto también es INCIERTO
- **THEN** SHALL comprobar primero el bloqueo seguro sin mutación, reparar el documento existente bajo RQ-15, consultar su resultado durable y sólo después levantar la pausa y guardar el pendiente una vez; los acuses perdidos y recargas SHALL no repetir ninguna operación, y las carreras/rollbacks reales acreditados se conservarán como evidencia separada

#### Scenario: RQ-17 Caso existente y límites

- **WHEN** se prepara una intervención posterior sobre76
- **THEN** SHALL revalidar binario/datos actuales, obtener alcance propio y no presentar pruebas locales o promoción de requisitos como recuperación operativa real
