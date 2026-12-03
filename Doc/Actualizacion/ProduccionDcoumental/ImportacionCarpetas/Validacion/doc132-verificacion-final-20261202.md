# DOC132 — Verificación final de implementación

Revisión `openspec-verify-change` del cambio `doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension`, esquema spec-driven. Se contrastaron propuesta, diseño, ocho requisitos,38 escenarios y45 tareas con código y evidencia. Resultado:45/45 tareas, ocho requisitos implementados; sin hallazgos críticos de implementación. La ejecución se desarrolló en la carpeta principal del repositorio.

## Cobertura y coherencia

| Requisito | Implementación y comprobación |
|---|---|
| RQ-01, configuración opcional | Modelo, validador y editor; JSON histórico omitido cuando falta configuración; ensayo/persistencia y cliente/Chromium119/119. |
| RQ-02, composición original | `ResolvedorNombreListadoDocumental.Resolver`;25 casos de contrato, posiciones originales, literalidad, vacíos, extensión y errores sin escritura. |
| RQ-03, objetivo sellado | Preparación clásica/segmentada, huella y evento por archivo; `CrearObjetivoArchivoInventario` conserva fecha original; relectura focal y manipulación/identidad ajena rechazadas. |
| RQ-04, destinos independientes | Escritor compartido idéntico; corrección DOC130 conserva nombre técnico/índice y el original sigue definiendo79-CLIENTE. Lectura física real por IDs y original/historial conservados. |
| RQ-05, asignación durable | Intención RA, UPDATE DA condicional de una columna, comprobación y resultado RA; pruebas transaccionales/charset y título real verificado en RA/DA. Sin transacción distribuida implícita. |
| RQ-06, recuperación | Retorno/checkpoint V1 atómicos y diario V2; interrupciones locales sin segundo escritor. ALMACENAR y reconciliación confirmados sobre67/4133, con checkpoint estable; comprobación posterior de un intento único. |
| RQ-07, capacidad/origen | Preflight de identidad física, tabla base InnoDB, longitud/charset y autoridad; calificación SELECT y producto usan sus conexiones respectivas. Sin DDL o SQL de control de escritura. |
| RQ-08, compatibilidad | Base y caracterización preservadas; nativa2/2, cliente119/119, consumidores/streaming3/3 y149 protocolos compartidos PASS. Build net461 PASS. Fallos previos conservados con reproducciones y correcciones. |

Los cambios siguen los patrones de modelos/servicios/repositorios, CLI y spec DOC111 existentes. No se añadió otro escritor ni un endpoint de renombrado libre. El vínculo DOC130 conserva su JSON/huella interna; la reserva y relectura validan la envoltura DOC132 y su objetivo durable. La corrección del alias E2E refleja el creador existente: alias=código, tema=nombre, ambas igualdades exactas.

## Evidencia real final

Un único documento creado sobre lote67/raíz90/archivo4133. La ventana cb04e7866b69 conserva STOPPED por una expectativa de alias errónea después de acreditar almacenamiento CONFIRMADO y reconciliación sin cambios. La ventana4bb3556724aee175445d2a5290f99d43 terminó PASS de solo lectura y reapertura sobref6f4845df13817211579444929d8fa3aa9894776:342HTTP/58SELECT/una sesión, exit0 y secretos liberados. Documento19274/inventario27314; título79-CLIENTE, índice/nombre técnico corregido y original comprobados. Conteos3 planes/1 lote/42 expedientes/3226 documentos inalterados durante la lectura; POSTFLIGHT y SOURCE_POSTFLIGHT COMPLETE.

Se acepta la integración por cadena explícita de ventanas sobre los mismos IDs. No se presenta como una única corrida completa sin fallos ni se reemplazan los sobres históricos por PASS. No hubo segundo almacenamiento, nuevas correcciones o eliminación de evidencia para completar la comprobación.

## Límites de la verificación

- No se provocó una caída abrupta real de IIS entre RA/DA. Esos cortes se probaron con el código VB real y dobles transaccionales, incluido V1; la recuperación real observada retuvo la entrega de un resultado confirmado al consumidor.
- Listado/radicación/apertura/descarga tienen pruebas locales sobre sus fuentes reales con dobles de infraestructura. La ejecución real comprobó las relaciones físicas, el título RA/DA y la consulta/reapertura; no supone que cada ruta de consumidor haya tenido una E2E independiente.
- La revisión técnica asistida comprueba los resultados automatizados y los invariantes. No atribuye al usuario una aceptación visual manual del editor instalado.

[Acta detallada, estados originales y alcance de cada ventana](doc132-ventana-autorizada-20261202.md#resultado-final-revisado-pass-de-lectura-y-reapertura). Datos, staging y secretos permanecen fuera de Git. DLL activa6393095fd641480622cd8474c490245f18feebac6ec54e13a92cc33aa9f71712. Escritor SHA25677d96def65f27c95817524dc2be25e2a0bcaf3e3a3035ff0be3828e818347a8c.
