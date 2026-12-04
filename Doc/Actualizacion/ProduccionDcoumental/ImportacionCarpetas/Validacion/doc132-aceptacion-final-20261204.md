# DOC-132: aceptación final y límites de la entrega

La ventana4241d47b9bb5f9028b0f9345ce17d008 terminó PASS el2026-12-04T17:21:55.525Z sobre78730b7f670be20a563b0a61c42a13fedd22c1bd. Acredita17.4 con recepción de B mientras A conserva incertidumbre persistida después de un único escritor. La aceptación de índices18.19 se conserva en la cadena independiente70/5156; este informe completa su trazabilidad y límites18.20. Los resultados STOPPED anteriores permanecen históricos, sin convertirlos en PASS ni repetir sus concesiones.

## Resultado real de recepción independiente17.4

| Dato | Resultado |
| --- | --- |
| Ambiente/cuenta | IIS local, cuenta141/empresa2/nivel7; perfil35/publicación56 |
| Recursos existentes reutilizados | plan126/lote71/raíz94; A5157 y B5158 |
| Efecto documental único de A | documento5921/inventario27324/intento8020 |
| Estado A/lote retenido | A RECIBIDO/INCIERTO, intento8020 INCIERTO activo sin fin; lote PENDIENTE_VERIFICACION |
| Estado B final | RECIBIDO/NO_INICIADO, sin intento de almacenamiento |
| Efectos de la ventana | cero planes/lotes/expedientes nuevos, una invocación de almacenamiento/un documento, una recepción B; cero correcciones/recuperaciones/recepción repetida A |
| Presupuesto |252HTTP/119SELECT/una sesión; stopped=false/firstCode=null; sin retry |
| Salida |runtimeRestored=true/secretsReleased=true; autorización CONSUMED_PASS |

Se autorizó en respuesta directa al alcance propuesto; la consola privada sólo recibió credenciales en memoria y las liberó al cerrar. La cuenta de control realizó exclusivamente SELECT. Se reutilizaron spec/driver DOC111, controles físicos DOC111/117, conteos/publicación DOC114 y guardián existente. Ninguna ventana anterior se rearmó.

El preflight acreditó propietario/configuración/orígenes/hash/bytes/estados, expediente confirmado, ausencia de ALMACENAR/correcciones/efectos previos y B pendiente antes de activar. Se revalidó antes del único escritor. La ruta sin corrección de índices superó la reserva corregida, llegó al escritor y produjo un retorno duradero; no volvió a presentarse el rechazo previo CAPACIDAD_NO_DISPONIBLE de dcf1f5de1a76.

El verificador físico original devolvió true una vez; el binding temporal retuvo esa confirmación una vez. El checkpoint V2 normal registró resultado INCIERTO y lote PENDIENTE_VERIFICACION. SQL comprobó el evento OBSERVAR_RETORNO_DOCUMENTAL por lote/archivo/intento/actor y el resultado incierto único, además de IDs del documento/inventario. El marker probó callbacks1/verificada=true/retenidas1/cerrado=true/ocupado=false. No se perdió OBSERVAR ni se modificaron el predicado de escritor vivo o el SQL para fabricar ese estado.

Antes de B se verificaron físicamente documento/inventario/índices/clasificación/empresa/usuario/tipología/formato/relaciones/unicidad por IDs, con nombre técnico225-DOC132-7000000001-MODELOPRUEBA.pdf y título documental7000000001. Después de recibir B, A/intento/eventos/retorno/raíz/original/índices quedaron iguales y no apareció otro ALMACENAR ni recuperación. Configuración/publicación y conteos de planes/lotes/expedientes permanecieron iguales; documentos aumentaron exactamente uno.

La incertidumbre de A es deliberada y queda conservada como recurso del ensayo. PASS acredita la independencia y la ausencia de repetición; no significa que A haya pasado a COMPLETADO ni autoriza recuperarlo automáticamente.

