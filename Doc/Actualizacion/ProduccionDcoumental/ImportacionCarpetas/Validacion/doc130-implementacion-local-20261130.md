# DOC-130 — Implementación local, 2026-11-30

Actualización posterior: [tablas verificadas, DLL activa y parada E2E diagnosticada](doc130-esquema-activo-e2e-detenida-20261130.md).
El resto de este documento conserva el corte de implementación local anterior a la activación.

Implementación sobre `caee9770` en la carpeta principal. 31 de 33 tareas locales completadas; E2E autenticada y cierre operativo abiertos. El SQL se entrega para aplicación manual autorizada y la DLL nueva permanece en salida de compilación aislada. La aplicación activa conserva su DLL anterior.

## Comportamiento implementado

Consultar y corregir nombre en el mismo archivo/lote desde la ventana moderna. El original, el plan, las rutas/huellas, bytes, expediente e inventario de entrada se conservan. La corrección aumenta revisiones de archivo/lote y queda auditada una vez por clave. Una reserva sin inicio se recupera primero mediante la operación existente. Se rechazan antecedentes iniciados/inciertos/confirmados o insuficientes, sin inferir terminación por tiempo o escritorVivo.

El máximo efectivo es 160 caracteres, impuesto por el staging existente, además del límite/charset del gabinete. Se mantienen comillas y caracteres incompatibles como rechazos. Si los valores están fijados, se revalida la proyección antes de aceptar la corrección; el guardado vuelve a hacerlo antes de reservar. La tipología y demás índices no se recalculan desde el nombre corregido.

Cada reserva corregida vincula versión/nombre/valores y firma. La preimagen sin corrección se conserva. La ruta nueva calcula una solicitud base y SHA-256 canónico de `{original: baseHash, nombre: descriptor, valores: hashProyeccion}`; el vínculo permite reconstruir esa firma y cotejarla con `ra_integracion_intento.solicitud_hash`, incluso sin NOMBRE automático. V2 conserva su forma y usa los valores proyectados; copia, escritor, retorno, inventario, incorporación, comprobación y recuperación concuerdan con esa versión.

## Uso previsto tras activación autorizada

1. Consultar el mismo lote. Si hay una reserva sin inicio, Recuperar archivo y actualizar primero.
2. Usar Corregir nombre en un PDF recibido elegible; se consultan original, efectivo y motivos de bloqueo.
3. Editar el nombre PDF y un motivo de una línea; confirmar la corrección. No guarda un documento ni reanuda el lote.
4. Si falta un acuse, Consultar resultado de corrección usa la misma clave. Un reenvío requiere consulta previa y confirmación explícita del mismo payload; no hay retry automático.
5. Usar Reanudar importación o Continuar importación cuando el servidor lo permita. Esa acción conserva la semántica del coordinador existente sobre los pendientes del lote; la corrección nunca la inicia. No hace falta cerrar el formulario tras una corrección ya confirmada.

El bootstrap del servidor nuevo anuncia `data-correccion-nombre=1`. Los activos cliente actualizados conservan la vista anterior si el servidor no anuncia ese contrato. La autorización de cada operación permanece en el servidor; no se agregan listas de usuarios/grupos ni otra experiencia de importación.

## Evidencia ejecutada

| Comprobación | Resultado y alcance |
| --- | --- |
| Regresión amplia de 25 archivos de prueba cliente | Primera corrida: 263/264 PASS. El fallo del catálogo de mensajes quedó aislado y corregido; se conservó el registro fallido. |
| Verificación final cliente/soporte/mensajes | 42/42 PASS en la corrida final dirigida. Incluye 8 casos Chromium DOC130 y 8 de soporte E2E sin conexión real. |
| Harness nativo completo existente | 2/2 PASS; incluye 12 casos de corrección y contrato SQL con 9 estados incompatibles/parciales rechazados. Fixtures sintéticos; sin conexión DB/HTTP. |
| MSBuild completo net461 | 0 errores; salida aislada, sin sustituir bin del IIS. Advertencias heredadas se conservan en el log. |
| QA visual local por Codex | Capturas 1280×1000 y 390×844 inspeccionadas; etiquetas, error asociado/foco, Tab/Shift+Tab, doble clic, consulta, recarga/reapertura, acuse incierto y continuación explícita comprobados con API sintética. Sin firma humana ni aceptación real. |
| Esquema MySQL/E2E-N01–N05/despliegue | NO_EJECUTADO. Requieren autorización específica; no se utilizaron ventanas o datos históricos como descartables. |

La comparación exacta de mensajes detectó cuatro códigos de fecha de DOC128 presentes en JavaScript que faltaban en el catálogo VB; se sincronizaron sin cambiar textos anteriores. Los códigos existentes NOMBRE_ARCHIVO_INVALIDO y ORIGINAL_NO_COMPROBADO se reutilizan con su texto histórico. El catálogo cerrado final no presenta diferencias.

