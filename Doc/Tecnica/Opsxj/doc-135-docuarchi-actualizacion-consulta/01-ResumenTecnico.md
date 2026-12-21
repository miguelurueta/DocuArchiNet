# DOC-135 — Resumen tecnico

> Estado vigente 2026-12-21: cierre local del alcance probado aceptado por el usuario; [38-CierreDoc135.md](38-CierreDoc135.md). Las siete verificaciones integrales no ejecutadas se conservan en [37](37-VerificacionesFueraDelCierre.md) y la recuperacion SII aplazada en [36](36-RecuperacionSiiAplazada.md). Los cortes historicos no acreditan una nueva E2E integral, piloto/retorno productivo o despliegue.

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Objetivo

Corregir consulta/navegacion de Gabinetes para gran volumen con SQL seguro, paginas acotadas y contexto coherente. Existe implementacion local compilable con pruebas de componentes; no se ha aceptado ni desplegado el candidato.

## Alcance y compatibilidad

D-01..D-14 incluyen consulta, autocomplete, seleccion/acciones, detalle y exportacion, con fronteras en Modelo/DTOs/Services/Infrastructure y endpoints aditivos. Se conserva el contrato ASMX anterior y los helpers compartidos. Inventario exacto en design.md. Mantener ID, DBT, ESTADO_FIRMA_DIGITAL, campos visibles/ocultos y permisos por gabinete. Sin modificar almacenamiento, reglas de documentos, motor o plataforma global.

## Evidencia de exploracion

SQL OR/DBT y concatenacion confirmados en codigo; tres inicializaciones producen tres solicitudes simuladas; A puede pintar en B y una respuesta vieja ganar a la nueva; detalle aislado carece de dependencia. Conexiones de listado y autocomplete siguen recorridos DA/RA diferentes en codigo, sin comprobar destinos efectivos distintos. Tabla local: MySQL 5.1.37/InnoDB y unas 2306 filas estimadas, sin representatividad de escala. Diagnosticos versionados en Doc/Diagnostico/DocuArchi/Prompt/.

## Estado de entrega

Refinamiento tecnico aprobado y trazable: 14 decisiones, 14 requisitos, 38 tareas y 16 recorridos E2E. La continuacion del 2026-12-15 revisa la implementacion local previamente existente sin descartarla. Se completan solo tareas con comprobacion local concreta; las que exigen ASMX/MySQL, navegador real, escala o piloto permanecen abiertas. El estado vigente se consulta en tasks.md.

Las fuentes estan distribuidas entre GabineteQueryDefinition/GabineteQueryDtos, GabineteQueryService, GabineteQueryAuthorizationAdapter, GabineteQuerySqlBuilder, GabineteQueryCursorProtector y GabineteQueryRepository. GabineteExportService y GabineteExportWriter generan archivos completos en segundo plano; GabineteQueryExportHandler revalida la descarga. Los cuatro modulos consulta-gabinete-*.js controlan estado, transporte, tabla y detalle; WebFormDaPrincipal.js y JSOptionConsultaGabinete.js los integran.

La suite local incluye 34 pruebas Node: 28 de interfaz/estado, cuatro contratos compartidos, un ejecutor compilado y una verificacion del paquete. El ejecutor contiene 124 aserciones C# sobre la DLL VB de producto. El build usa salida e intermediarios aislados en .tmp; la evidencia registra SHA base, hashes de fuentes/assets/pruebas antes y despues y hashes de DLL/ejecutor/dependencias. Comando y limites en [05-PruebasEvidencia.md](05-PruebasEvidencia.md).

Esta continuacion corrige tres defectos reproducidos: exportacion filtrada sin IdGabinete, rango DATETIME que rechazaba una hora del mismo dia superior y sugerencias que comparaban una hora ausente del texto mostrado. Se conserva la firma Integer del constructor SQL obsoleto. No se modifican las conexiones globales ni las bibliotecas compartidas de tabla/transporte.

La segunda continuacion corrige la indexacion: captura seleccion inmutable antes de confirmar, usa el ID efectivamente seleccionado, impide reutilizar una lease terminada y descarta respuestas de otro contexto antes de modificar la tabla. El estado de filas se sincroniza con los campos actualizados para que detalle/exportacion no conserven valores anteriores. Los errores de lote identifican el ID y el reintento no repite exitos desmarcados. Un callback onSort de tabla antigua tampoco inicia consultas.

Se prepara un paquete local de actualizacion mediante tools/e2e/scripts/package-doc135-consulta-gabinete.cjs: diez entradas Compile y 17 Content comprobadas una sola vez; DLL/dependencias y assets con hashes, sin configuracion local, pruebas o evidencia privada en el payload. Requiere una instalacion compatible existente; no es un sitio completo ni acredita despliegue. Puntero privado .tmp/doc135-implementation/latest-candidate.json.

Integracion ASMX/MySQL, E01..E16, rendimiento a 4,5 millones y piloto siguen pendientes. B-01..B-03 conservan su alcance; no se ejecutaron HTTP, SQL, DDL, login ni despliegue. HEAD base local: c5362ff962a03a81c5f179204ab1d21547aceb3f; el arbol de trabajo incluye cambios sin commit y no se presenta como SHA final.


## Conciliacion del alcance y verificacion funcional — 2026-12-21

Estado vigente y evidencia nueva en [35-CierreAlcanceActual.md](35-CierreAlcanceActual.md): 1599 comprobaciones/23 casos IIS-ASMX-ASHX-MySQL sinteticos, 125 pruebas UI y siete del arnes PASS. Ocho tareas tecnicas completadas; siete de aceptacion/piloto/cierre siguen abiertas. Rendimiento aceptado y fuera de alcance; recuperacion SII trasladada integra al seguimiento aplazado [36](36-RecuperacionSiiAplazada.md). Los cortes historicos anteriores no representan nuevas corridas o despliegues. No se modifica la aplicacion instalada ni se atribuye una E2E autenticada integral al laboratorio.