## Runtime y evidencia

| Componente | SHA256 / estado |
| --- | --- |
| DLL temporal durante la ventana |`a35532242741c7218c696abf209b69a3452cfce00961885ba30c4e0c8c94e909` |
| DLL definitiva restaurada |`9c265b51a2dc2b5dd9d1ec929904b147eafffe07c59932568f434fddcb872bb9` |
| PDB definitivo intacto |`912a1a3df371f777191f59f7dc1c94426762a2b91a80af0534ccb7bc2049b5cf` |
| Escritor protegido intacto |`54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb` |
| Restauración |diario RESTORED/restored=true; dos respaldos DLL cotejados, permisos conservados |

Revisión técnica posterior local PASS a17:23:23.882Z: coincidencia de ambos resultados/recursos/conteos/presupuesto/marker, DLL/PDB/escritor y respaldos; HEAD/fuente limpia del recorrido. No añadió HTTP ni consultas operativas. Evidencia privada excluida en `.tmp/doc132-reception-4241d47b9bb5/`: console-result.json, e2e-result.json, runtime-lease.json, technical-review.json y references.ndjson. Marker cerrado en App_Data; no incorporar datos de ejecución ni secretos a Git. La revisión selló SHA256 de los tres resultados/diarios.

## Trazabilidad de RQ-11 para18.20

Los casos nativos ejecutan modelos/proyectores/servicio/CAS/JSON/almacenamiento V1/V2 y staging reales con dobles de catálogo/persistencia/escritor. Chromium usa transporte controlado. Sólo las filas identificadas como reales acreditan integración IIS/MySQL/gabinete; no se atribuye esa cobertura al resto.

| Escenario RQ-11 | Evidencia y alcance |
| --- | --- |
| Revalidación de esquema MySQL5.1 sin caché |ImportacionCarpetasCorreccionNombreSchemaTests y validadores nativos: DDL/11composiciones/9incompatibles. Esquema real bf3335490cf4 PASS7SELECT; medición real817310850572 y lectura ac2a7447f9ee PASS. [Rendimiento y límites](doc132-rendimiento-metadatos-20261204.md) |
| Elegibilidad acreditada y consulta sin efectos |Nativo combined_service_confirmation_keeps_pdf_and_does_not_store; consulta real680ms de70/5156 con controles antes/después iguales. Su estado completado se reconoce como inelegible para otra modificación |
| Índices editables acotados por servidor |Nativos duplicate_foreign_deferred_or_nontext_reference_rejected y catalog_filters_physical_protected_provider_and_changed_capacity; columnas547/551 y proyección MODELO comprobadas en la ventana real de índices |
| Autoridad e historia insuficientes |Nativo started_or_unknown_history_and_foreign_context_rejected; guardas de recepción/recursos actuales. No se ejecutó otra cuenta ni otra carrera real en estas ventanas |
| Nombre válido y otro índice incompatible |Caracterización model_index_551_with_apostrophe_rejects_rename_without_mutation conservada; no se recalcula MODELO desde el nombre. [Caso y límite DOC130](doc132-indices-implementacion-local-20261203.md) |
| Confirmación conjunta sin bloqueo circular |Nativo combined_service_confirmation_keeps_pdf_and_does_not_store y Chromium confirma nombre/campo juntos; corrección conjunta real70/5156 y control físico PASS de5920/27323 |
| Validación de valor sin normalización |Nativo proposal_enforces_field_capacity_legacy_text_and_previous_value más catálogo físico/capacidad. Se conservan español representable y rechazos explícitos; no se garantiza cualquier Unicode en columnas latin1 |
| Versionado y CAS de la propuesta |Nativos canonical_request_hash_orders_changes_but_keeps_values, descriptor_rejects_tampering_and_other_history y decision_cas_one_winner_and_exact_ack_after_later_effect. Vínculo/versiones reales del intento8017 verificados por SELECT |
| Acuse de corrección perdido |CAS/replay nativo y Chromium mantienen solicitud/clave y consulta previa, sin reenvío automático. La pérdida de corrección no se provocó como nuevo fallo de red real |
| Fuentes históricas y nombres independientes |Nativos model_projection_keeps_original_name_and_historical_values y combined_projection_keeps_doc130_hash_and_automatic_name; nombre original/técnico/listado, índices y metadatos reales70/5156 verificados por IDs |
| Reserva y huellas compatibles |Nativos no_indices_preserves_previous_hash_and_projection y dos casos nuevos de reserva/presencia unilateral; reproducción ArgumentNullException antes de corregir. Reserva real sin corrección71/5157 llegó al intento8020 y al retorno duradero en esta ventana |
| Primer almacenamiento y recuperación V1/V2 |Nativos bound_projection_is_immutable_in_command_and_recovery_copy, v1_storage_uses_corrected_index_once_and_preserves_historical_pdf, v2_storage_and_staging_bind_corrected_values_without_legacy_fallback y v2_recovery_uses_bound_index_even_with_lost_ack_without_writer. Primer almacenamiento corregido real8017 único; no se ejecutó recuperación real nueva70/71 |
| Esquema nuevo y rollback compatible |Validadores nativos sobre DDL/estados incompatibles y guardas de evidencia. Rollback operativo ensayado con dos respaldos/guardián y restaurado de verdad en17.4. No se retiraron tablas reales ni lectores de correcciones existentes |
| Interfaz y aceptación separadas |Chromium en tests/doc130-correccion-nombre.test.cjs:15 casos, incluidos1021 archivos lógicos/filtros/foco/error/borrador/consulta incierta. Caché coherente revisada. Integración real por cadena70/5156 y17.4 separada; no se hizo una nueva carga real de1021 archivos |

