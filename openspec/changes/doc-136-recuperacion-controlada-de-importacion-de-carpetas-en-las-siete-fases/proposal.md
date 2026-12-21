## Why

Recuperación controlada de importación de carpetas en las siete fases. Ver detalle funcional completo del ticket en la seccion Jira Details.

## What Changes

- Se genera automaticamente una propuesta OpenSpec basada en el issue DOC-136.
- Se formaliza una propuesta OpenSpec inicial derivada del ticket Jira.
- Se captura el resumen y la descripcion del ticket como punto de partida para refinement posterior.
- Se deja lista una base coherente para continuar con design, specs y tasks.

## Jira Details

> Una recepción incierta puede dejar la importación de carpetas sin una salida desde la interfaz. Implementar recuperación controlada en las siete fases, conservando resultados confirmados y evitando duplicados.
> Esta incidencia es el DOC nuevo de seguimiento solicitado en el prompt. Al ejecutarlo, utilizar esta misma incidencia: no crear otra para el mismo alcance ni reabrir DOC-135. El alcance corresponde a importación de carpetas de Gestión Documental, separado de las tareas aplazadas de importación SII.
> Caso de referencia: lote 85, archivo 14972, intento 27374; recepción INCIERTO y efecto NO_INICIADO. Diagnóstico CAPACIDAD_NO_DISPONIBLE / ORIGINAL_COMPROBACION_FALLIDA. No se encontró el temporal. No modificar sus registros como parte de las pruebas ni deducir ausencia de efectos por falta de archivo.
> Antecedente de auditoría: revisión estática de las siete fases; 87 pruebas existentes con respuestas simuladas y siete comprobaciones puntuales de decisiones de estado satisfactorias. No constituyen E2E real ni aceptación de la implementación futura.
> Restricción principal: ClassAlmacenamiento.vb permanece intacta. Mantener contratos, autorización, aislamiento, concurrencia y evidencia; ningún reintento automático de resultados inciertos.
> Documento fuente: Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/prompt-recuperacion-integral-importacion-carpetas-20261221.md. Commit local de referencia: 85ed7694; pendiente de publicar al remoto.
> Prompt completo de implementación
> # Prompt de implementación: recuperación integral de importación de carpetas
> 
> Actúa como arquitecto senior y desarrollador especialista en ASP.NET Web Forms,
> VB.NET, JavaScript y MySQL.
> 
> Implementa la recuperación controlada de la importación de carpetas de Gestión
> Documental. El objetivo es permitir continuar después de fallos sin duplicar
> expedientes ni documentos, conservando los resultados ya confirmados.
> 
> ## Contexto
> 
> El repositorio contiene mecanismos de recuperación parciales. Debes comprobar
> las rutas reales de cliente, endpoint, servicio, repositorio y respuesta antes
> de modificar cada una.
> 
> Caso identificado:
> 
> - Lote: 85.
> - Archivo: 14972.
> - Intento: 27374.
> - Recepción: INCIERTO.
> - Efecto documental: NO_INICIADO.
> - Diagnóstico: CAPACIDAD_NO_DISPONIBLE / ORIGINAL_COMPROBACION_FALLIDA.
> - No se encontró el temporal en la ubicación esperada.
> 
> La ausencia del temporal NO demuestra por sí sola que sea seguro repetir.
> Actualmente tampoco se conserva suficiente detalle de la excepción original.
> 
> ## Seguimiento
> 
> Crea un DOC nuevo siguiendo el proceso del repositorio. DOC-135 está cerrado:
> no lo reabras ni mezcles esta recuperación con sus tareas aplazadas de SII.
> 
> Antes de implementar, registra:
> 
> - Diagnóstico de cada fase y estado.
> - Capacidades existentes que se reutilizarán.
> - Tareas pequeñas con criterios de aceptación.
> - Contratos, cambios necesarios y pruebas por tarea.
> - Casos que conservarán el bloqueo por evidencia insuficiente.
> 
> Distingue expresamente:
> 
> 1. Consultar un resultado.
> 2. Verificar y confirmar una operación existente.
> 3. Retomar una operación que no inició efectos.
> 4. Cerrar un intento sin efectos y autorizar un nuevo intento.
> 5. Continuar otros archivos manteniendo pendiente el problemático.
> 
> ## Alcance por fase
> 
> ### 1. Preparación
> 
> Revisa PreparacionSegmentadaImportacion y
> ServicioPreparacionSegmentadaImportacion.
> 
> Determina qué puede recuperarse después de una respuesta perdida, pausa,
> recarga o cierre del navegador. Reutiliza metadatos persistidos y deja claro
> cuándo hace falta reseleccionar originales o preparar otra revisión.
> 
> No reconstruyas una autorización de ejecución a partir de datos del navegador.
> 
> ### 2. Confirmación del lote
> 
> Reutiliza ConfirmarPlan y ConsultarConfirmacionLote.
> 
> Conserva la recuperación cuando el lote existe.
> Resuelve el caso confirmada=false sin dejar al usuario consultando
> indefinidamente ni habilitar una confirmación concurrente insegura.
> 
> Toda repetición debe respetar la identidad de la operación y las garantías
> de idempotencia del repositorio.
> 
> ### 3. Recepción del PDF — prioridad inicial
> 
> Revisa y reutiliza ServicioRecepcionImportacion.ReconciliarRecepcion.
> 
> Conecta una acción explícita desde la interfaz para:
> 
> - Temporal completo y verificable.
> - Recepción ya confirmada con respuesta perdida.
> - Temporal parcial.
> - Temporal ausente.
> - Intento todavía ejecutándose.
> - Recepción rechazada por una causa conocida.
> 
> Confirma únicamente con evidencia válida.
> Permite cerrar y reenviar solamente cuando se acredite que no existe
> ejecución activa ni efectos incompatibles.
> 
> No deduzcas ausencia de efectos por antigüedad, timeout o falta de archivo.
> Distingue la fase de recepción del efecto documental al habilitar acciones.
> 
> ### 4. Creación del expediente
> 
> Reutiliza RetomarCreacion y ReconciliarIntento.
> 
> Distingue reserva sin inicio, creación confirmada, resultado incierto con
> identificadores y resultado incierto sin evidencia suficiente.
> 
> No repitas una creación ya iniciada para intentar descubrir su resultado.
> Cuando no pueda resolverse automáticamente, proporciona diagnóstico y una
> ruta de resolución explícita.
> 
> ### 5. Preparación de datos e índices
> 
> Revisa MaterializarArchivo, FijarValoresArchivo y las correcciones existentes.
> 
> Resuelve la falta de continuidad cuando la materialización queda RECHAZADO.
> La corrección debe conservar el expediente y el PDF confirmado, respetar
> las reglas del perfil y permitir revalidar antes del almacenamiento.
> 
> No habilites campos que el contrato actual no permita corregir.
> Conserva los valores ya fijados ante respuestas perdidas.
> 
> ### 6. Almacenamiento documental
> 
> Reutiliza las capacidades existentes:
> 
> - CerrarReservaSinInicio.
> - RecuperarDocumentoV2.
> - ConsultarRecuperacionDocumentoV2.
> - Reconciliación documental.
> - Revisión y restauración de metadatos.
> 
> Distingue reserva sin inicio, PREPARADO, AUTORIZADO sin retorno,
> RETORNO_OBSERVADO y resultado confirmado.
> 
> Revisa las diferencias entre capacidades del servidor y acciones visibles.
> No utilices el cierre de PREPARADO para tratar un documento ya almacenado.
> No invoques de nuevo el almacenamiento cuando el resultado siga incierto.
> 
> ### 7. Consolidación y cierre
> 
> Reutiliza VerificarCerrarLote y ConsultarResultadoCierreLote.
> 
> Recupera respuestas perdidas mediante la auditoría existente.
> Conserva límites y validaciones de integridad.
> No cierres como completado un lote con archivos pendientes o no confirmados.
> Informa qué recurso impide cerrar y qué acción puede realizar el usuario.
> 
> ## Diagnóstico
> 
> Conserva la excepción original en el canal técnico privado disponible,
> incluyendo punto de fallo y referencia de operación.
> 
> Diferencia creación de directorio, apertura del temporal, escritura,
> validación, renombrado y confirmación en base de datos.
> 
> Muestra al usuario código, significado, referencias y siguiente acción.
> No expongas credenciales, conexiones, rutas privadas ni excepciones técnicas
> sin filtrar. No afirmes que existe un archivo de log si no está configurado.
> 
> ## Restricciones
> 
> - No modificar workflow/ClassAlmacenamiento.vb.
> - No modificar Web.config, conexiones globales ni controles compartidos.
> - No cambiar de framework.
> - No borrar registros para desbloquear.
> - No crear tablas de respaldo.
> - No reiniciar estados de forma indiscriminada.
> - No habilitar reintentos automáticos de operaciones inciertas.
> - Mantener aislamiento por usuario, empresa, destino, lote y recurso.
> - Reautorizar permisos y comprobar revisiones, concurrencia y evidencia
>   inmediatamente antes de cualquier modificación.
> - No alterar registros del caso real como parte de las pruebas.
> 
> ## Validación y entrega
> 
> Reutiliza primero las pruebas existentes. Agrega pruebas significativas para
> los estados faltantes, incluyendo:
> 
> - Éxito, rechazo conocido y respuesta perdida.
> - Fallo antes y después de persistir.
> - Archivo completo, parcial y ausente.
> - Ejecución concurrente y doble clic.
> - Recarga, cierre y sesión vencida.
> - Cambios de permisos o revisión.
> - Conservación de documentos ya confirmados.
> - Ausencia de duplicados.
> 
> Las E2E reales requieren ambiente y cuenta expresamente autorizados.
> Distingue pruebas simuladas, integración y E2E real; no presentes unas como otras.
> 
> Entrega:
> 
> 1. DOC y matriz de cobertura por fase y estado.
> 2. Implementación acotada.
> 3. Evidencia de pruebas y limitaciones pendientes.
> 4. Flujo técnico final en texto con cajas, flechas y decisiones:
>    Cliente → Endpoint → Service → Repository → Respuesta.
> 5. Clases, métodos, parámetros, tablas, estados y errores reales.
> 
> El esquema final debe reflejar lo implementado, no una propuesta.
> No declares recuperación completa ni ausencia de regresiones sin evidencia.

## Jira Metadata

- Tipo: Tarea
- Prioridad: Medium

## Capabilities

### New Capabilities
- `recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases`: Capacidad derivada del ticket Jira para continuar el refinamiento funcional en OpenSpec.

### Modified Capabilities
- 

## Impact

- Nueva propuesta inicial en `openspec/changes/<changeName>/proposal.md`.
- Impacto funcional pendiente de refinamiento en los siguientes artefactos OpenSpec.

