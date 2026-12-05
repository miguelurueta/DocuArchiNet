# DOC-132: rendimiento del catálogo de correcciones

Se aisló y corrigió una consulta costosa de MySQL5.1 en la revalidación de esquemas de nombre e índices. Las relaciones se leen ahora en dos consultas acotadas y se componen en memoria, siguiendo el patrón ya utilizado por `LeerMetadatos`. No hay caché ni se eliminan revalidaciones. El almacenamiento histórico de70/5156 no se repite.

Resultado vigente: candidato activo y consulta real PASS en680,1664ms;19.1–19.4 completas,118/120 tareas.17.4 y18.20 permanecen abiertas. El tiempo medido pertenece a una consulta de índices del archivo ya completado, no a un nuevo almacenamiento.

## Medición real sin efectos

Ventana independiente autorizada `81731085057218bf4621c0856da3a4c7`: PASS,13 SELECT, cero HTTP/DDL/efectos, secretos liberados. No leyó documentos de negocio. Comparó ambos caminos sobre el catálogo real y ejecutó los validadores de la DLL activa por reflexión.

| Dominio | JOIN anterior | Dos lecturas acotadas | Equivalencia |
| --- | ---: | ---: | --- |
| Nombre |11112,6666ms |9,1917ms |7 partes de FK iguales; ambos validadores PASS |
| Índices |9930,4373ms |7,2689ms |7 partes de FK iguales; ambos validadores PASS |

Estos tiempos corresponden a las consultas de relaciones. No son tiempos de una importación completa ni demuestran por sí solos que toda la demora histórica de331605ms se deba a este componente. Evidencia local excluida: `.tmp/doc132-meta-probe-817310850572/probe-result.json` y `console-result.json`.

## Cambio y regresión

`MySqlImportacionCarpetasRepository.CorreccionNombre.vb` comparte el lector/compositor con `CorreccionIndices.vb`. Sólo acepta las dos listas constantes de tablas; conserva la identidad esquema/tabla/restricción, ordinales, tipos de columna y partes de claves compuestas. No deduplica metadatos incompatibles ni une identidades NULL. Los validadores originales deciden la compatibilidad. DTO, hashes de negocio, permisos, transacciones, revalidaciones y escritor compartido permanecen iguales.

La base nativa completa pasó mediante el harness DOC110 (2/2). Los casos de composición se derivan del DDL entregado:11 por archivo, incluidos ordinal UInt64, claves/reglas faltantes, duplicados, otro esquema/tabla, NULL, columnas/tablas ausentes, CASCADE y ausencia de alias mutable. Se conservan las pruebas históricas de nombres/índices.146/146 pruebas de protocolo/control pasaron en nueve suites locales; usan dobles, no acreditan una nueva transacción MySQL o recepción E2E.

Compilación completa aislada: cero errores,308 advertencias y misma distribución por código/conteo que la compilación anterior. Hashes SHA256:

| Archivo | Hash |
| --- | --- |
| DLL candidata |`1ecb1c7ea8eeeb80386474c9868befd846979cefc9fa78452d317694897b7969` |
| PDB candidato |`e107f2e537763c5b4186b41fae7f23b3365bc4957b2e3b397acd599c3491d934` |
| DLL activa durante build |`4f0dae2011cedb695396820cca79b0793fc2cd56c0919ef926086db2220c51c9` |
| Escritor protegido |`54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb` |

Logs/build excluidos en `.tmp/doc132-performance-20261204/`. El candidato no exige DDL; su reversión consiste en restaurar el par DLL/PDB respaldado, conservando ACL y comprobando hashes.

## Preparación y límites

19.1–19.3 completas;117/120 tareas.19.4 requiere activación concreta con cuatro respaldos, ACL y ausencia de solicitudes activas, seguida de una ventana nueva autorizada: cuenta141/empresa2, una sesión, una consulta de índices sobre70/5156, controles SELECT antes/después, cero correcciones/recepciones/almacenamientos/creaciones. Se reutilizan el driver y los controles E2E existentes. Primer fallo detiene; sin retry. El protocolo local acredita que se exige permiso de lectura y conserva versiones/valor/capacidad/estado, no acredita todavía el resultado real.