[Acta de integración de índices18.19](doc132-indices-validacion-final-20261204.md), [implementación y pruebas locales](doc132-indices-implementacion-local-20261203.md), [reserva null y caracterización19casos](doc132-reserva-sin-correccion-20261204.md) y [preparación17.4/94regresiones](doc132-continuacion71-preparada-20261204.md) conservan comandos, hashes y límites históricos. No se reejecutaron suites sin cambios de producto para reemplazar esas evidencias.

## Límites conservados y entrega

- La pérdida de confirmación de17.4 es un fallo controlado del binding de laboratorio; no una corrupción física ni una caída de red real. El producto definitivo no incluye ese helper, targets ni flags HTTP.
- La historia SQL/IDs de70/5156 está comprobada. Sus controles no certifican apertura de la historia en UI, cursor API, reapertura ni igualdad de todos los campos mutables del perfil; no se cambian sus indicadores false.
- Los331,6s del almacenamiento anterior son una observación histórica pendiente de caracterización de rendimiento total. Se acreditó mejora de consulta de metadatos, sin presentar esta ventana como benchmark global ni ampliar otra vez el timeout.
- No se prometen cero regresiones fuera de las suites/casos descritos, compatibilidad con todos los gabinetes ni despliegue en servidores remotos. Lote68 no se utilizó para efectos nuevos. No repetir escritor/correcciones/productores70/5156 o71/5157.
- Las tablas RA de corrección/vínculo y sus lectores deben conservarse mientras existan marcas/intentos pendientes; restaurar DLL no equivale a borrar evidencia o deshacer un documento.

17.4 queda acreditada.18.20 entrega esta matriz/aceptación acotada. OpenSpec estricto PASS y refinement15/15 PASS en el cierre documental;120/120 tareas implementadas/verificadas con los límites anteriores. La entrega se registra y sincroniza desde la carpeta principal en feature/DOC-132; la comprobación final de HEAD/remoto se comunica con el resultado. No se archiva OpenSpec ni se cambia Jira por este informe.
