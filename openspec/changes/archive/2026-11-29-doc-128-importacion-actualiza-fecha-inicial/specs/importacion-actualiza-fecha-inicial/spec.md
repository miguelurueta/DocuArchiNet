<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Especificación DOC-128 — Fecha inicial por importación

## Purpose

Permitir que cada importación por carpetas elija una fecha inicial civil explícita para todos sus expedientes nuevos, conservando la fecha del plan, la recuperación y la compatibilidad de las operaciones anteriores.

## ADDED Requirements

### Requirement: RQ-01 Compatibilidad y límites
El sistema SHALL cumplir RQ-01 (D-01): Los perfiles, partes y planes anteriores conservan bytes canónicos, huellas y lectura.

#### Scenario: Perfiles históricos
- **WHEN** se prepara un perfil anterior de fuente CONSTANTE o CARPETA sin la nueva propiedad
- **THEN** se mantiene el comportamiento anterior sin calendario obligatorio ni fecha inferida (FI-01)

#### Scenario: Representación anterior
- **WHEN** se serializan, leen, clonan y reconstruyen perfiles, partes y planes sintéticos de esquemas 1 y 2 sin fecha de importación
- **THEN** los documentos y huellas coinciden con expectativas capturadas antes del cambio; D-RI-07 permanece intacto (FI-02, FI-14)

### Requirement: RQ-02 Fuente estructural IMPORTACION
El sistema SHALL cumplir RQ-02 (D-02): La publicación valida estructura y el ensayo exige una fecha explícita sin cambiar otras fuentes.

#### Scenario: Publicación y ensayo
- **WHEN** se publica una regla IMPORTACION estructuralmente válida y después se ensaya con y sin fecha
- **THEN** publicar no exige fecha de lote; el ensayo con fecha resuelve y el ensayo sin ella informa el campo requerido (FI-03)

#### Scenario: Destino restringido
- **WHEN** se intenta usar IMPORTACION fuera de CAMPO_EXPEDIENTE:FECHA_INICIAL o con proveedor, literal, segmentación, extensión, formato, longitud, tipo o etapa incompatibles
- **THEN** el servidor rechaza la estructura y conserva el significado de las demás fuentes

### Requirement: RQ-03 Fecha civil y contrato opcional
El sistema SHALL cumplir RQ-03 (D-03): Se rechazan fechas ausentes en el nuevo modo, imposibles, con hora, fuera de rango o de tipo incorrecto.

#### Scenario: Fecha canónica
- **WHEN** se recibe una fecha civil explícita yyyy-MM-dd válida, incluido un día bisiesto
- **THEN** el día se conserva exactamente, sin hora ni conversión UTC, dentro del rango vigente 1000–9999

#### Scenario: Entradas inválidas
- **WHEN** el nuevo modo recibe ausencia, vacío, fecha imposible, año fuera de rango, hora o un valor JSON no String
- **THEN** se bloquea antes de confirmar sin completar con hoy o con un día inferido del nombre de carpeta (FI-05)

#### Scenario: Propiedad opcional
- **WHEN** la propiedad String vale Nothing en un contrato de raíz, ejemplo o respuesta
- **THEN** se omite localmente del JSON sin cambiar el serializador global ni admitir propiedades desconocidas (FI-02)

### Requirement: RQ-04 Preparación clásica y resolución
El sistema SHALL cumplir RQ-04 (D-04): Dos lotes de la misma publicación conservan fechas independientes y un lote incoherente nunca resulta confirmable.

#### Scenario: Aislamiento entre lotes
- **WHEN** dos importaciones de la misma versión eligen fechas distintas y varias raíces
- **THEN** cada plan contiene su fecha uniforme; la publicación, snapshot y otro lote permanecen iguales (FI-04)

#### Scenario: Bloqueo global
- **WHEN** falta una fecha, difiere entre raíces o un perfil de otro origen recibe un valor no nulo para esta finalidad
- **THEN** se rechaza globalmente incluso en PARCIAL_PERMITIDO sin elegir la primera raíz ni excluir discrepancias (FI-06)

#### Scenario: Resolución RAIZ
- **WHEN** se calcula el plan clásico y se resuelve una raíz del nuevo modo
- **THEN** Resultado.Elementos contiene CAMPO_EXPEDIENTE:FECHA_INICIAL canónico con FuenteTipo IMPORTACION y TipoValor FECHA; se mantienen procedencias y rango final (FI-07, FI-10)

