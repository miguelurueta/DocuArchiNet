# DOC-135 — Matriz de validacion y aceptacion

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Niveles y estado

U: comportamiento compilado y JavaScript; I: ASMX/base reales; R: regresion transversal; E: navegador real; P: carga; B: build/paquete. Cada RQ tiene un caso positivo y al menos uno negativo en spec.md. Estado inicial del producto: NO EJECUTADO; no existe candidato implementado. Solo baseline de cuatro contratos y reproducciones sinteticas acreditadas en 05.

## Integracion y regresion

| Area | Datos/casos | Asercion obligatoria |
| --- | --- | --- |
| Autorizacion | A permitido/B denegado, dos usuarios/grupos/pestanas, tabla/conexion manipuladas | Mismo origen autorizado listado/autocomplete; cero lectura/mutacion ajena y cero SQL sobre destino inyectado |
| SQL | OR y DBT 0/1 y fuera de filtro, apostrofes, intentos de inyeccion, %, _, Unicode | Parametros reales; DBT global; identificadores permitidos |
| Tipos | Texto con ceros, INT/DATE/DATETIME, nulos, extremos aislados e invertidos | Semantica explicita e inclusiva sin conversion accidental |
| Paginas | 0/1/50/51/5000/5001, duplicados de orden, NULL y ambas direcciones | Maximo 100 filas publicas; IDs sin repeticion/omision con dataset estable |
| Cursores | Manipulado/vencido, otro usuario/gabinete/filtro/orden/tamano | Rechazo seguro y reinicio sin ejecutar SQL no autorizado |
| UI | A/B, orden invertido, cerrar/reabrir, error/finally tardios, Enter/postback | Solo contexto vigente modifica estado; una accion por interaccion |
| Acciones | Seleccion tras cambios, cancelar/doble clic, 1/N y fallo parcial | Solo IDs autorizados; cero mutaciones en consultas/cancelar |
| Exportacion | Pagina/filtrados, limites de hoja, tipos, formulas, permiso/cuota/error | XLSX verificable, alcance correcto, memoria acotada, sin truncamiento oculto |
| Compartidos | Lista completa de consumidores y cargas dinamicas | API/defaults/envueltos anteriores y funciones vecinas conservados |

## E2E de interfaz

| ID | Recorrido | Decisiones | Aserciones de aceptacion | Estado |
| --- | --- | --- | --- | --- |
| E01 | Navegacion normal y permisos de gabinetes | D-01, D-10 | Abrir desde menu; A permitido/B denegado, sesion expirada; eludir UI no amplía acceso. | BLOQUEADO B-01 |
| E02 | General con resultados y vacio | D-02, D-03, D-11 | Contiene/Exacto/Prefijo visibles, apostrofes/acento/%/_, vacio y error se distinguen; no DBT fuera de filtro. | BLOQUEADO B-01 |
| E03 | Avanzada y restaurar | D-03 | Texto, entero, fechas, solo-desde/solo-hasta/ambos, invalido y restablecer controles. | BLOQUEADO B-01 |
| E04 | Autocomplete 1/3/10 reaperturas | D-06 | Escritura rapida, borrar, seleccionar, cerrar; una suscripcion, limites y ausencia de respuesta antigua. | BLOQUEADO B-01 |
| E05 | Carrera A→B y cerrar/reabrir | D-05 | Retrasar respuesta real del endpoint en laboratorio; A no pinta en B ni modal nuevo. | BLOQUEADO B-01 |
| E06 | Orden invertido y error tardio | D-05, D-11 | Ultima consulta gana; finally viejo no oculta spinner nuevo ni muestra error antiguo. | BLOQUEADO B-01 |
| E07 | Paginacion completa de conjunto estable | D-04 | 0/1/50/51/5000/5001 coincidencias, primer/intermedio/ultimo, ID unico y sin omisiones. | BLOQUEADO B-01 |
| E08 | Orden, nulos y cursor | D-04 | Asc/desc, empates, NULL, tamano, vencimiento y reuso ajeno; reinicio de contexto. | BLOQUEADO B-01 |
| E09 | Seleccion y acciones antiguas | D-05, D-07 | Cambio de pagina/filtro/gabinete limpia; handler conservado no dispara ninguna accion. | BLOQUEADO B-01 |
| E10 | Visor, versiones y detalle | D-08 | Documento/gabinete correcto antes/despues de paginar; iframe/URL y ausencia de ReferenceError. | BLOQUEADO B-01 |
| E11 | Indexacion individual/lote en fixtures | D-07 | Confirmar/cancelar/doble clic, denegado/fallo parcial; valores y auditoria esperados por ID. | BLOQUEADO B-01 |
| E12 | Eliminacion individual/lote en fixtures | D-07 | Confirmar/cancelar/doble clic/ID ajeno/fallo parcial; cero efectos extra y controles SELECT. | BLOQUEADO B-01 |
| E13 | Exportacion de pagina y filtrados | D-09 | Descargar y leer XLSX; alcance, columnas, tipos, filas, partes y error/permiso. | BLOQUEADO B-01 |
| E14 | HTML y ciclo de vida | D-10 | Enter, postback parcial, resize, foco, modales y fallo externo; consola/red y spinner. | BLOQUEADO B-01 |
| E15 | Red, timeout y sesion | D-11 | Fallos controlados del backend/red, cancelacion y reintento permitido, sin mensajes sensibles ni solicitudes mutantes. | BLOQUEADO B-01 |
| E16 | Regresion de consumidores afectados | D-10, D-13 | Workflow/Radicacion/Produccion/Migracion/Publico y cada pagina afectada por helper modificado. | BLOQUEADO B-01 |

