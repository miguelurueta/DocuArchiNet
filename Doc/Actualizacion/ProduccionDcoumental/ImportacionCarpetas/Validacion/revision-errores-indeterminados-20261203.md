# Revisión de errores indeterminados de importación — 2026-12-03

Petición: identificar y marcar dentro del código dónde se pierde la causa de un fallo. Base revisada:8851958b. Alcance:ImportacionCarpetas, coordinadores, adaptadores de creación/documento, repositorio de control, límite legacy, captura de diagnóstico, ASMX y transporte de interfaz. No es una auditoría de todos los módulos de la aplicación ni una ejecución sobre datos reales.

Se insertan26 comentarios `TODO(DIAG-IC-NN)` y2 comentarios `DIAG-IC-RESGUARDO-NN` en18 archivos de código. Cada TODO identifica la pérdida y la información que debe conservar una implementación posterior. Son26 puntos de diagnóstico mejorable, no26 fallos nuevos reproducidos ni26 archivos del usuario dañados. Estas anotaciones no implementan las correcciones pendientes.

Buscar desde la raíz del repositorio: `rg -n 'TODO\(DIAG-IC-' Services Infrastructure webservice js/gestion/ImportacionCarpetas`.

## Prioridad de implementación

**A:** se absorbe/reemplaza una excepción, falta el diagnóstico de una rama o no se identifica un acuse incompatible. **B:** ya existe un rechazo/motivo general, pero falta distinguir la subcomprobación o categoría. La prioridad no concede permiso para repetir efectos ni reducir las validaciones de seguridad.

| Marca | Prioridad | Archivo / punto | Información que se pierde |
|---|---|---|---|
| DIAG-IC-01 | A | CoordinadorImportacionCarpetas.Reconciliacion.vb / Catch de completar nombre y verificar | Excepción absorbida; solo devuelve resuelta=False. |
| DIAG-IC-02 | A | Mismo archivo / resultado del verificador | Nothing y estado no confirmado sin motivo propio. |
| DIAG-IC-03 | A | Mismo archivo / guardar reconciliación | Excepción de persistencia absorbida antes de leer el estado. |
| DIAG-IC-04 | A | CoordinadorImportacionCarpetas.Documento.vb / lectura final | Fallo al actualizar la vista, distinto de fallo del guardado. |
| DIAG-IC-05 | A | CoordinadorImportacionCarpetas.Creacion.vb / lectura final | Fallo al consultar el resultado de creación. |
| DIAG-IC-06 | A | AdaptadorExpedienteImportacion.vb / retorno legacy | Retorno no confirmado o IDs incompletos sin excepción. |
| DIAG-IC-07 | A | Mismo archivo / comprobación del expediente | Verificación falsa sin motivo. |
| DIAG-IC-08 | A | Mismo archivo / RegistrarSalida | Acuse Nothing o incompatible sin excepción. |
| DIAG-IC-09 | A | AdaptadorDocumentoImportacion.vb / checkpoint V1 | Acuse ausente o diferente sin excepción. |
| DIAG-IC-10 | A | AdaptadorDocumentoImportacion.ProtocoloV2.vb / checkpoint V2 | Acuse ausente o diferente sin excepción. |
| DIAG-IC-11 | B | PerfilImportacionCatalogAdapter.Documento.vb / LeerAlmacenamientoConNombreListado | False agrupa clasificación, metadatos, filas, nombres, formatos e índices. |
| DIAG-IC-12 | B | VerificadorReconciliacionImportacion.vb / Verificar | Nothing agrupa inelegibilidad, ciclo y comprobación física. Alimenta DIAG-IC-02. |
| DIAG-IC-13 | B | CoordinadorImportacionCarpetas.RecuperacionV2.vb / comprobar evidencia | Ausencia no acreditada y comprobación fallida comparten NoPermitida. |
| DIAG-IC-14 | A | ServicioRecepcionImportacion.vb / catches de recepción | Causa original sustituida por Incierto tras crear la copia; excepción general también sustituida. |
| DIAG-IC-15 | A | Mismo archivo / RegistrarFallo | Fallo del propio registro de fallo sin observación independiente. |
| DIAG-IC-16 | A | CoordinadorImportacionCarpetas.Staging.vb / verificar originales | En parcial se conserva ID sin motivo; el Catch general reemplaza la excepción por capacidad no disponible. |
| DIAG-IC-17 | A | ServicioConsultaImportacion.Limpieza.vb / aplicar limpieza | Diario, apertura, eliminación y acuse comparten LIMPIEZA_NO_CONFIRMADA. |
| DIAG-IC-18 | A | MySqlImportacionCarpetasRepository.vb / VerificarEsquema y ComprobarCoincidencias | Excepciones traducidas a NoDisponible sin categoría técnica original. |
| DIAG-IC-19 | A | Mismo archivo / Operar | Apertura, consulta y commit comparten traducción; se pierde el número original del driver. |
| DIAG-IC-20 | B | Mismo archivo / LeerPersistido | JSON/contrato inválido presentado como dependencia no disponible. |
| DIAG-IC-21 | B | DiagnosticoOperacionImportacion.Persistencia.vb / Captura.Observar | Excepciones distintas de IO/rechazos conocidos se agrupan como ERROR_NO_CLASIFICADO. |
| DIAG-IC-22 | A | Mismo archivo / Captura.Finalizar | Fallo al persistir diagnóstico produce NO_CONFIRMADO sin motivo técnico independiente. |
| DIAG-IC-23 | A | WebServiceImportacionCarpetas.asmx.vb / instalar captura operativa | Fallo de instalación solo deja NO_DISPONIBLE. |
| DIAG-IC-24 | A | Mismo archivo / Ejecutar de administración | Catch general sin registro de la excepción. EjecutarOperativo sí registra. |
| DIAG-IC-25 | B | PerfilImportacionCatalogAdapter.NombreListado.vb / NombreListadoConflicto | El motivo visible no distingue fila ausente/duplicada, nombre cambiado, UPDATE=0 y lectura posterior. |
| DIAG-IC-26 | B | AdaptadorDocumentoImportacion.Legacy.vb / límite con ClassAlmacenamiento | Retorno libre/IDs sin causa estructurada de los pasos del escritor compartido. |