### Requirement: RQ-05 Integridad segmentada
El sistema SHALL cumplir RQ-05 (D-05): Raíces de partes no consecutivas con fechas distintas bloquean preparación y sellado en ambos modos de integridad.

#### Scenario: Partes distantes
- **WHEN** dos partes RAICES no consecutivas contienen fechas diferentes y se solicita validar solo una parte de RAICES o ARCHIVOS
- **THEN** se comprueban todas las raíces guardadas y se bloquea antes de validar el subconjunto o aceptar un resultado reutilizado (FI-06)

#### Scenario: Sellado y concurrencia
- **WHEN** se registra una parte concurrente entre lectura y validación o sellado
- **THEN** la revisión existente impide aceptar un resultado obsoleto; bajo el bloqueo del repositorio se revalida la coherencia global antes de persistir el plan

#### Scenario: Equivalencia y tamaño
- **WHEN** el mismo inventario atraviesa preparación clásica o segmentada con varias partes RAICES/ARCHIVOS
- **THEN** se conserva la fecha en proyecciones, canonización, huellas, fragmentos y reconstrucción sin ampliar límites; se comparan valores, no igualdad entre hashes de dominios 1 y 2 (FI-07)

### Requirement: RQ-06 Recuperación desde persistencia
El sistema SHALL cumplir RQ-06 (D-06): Pausa, recarga, consulta y reintento conservan la fecha persistida, distinguiéndola de una selección local.

#### Scenario: Recuperación con raíces
- **WHEN** se pausa o recarga después de guardar raíces coherentes o después de sellar el plan
- **THEN** la consulta autorizada muestra la fecha persistida y los reintentos conservan revisiones e idempotencia sin duplicar planes ni efectos (FI-08)

#### Scenario: Recuperación sin raíces
- **WHEN** existe un ID de preparación sin partes de raíces guardadas
- **THEN** la respuesta omite fechaInicialImportacion; la UI exige selección explícita para continuar o nueva preparación y no la presenta como recuperada

#### Scenario: Datos incompatibles
- **WHEN** una lectura detecta fechas diferentes o propiedades inválidas en las raíces persistidas
- **THEN** se informa un rechazo comprensible y no se devuelve una fecha seleccionada arbitrariamente

### Requirement: RQ-07 Consumo del plan y herencia
El sistema SHALL cumplir RQ-07 (D-07): La fecha enviada al creador coincide con el plan; se mantiene el rechazo de rango y la herencia ya configurada.

#### Scenario: Creación y reanudación
- **WHEN** se confirma, crea, verifica o reanuda usando adaptadores de prueba tras cambiar reloj, navegador o publicación disponible
- **THEN** el comando consume exactamente campos("FECHA_INICIAL").Valor del plan; no se actualizan expedientes existentes y se preservan las barreras de escritura incierta (FI-11)

#### Scenario: Rango y herencia
- **WHEN** la fecha inicial supera la final o un índice ya hereda FECHA_INICIAL
- **THEN** se mantiene el rechazo de rango y el índice recibe el valor confirmado mediante su contrato actual, sin nuevas reglas automáticas (FI-10)

### Requirement: RQ-08 Editor y obligatoriedad efectiva
El sistema SHALL cumplir RQ-08 (D-08): Editor y ensayo conservan grupos contraídos, agregar visible, accesibilidad y versiones publicadas de solo lectura.

#### Scenario: Editor normalizado
- **WHEN** se elige Fecha indicada al importar para FECHA_INICIAL
- **THEN** se fijan FECHA/PREFLIGHT/COMPLETO/yyyy-MM-dd/10 y se limpian datos incompatibles del nuevo origen; otros destinos no ofrecen ese origen (FI-03)

#### Scenario: Reglas históricas y acceso
- **WHEN** se abre una regla FECHA_INICIAL con Obligatoria=false, una regla larga o una versión publicada
- **THEN** se muestra obligatoriedad efectiva sin alterar payload/huella por mera lectura, conservando grupos contraídos, foco, teclado, agregar visible y solo lectura de publicados (FI-12)