Validación estricta OpenSpec y `opsxj:refine DOC-130 --sync`: PASS. Esto acredita estructura y trazabilidad; el gobierno integral permanece abierto por la E2E pendiente. La auditoría local comprobó enlaces, cinco entradas Compile, huellas de fuentes y DLL activa sin cambios.

Comandos: `node .tmp/doc130-implementacion/run-client.cjs` para la regresión amplia; `node --test --test-concurrency=1 tests/doc130-correccion-nombre.test.cjs tests/doc130-e2e-reuse.test.cjs tests/doc120-importacion-mensajes.test.cjs` para la comprobación final; `node --test tests/doc110-perfil-importacion-behavior.test.cjs` para el harness. MSBuild usa `OutputPath`, `OutDir` e `IntermediateOutputPath` bajo `.tmp/doc130-implementacion/build/`, `DeployOnBuild=false` y `UseSharedCompilation=false`.

Los logs, capturas y `resultado.json` quedan excluidos en `.tmp/doc130-implementacion/`; ese resumen contiene huellas LF por archivo y huella agregada de fuentes. Ningún dato de ejecución ni secreto se incluye en Git. La evidencia local no prueba contención real de locks, compatibilidad del esquema desplegado ni rendimiento de MySQL; esas comprobaciones siguen ligadas a la E2E autorizada.

## Instalación y retorno

Entregados [SQL 10](../Sql/10-correccion-nombre-mysql51.sql) y [guía manual](../Sql/10-aplicacion-correccion-nombre.md). Comprobar también el índice por recurso del diario de SQL09 antes de activar para conservar consultas acotadas. Dos tablas InnoDB, PK/FK INT UNSIGNED, ASCII canónico y claves de idempotencia. La aplicación comprueba columnas, índices, motor y relaciones; un objeto ausente o incompatible impide la corrección. Un recurso marcado en el diario no vuelve silenciosamente al original si pierde su historial o vínculo.

MySQL 5.1 realiza commit implícito de DDL. Ante instalación parcial, inspeccionar los objetos y completar solo los ausentes dentro de autorización vigente; no borrar datos ni prometer rollback de esquema. Para retirar la capacidad tras registrar correcciones, conservar lectores/recuperación y rechazar nuevas mutaciones en una versión compatible; no regresar a un binario que desconoce los vínculos. Preferir corrección hacia adelante.

## Funciones creadas o modificadas