17.4 sigue abierta: necesita dos archivos nuevos en un lote propio y pérdida controlada del acuse interno V2 después de persistir RETORNO_OBSERVADO, sin escritor vivo. El conductor DOC118 disponible es un protocolo local con puertos externos; el inyector de pérdida al cliente deja el archivo confirmado y no produce el estado INCIERTO requerido. Ninguno se presenta como prueba real lista o ejecutada. No se simulará ese estado mediante DML ni se reutilizarán ventanas consumidas.18.20 permanece abierta para aceptación y límites finales; no cerrar/archivar DOC-132 con estos pendientes.

## Activación y lectura real

Código fijado a `c92ebd09e7b3ed604aebfbdd5ee22ca570109a65`, carpeta principal limpia. Activación local terminada el2026-12-04T14:04:17.335Z: DLL/PDB candidatos del cuadro anterior, cuatro respaldos verificados, ACL conservadas y ruta física IIS comprobada. La primera comprobación previa no reemplazó archivos: `appcmd list requests` devuelve código1 y XML vacío cuando no hay solicitudes. Se ajustó la guardia para aceptar exclusivamente ese XML vacío con código0/1; cualquier solicitud o lectura no interpretable sigue impidiendo activar. No hubo sesión autenticada ni claim de activación antes de resolver esa comprobación.

Ventana nueva autorizada `ac2a7447f9eea7f3155e1f531edf41ba`, finalizada2026-12-04T14:06:13.945Z:

| Comprobación | Resultado |
| --- | --- |
| Estado |PASS; primer fallo no ocurrido, sin retry |
| Ambiente/cuenta |IIS local, cuenta141/empresa2 |
| Recurso |lote70/archivo5156 existente; no se produjo otro recurso |
| Consulta medida |un `ConsultarCorreccionIndices`, **680,1664ms** de extremo a extremo en el driver |
| Presupuesto consumido |244HTTP,13SELECT, una sesión de aplicación |
| Versiones |índices1/nombre1 |
| Datos |valor histórico y efectivo de551, capacidad y nombres esperados comprobados |
| Sin cambios |proyecciones SELECT de original/detención/correcciones/intentos/vínculos idénticas antes/después |
| Nuevos efectos de negocio |cero correcciones/almacenamientos/recepciones/creaciones |
| Liberación |secretos liberados; sesión y navegador cerrados |

Se reutilizaron `openSession`, driver DOC111 en modo lectura, controles SELECT existentes y el nuevo subrecorrido `measureStoredIndicesRead`; no se creó un runner de producto alternativo. `requests:1` se refiere a la única consulta de índices; el total244HTTP incluye navegación/autenticación/carga del módulo. La DLL activa fue verificada por hash antes y después. Evidencia excluida: `.tmp/doc132-performance-20261204/activation-performance/deployment.json` y `.tmp/doc132-perf-read-ac2a7447f9ee/console-result.json`.

Esta lectura completa19.4 y acredita el funcionamiento activo de la mejora. La comparación SQL anterior aisló el costo de los JOIN; no se presenta la diferencia respecto a las consultas históricas de31/52s como benchmark idéntico porque entonces el archivo tenía otro estado. Tampoco se midió un ALMACENAR nuevo: los331605ms históricos permanecen como dato observado, sin atribución íntegra ni promesa de duración final. No repetir esta ventana consumida, ni corrección/almacenamiento de70/5156.

Validación documental final: OpenSpec estricto PASS, refinement15/15 PASS sin sync/bootstrap y diff sin errores de espacios.118/120 tareas; no se marca aceptación final ni se archiva el cambio. El registro posterior a c92ebd09 sólo actualiza esta evidencia, tareas y runbook; no recompila ni cambia el candidato validado.