Orden sugerido:01–03 y12 para que Verificar intento explique por qué no resuelve;04–10 y14–16 para separar fallo de escritura, comprobación y lectura;18–24 para conservar causas técnicas y fallos del diagnóstico;11,13,17,25–26 para aumentar precisión por subcomprobación. El escritor compartido requiere revisar sus consumidores antes de cambiar su contrato.

## Lo que debe conservarse

- RESGUARDO-01: interrupción/cancelación/caída de proceso puede impedir registrar una excepción. El diario durable y la posterior comprobación siguen siendo necesarios.
- RESGUARDO-02: respuesta ilegible, timeout y corte de red no demuestran que el servidor no haya guardado. Se conserva incertidumbre y consulta de la misma referencia.
- INCIERTO describe certeza del efecto; el diagnóstico describe la causa. Conocer la causa no autoriza pasar a CONFIRMADO ni a RECHAZADO sin evidencia.
- La corrección previa de latin1/UTF-8 y el registro de excepciones V2 siguen presentes. Los comentarios09–10 identifican ramas sin excepción que todavía no producen su propio motivo;25 pide detalle adicional del conflicto ya identificado.
- Un diagnóstico seguro debe conservar operación, fase, punto, referencias autorizadas y códigos cerrados. No debe publicar SQL, valores de índices, rutas, credenciales o Exception.Message. Si falla su persistencia, no debe intentar registrarse recursivamente en el mismo canal caído.

## Verificación de esta entrega

Solo comentarios y este índice; ninguna instrucción ejecutable, contrato, predicado SQL, permiso, estado, retry o escritor modificado. Comprobación mecánica del diff: inserciones de comentarios exclusivamente en los18 archivos,26 IDs únicos consecutivos y2 resguardos; contenido ejecutable idéntico a HEAD base. `git diff --check` y sintaxis JS comprobados. No se requiere recompilar/activar IIS ni ejecutar E2E autenticada o SQL para estas anotaciones. Evidencia local excluida en `.tmp/revision-diagnosticos-20261203/`.