E11/E12 solo sobre fixtures descartables autorizadas, con estado/documentos/auditoria antes y despues, sin usar datos productivos. Navegacion/setup se controla por separado. Para consultas, cero cambios de negocio; telemetria tecnica autorizada se distingue de mutaciones de documentos. La expectativa de red se instrumenta sin guardar cookies, tokens ni respuestas completas con datos personales. Las carreras pueden inducirse en laboratorio retrasando respuestas del recorrido real, sin reemplazar el endpoint final por un DTO falso.

## Escala y presupuestos

P-01: 4,5 millones de filas sinteticas/anonimizadas con anchura, collation, distribucion y selectividad representativas; varias coincidencias por columna y terminos frecuentes/raros/inexistentes. Comparar igualdad, prefijo, subcadena y rangos, primeras/paginas profundas, exportacion y autocomplete. Registrar servidor, version/motor/indices/planes, recursos, red y SHA candidato. No usar EXPLAIN ANALYZE si el objetivo no lo soporta.

P-02: perfil propuesto para acordar antes de ejecutar: 1/5/10 sesiones, escalones de 5 minutos tras calentamiento y peticiones simultaneas de la misma sesion. Limite de seguridad inicial: detener al superar 1% de errores inesperados en una ventana de un minuto o limites de recursos definidos para el ambiente. La prueba no se ejecuta sin capacidad/ventana autorizadas.

P-03: propuesta de objetivos, sin aprobacion operativa implicita: p95 de pagina <= 2 s para criterios indexables, autocomplete <= 1 s y primera consulta Contiene <= 5 s; tasa de errores inesperados < 1%, cero violaciones de autorizacion y ningun empeoramiento funcional. SQL de abandono propuesto 10 s y cliente 15 s; estos no son SLO. Antes de carga, ratificar o sustituir objetivos por perfil, incluir bytes/respuesta, memoria IIS/DB, conexiones y presupuesto de exportacion. Sin esa ratificacion B-02 no se resuelve ni se declara PASS por elegir limites despues de observar tiempos.

P-04: medir p50/p95, throughput, errores, filas devueltas/examinadas cuando sea observable, bytes, conexiones, CPU/memoria y tiempos de espera/SQL/serializacion/render. Separar cache fria/caliente cuando aplique. Ninguna regresion de pagina o subcadena queda escondida por promediar modos distintos. Si la subcadena no cumple, registrar FAIL y resolver por arquitectura/indice compatible antes de cerrar; paginar por si solo no resuelve su coste.

## Bloqueos operativos

| ID | Alcance bloqueado | Insumo concreto para resolverlo |
| --- | --- | --- |
| B-01 | I mutante, E01..E16 y QA autenticada | URL/alias ambiente, candidato desplegado, cuentas con permisos diferenciados, gabinetes y fixtures autorizados, ventana y limpieza |
| B-02 | Certificar rendimiento y exportacion grande | Metadatos/planes destino, dataset representativo >=4,5 millones, recursos/cuotas, presupuesto numerico aprobado y perfil/concurrencia/ventana |
| B-03 | DDL, publicacion compartida y piloto | Destino y alcance autorizados, paquete/hashes, scripts revisados y reversa |

Estos bloqueos no son marcadores vacios de diseño: son las condiciones observables para ejecutar operaciones externas. La aprobacion del refinamiento no los elimina. Mantener resultados por candidato/fecha; ningun caso BLOQUEADO/NO EJECUTADO se transforma en aprobado por documentarlo.
