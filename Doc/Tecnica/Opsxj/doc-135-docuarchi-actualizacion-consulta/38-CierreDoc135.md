# DOC-135 — Cierre del alcance probado

Fecha: 2026-12-21. Estado: CIERRE TECNICO/DOCUMENTAL LOCAL APROBADO POR EL USUARIO; archivo OpenSpec y evidencia final ligados al commit de entrega. No es un nuevo despliegue ni cierre de Jira.

## Decision de alcance

El usuario pidio terminar el DOC. Se le presento el informe 35 y se pregunto: «Aceptas cerrar el alcance probado y trasladar esas siete verificaciones a seguimiento, dejando explicito que no estan ejecutadas?». Respondio «continua». Se ejecuta esa decision: 126 tareas acreditadas permanecen completas y las siete verificaciones integrales originales pasan al informe 37 sin una marca falsa de implementacion/prueba. Las 38 tareas SII permanecen aplazadas en el informe 36. Rendimiento aceptado y cache nueva retirada conservan sus decisiones previas.

## Entrega acreditada

- Consulta segura/paginada, sugerencias controladas por campo, contexto vigente y errores publicos; read handler localizado y diagnostico privado; presentacion de fechas y filtros aplicados.
- Interfaz responsive, detalle/Versiones en los niveles acreditados, panel de busqueda colapsable, altura/alineacion de resultados, ruta del generador TIF y toda la superficie del toggle lateral.
- Integracion nueva: 1599 comprobaciones / 23 casos PASS en IIS Express y MySQL reales del laboratorio, con identidades/filas sinteticas. Conjuntos hasta 5001, orden/nulos/empates, DBT, cursores, compatibilidad antigua 5000, catalogo de errores y correlacion privada/publica.
- Regresion nueva: 125 pruebas de interfaz/Chromium y siete del runner PASS, sin fallos/omisiones. Compilacion privada: 1474 comprobaciones Gabinetes, incluidas 229 de diagnostico GAB, y 175 SII de componentes PASS. Dos pruebas de build/paquete PASS, payload de 209 archivos.
- Evidencia de operaciones y QA autenticada anteriores conservada por fecha/SHA/alcance en informes 05/06; no se presenta como una nueva corrida integral.
- OpenSpec estricto y auditoria de trazabilidad 15/15. Se conservan las validaciones y sus resultados reales; solo se adapta el manifiesto al alcance aceptado. No se modifica el validador para permitir un falso PASS.

El empaquetador vincula la evidencia compilada y candidato al SHA vigente y sus huellas; punteros privados .tmp/doc135-implementation/latest-evidence.json y latest-candidate.json. La validacion final posterior al commit renueva esa vinculacion. Los logs/resultados privados quedan excluidos de Git y del payload.

## Limites aceptados y seguimiento

El informe 37 conserva 7.3/7.4/9.2/9.3/14.16/14.17/16.18 con sus criterios integrales originales: los subconjuntos previamente hechos conservan su evidencia y los faltantes NO EJECUTADO/PARCIAL. No hay certificacion de todos los consumidores, E2E autenticada integral, nuevos estados persistidos de Versiones, ni piloto/rollback productivo. Se retiran como condiciones del cierre actual por la decision del usuario, no por haberlos ejecutado.

El informe 36 conserva la recuperacion futura SII: este cierre no implementa reanudacion integral ni reintenta efectos inciertos. Los huecos de diagnostico secundarios identificados en la revision no se corrigen silenciosamente. SII instalado, ClassAlmacenamiento, Web.config, DLL instalada, Scoop original y tabla compartida conservan sus huellas.

El paquete requiere una instalacion compatible y una publicacion expresamente autorizada. No ejecutar otro import SII o DDL para cerrar este DOC. Publicacion remota, merge/PR, cierre de Jira y sincronizacion de Git no se dan por realizados; su estado se informa por separado.