| Función | Ruta | Ubicación | Parámetros | Responsabilidad / retorno |
| --- | --- | --- | --- | --- |
| `CrearNombre` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 98 | archivo, versión, nombre, referencias NOMBRE | Valida nombre/versión y crea descriptor con huella. |
| `NombreEfectivo` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 79 | archivo | Lee descriptor validado o nombre original histórico. |
| `ValoresAlmacenamiento` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 114 | archivo | Copia valores históricos y proyecta solo NOMBRE automático comprobado. |
| `HashReclamacion` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 127 | archivo, huella de solicitud base | Vincula nombre, versión y valores al hash de la reserva corregida. |
| `CrearVinculo` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 132 | archivo, intento, solicitud base hash | Congela nombre y valores junto con firma del intento. |
| `ValidarVinculo` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 142 | archivo, vínculo | Reconstruye huellas y rechaza discrepancias; no modifica el original. |
| `ClonarArchivo` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 91 | archivo | Preserva metadato interno sin incorporarlo al JSON histórico. |
| `MotivoBloqueo` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 173 | vista autorizada | Evalúa elegibilidad conservadora, compatible con detención. |
| `ValidarPropuesto` | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Línea 154 | nombre | PDF, 160 caracteres y restricciones de Windows/legacy, sin normalización. |
| `ConsultarCorreccion` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 15 | contexto, lote, archivo, clave opcional | Consulta coherente, pertenencia, historial y resultado idempotente. |
| `CorregirNombre` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 58 | contexto, vista, solicitud, mapeo, reautorizar | Una transacción: evento, historial y CAS de revisiones; conserva estados/detención. |
| `PrepararCorreccionNombre` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 85 | contexto, vistas, solicitud, mapeo, UTC | Decisión compartida con pruebas: replay, payload y revisión. |
| `HistorialNombreSinInicio` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 41 | conexión, transacción, lote, archivo | Exige ausencia de efecto o cierre probado con diario exacto. |
| `CompletarNombreArchivo` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 135 | conexión, transacción, contexto, recurso, intento opcional | Recupera versión vigente o vínculo del intento y coteja firma de reserva. |
| `VincularNombreReserva` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 168 | conexión, transacción, archivo, intento, solicitud | Inserta vínculo dentro de la reserva y comprueba SolicitudHash. |
| `ValidarEsquemaNombre` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 185 | tablas, columnas, índices, relaciones | Comprueba 2 tablas/14 columnas/12 filas de índices/7 de FK y reglas de conservación. |
| `CompletarNombresConsolidacion` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Línea 158 | contexto SQL, lote, archivos | Completa únicamente recursos marcados para comprobar totales sin excluir originales. |
| `ConsultarCorreccionNombre` | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.CorreccionNombre.vb` | Línea 38 | solicitud tipada | Reautoriza y comprueba disponibilidad física al ofrecer corrección. |
| `CorregirNombreArchivo` | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.CorreccionNombre.vb` | Línea 54 | solicitud tipada | Revalida nombre/proyección, retiene original y aplica una corrección, sin escritor. |
| `Crear` | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCorreccionNombreImportacion.vb` | Línea 8 | HttpContext | Compone autoridad, catálogo, repositorio y staging existentes. |
| `ValidarNombreCorreccion` | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb` | Línea 27 | contexto, configuración, nombre | Valida capacidad/charset y mapeo único de NOMBRE. |
| `ValidarArchivoNombreCorregido` | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb` | Línea 10 | contexto, snapshot, archivo | Revalida valores y TextoLegacy antes de corregir y antes de reservar. |
| `PrepararDatosAlmacenamiento` | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb` | Línea 53 | comando | Prepara datos desde proyección documental congelada. |
| `LeerAlmacenamiento` | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb` | Línea 127 | comando, datos, resultado, SELECT | Contrasta por IDs documento, gabinete, inventario e incorporación con el efectivo. |
| `ValidarDatos` | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb` | Línea 133 | datos de almacenamiento | Exige correspondencia del mapeo físico con los campos proyectados. |
| `CrearCopiaTrabajo` | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb` | Línea 154 | contexto, staging, nombre efectivo | Copia nueva aislada, bytes/hash originales y nombre autorizado; CreateNew evita sobrescritura. |
| `AlmacenarArchivoMedido` | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb` | Línea 32 | lote, archivo, revisión, clave | Conserva preimagen histórica; agrega firma de nombre solo en ruta corregida y valida antes de reserva. |
| `ReservarIntentoDocumental` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Control.vb` | Línea 61 | contexto, reclamación | Serializa bajo mutex lote→raíz→archivo y fija vínculo en la misma transacción. |
| `PersistirPasoDocumentoV2` | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.DocumentoV2.vb` | Línea 100 | comando, vista, documento, resultado, paso, callbacks | Coteja nombre y evidencias de la misma versión del intento. |
| `CopiarVistaRecuperacionV2` | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb` | Línea 80 | vista V2 | Clona metadato privado; la huella añade su representación solo si hay corrección. |
| `ClonarReconciliacion` | `Services/ProduccionDocumental/ImportacionCarpetas/PlanSegmentadoImportacionJson.vb` | Línea 60 | vista | Conserva descriptor interno en esquemas 1/2 sin alterar JSON histórico. |
| `ConsultarCorreccionNombre` | `webservice/WebServiceImportacionCarpetas.asmx.vb` | Línea 106 | DTO de consulta | ASMX POST/JSON con sesión, guard y sobre existentes. |
| `CorregirNombreArchivo` | `webservice/WebServiceImportacionCarpetas.asmx.vb` | Línea 111 | DTO de mutación | Entrada cerrada, sin actor, empresa ni rutas aportadas por cliente. |

En cliente, `consultarNombre`, `enviarCorreccionNombre` y `action` en ImportacionCarpetas.js coordinan solicitudes/revisiones/certeza; `renderNombre` y `change` en ImportacionCarpetasVista.js presentan y recogen el formulario. ImportacionCarpetasApi registra las dos operaciones y mantiene el transporte sin retry. Los adaptadores clásico/V2 y la consolidación consumen `NombreEfectivo`/`ValoresAlmacenamiento` en los puntos existentes.

## Límites y trabajo abierto

Continuación del soporte: [reutilización E2E y alcance ejecutable](doc130-e2e-reutilizacion-20261130.md), con 129 pruebas locales y entrada `--name-profile` en el comando DOC111. No constituye ejecución autenticada ni altera los resultados de producto de este corte.

No se implementan eliminación, reemplazo de bytes, modificación de tipología/índices históricos, admisión de comillas ni el diagnóstico persistente general DOC131. Las correcciones se limitan a un lote sin escritores/incertidumbre, raíz confirmada/PARCIAL con identidad y archivo RECIBIDO/NO_INICIADO sin efectos previos incompatibles. Una clasificación/índice histórico inválido requiere su tratamiento propio; cambiar el nombre no lo sustituye.

Permanece abierta la tarea 5.6 (E2E real N01–N05, instalación y ambiente/cuentas/datos/efectos autorizados) y la 5.10 (gobierno/cierre integral y sincronización de entrega). No archivar ni cerrar DOC130 como aceptado operativamente por los resultados locales.

Huella agregada LF de fuentes verificadas: `b6752a78d0a841755a9dc45322779d4d0bce8c3cb3d7c3499df876c65c9bea25`. DLL aislada: `718c11bb41b974bc1ecd57fb58064e89d3600bc4fa61b3482755a2b1e355f20f`; DLL activa conservada: `578d663c9b1b21fe1dff33dbc672ba4b68e091f0675aeeba1b3ea533b3ff8a0f`.