### Requirement: RQ-09 Calendario e invalidación
El sistema SHALL cumplir RQ-09 (D-09): Cambiar fecha, perfil o inventario impide confirmar revisiones anteriores y descarta respuestas tardías.

#### Scenario: Calendario obligatorio
- **WHEN** se selecciona un perfil cuya regla FECHA_INICIAL usa IMPORTACION
- **THEN** aparece un calendario inicialmente vacío etiquetado Fecha inicial de los expedientes y ayuda Se aplicará a todos los expedientes nuevos de esta importación; elegir fecha llena todas las raíces (FI-04, FI-12)

#### Scenario: Revisión obsoleta
- **WHEN** cambia fecha, perfil o inventario antes de confirmar y después llega una respuesta de la revisión anterior
- **THEN** se invalida plan y consentimiento, se conserva la preparación anterior y se usa nueva clave/preparación; la respuesta tardía no habilita confirmar (FI-09)

#### Scenario: Lote confirmado
- **WHEN** se pausa o reanuda un lote confirmado
- **THEN** se conserva la fecha del plan y no se ofrece una operación para editarla

### Requirement: RQ-10 Autoridad y forma cerrada
El sistema SHALL cumplir RQ-10 (D-10): Sin autorización o con recurso ajeno/JSON desconocido se rechaza sin filtrar datos ni producir efectos.

#### Scenario: Recurso y permiso
- **WHEN** un usuario sin permiso o de otro propietario/ámbito consulta o modifica una preparación o plan
- **THEN** el servidor rechaza sin filtrar fecha o inventario ajeno ni producir efectos (FI-13)

#### Scenario: JSON y consulta
- **WHEN** se envía JSON desconocido, CSRF inválido o se consulta revisión/recuperación
- **THEN** se conservan rechazo cerrado, límites, paginación y controles existentes; la consulta no cambia estados, tareas ni auditoría

### Requirement: RQ-11 Verificación y evidencia
El sistema SHALL cumplir RQ-11 (D-11): El cierre exige resultados por escenario y mantiene abierta toda verificación real sin autorización o ambiente.

Alcance de aceptación aclarado por el usuario: operación con una sola empresa, empresa2 en este ambiente. FI-13 real comprueba propietario y permiso con cuentas de esa empresa. El cruce real entre empresas se clasifica NO_EJECUTADO por estar fuera del alcance solicitado; no requiere otra empresa para cerrar esta instalación. Esto no modifica RQ-10 ni elimina las guardas de empresa o su regresión local.

#### Scenario: Resultados comprobables
- **WHEN** se prepara la evidencia de entrega
- **THEN** se clasifica FI-01–FI-14 como EJECUTADO_OK, FALLIDO o NO_EJECUTADO con comando, alcance y motivo; los mocks no acreditan integración real

#### Scenario: Integración controlada
- **WHEN** falta autorización específica de ambiente, cuentas o datos descartables para E2E autenticado o cargas
- **THEN** no se ejecuta esa prueba y permanece abierta su tarea; no se heredan autorizaciones de otros tickets ni se activa arbitrariamente un gate

#### Scenario: Compilación real
- **WHEN** se cambian fuentes VB o recursos JavaScript
- **THEN** se compila el proyecto real net461, se ejecuta node --check y regresión pertinente; el arnés aislado no sustituye la compilación

### Requirement: RQ-12 Publicación, retorno y documentación
El sistema SHALL cumplir RQ-12 (D-12): Guías y evidencia explican compatibilidad, funciones cambiadas y recuperación sin convertir documentos nuevos silenciosamente.

#### Scenario: Publicación coordinada
- **WHEN** se habilita una versión de perfil con IMPORTACION
- **THEN** backend y recursos compatibles están publicados y versionados por el mecanismo existente; no se ejecutan migraciones ni despliegues por esta planificación

#### Scenario: Retorno compatible
- **WHEN** existen preparaciones o lotes que usan la nueva fuente
- **THEN** se mantiene el soporte lector para consultarlos y recuperarlos, sin retorno ciego a una aplicación que rechaza ese JSON ni conversión silenciosa

#### Scenario: Documentación del contrato
- **WHEN** se entrega la implementación
- **THEN** la exploración y diseño vigentes enlazan un solo inventario de rutas y una tabla de funciones con ruta, ubicación, parámetros y responsabilidad/retorno, además de evidencia saneada bajo Validacion
