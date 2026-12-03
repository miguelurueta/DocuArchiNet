# DOC-132 — Corrección explícita de índices: implementación local

Fecha2026-12-03; base Git cc5d5156, rama feature/DOC-132, carpeta principal. D-11/RQ-11. Esta acta registra código y pruebas locales; no acredita instalación SQL, DLL activa nueva ni E2E autenticada. No se alteraron el lote68 ni archivos del usuario para producir efectos.

## Comportamiento implementado

Acción Corregir índices del mismo PDF recibido, con referencias ARCHIVO/TEXTO no automáticas, sin proveedor, resueltas y autorizadas. Campo/etiqueta/capacidad provienen del catálogo operativo actual y snapshot. Excluye NOMBRE automático, NOMBRETITULAR, expediente, tipología, clasificación e IDs internos. La consulta conserva control de propietario/empresa/nivel/permiso y no ejecuta comandos de negocio; la confirmación comprueba retención/integridad e historial sin inicio, revisiones, versión y valor anterior.

Nombre e índice incompatibles pueden corregirse explícitamente juntos. Se valida la proyección final completa antes del commit RA único; los helpers DOC130 conservan su JSON/hash internos y solo comparten inserción de auditoría/nombre. El campo capacidadEsperada reconoce el sello de columna física/tipo/charset/límites emitido por el servidor; se recalcula al confirmar y almacenar. Los valores corregidos son una proyección versionada separada de valores históricos, snapshot y PDF. Mismo payload/clave reconoce acuse previo; distinto contenido no reutiliza la operación. Sin normalización silenciosa ni ejecución automática del guardado/reanudación.

La reserva liga la versión exacta al intento en una envoltura posterior a DOC130/DOC132. Los consumidores de comando, almacenamiento, staging V2, comprobación física y recuperación usan la misma proyección. Un recurso con marca de corrección no vuelve a los valores originales si se retira esquema o evidencia. El archivo completado también acredita su vínculo confirmado. El escritor compartido permanece idéntico.

## Pruebas y evidencia

| Verificación | Resultado y alcance |
| --- | --- |
| Base antes de producto | Harness nativo completo PASS; DOC130 navegador y DOC132 protocolo29/29; sin SQL/HTTP reales |
| Fallo previo nuevo | DOC132_INDICES_CAPABILITY_MISSING, funcional tras compilar harness existente, antes de añadir modelos |
| Índices nativo |16/16 PASS: proyección, DOC130 interno, JSON cerrado, español/capacidad/TextoLegacy, catálogo físico protegido, CAS/replay, autoridad/estado, confirmación conjunta, comando/clonación, almacenamiento V1/V2 y recuperación con pérdida de acuse |
| Esquema | DDL entregado se deriva al catálogo del validador real; estructura y9 estados parciales/incompatibles PASS, sin ejecutar DDL |
| Navegador |15/15 PASS en tests/doc130-correccion-nombre.test.cjs: siete casos de índices y ocho DOC130; incluye1021 archivos lógicos paginados, filtros/foco, error por campo, incertidumbre y reenvío explícito |
| Regresión conjunta |73/73 PASS: harness DOC110 completo, DOC120 diagnóstico/parada, DOC130 nombre/índices, DOC131 diagnóstico/Chromium y DOC132 protocolo |
| Protocolos E2E reutilizados |91/91 PASS: DOC130 runner/continuación/carrera, DOC131 y DOC132; cuatro casos nuevos de autorización exacta, corrección sin escritor, parada al primer fallo y transporte sin retry. No es una ejecución remota |
| Build aislado | exit=0, errores=0,308 advertencias con códigos/conteos idénticos a build-delivery.log histórico; no se escribió bin activo |

Comandos: `node .tmp/doc132-implementacion-20261202/run-native.cjs --doc132-indices-only`; `node --test tests/doc130-correccion-nombre.test.cjs`; suites de regresión/protocolo listadas arriba. Las compilaciones y logs nativos están excluidos en `.tmp/doc132-implementacion-20261202/`; build/resumen en `.tmp/doc132-indices-20261203/`. Esos datos de ejecución no se incluyen en Git. No se guardaron ni solicitaron secretos.

El catálogo y la persistencia de servicio usan dobles; se ejecutan proyector, validadores, coordinador, CAS, adaptadores, protocolo y staging real en el harness. La recuperación positiva y con acuse perdido conserva los valores históricos y ejecuta cero escritores nuevos. Esto no certifica commits/FK/permisos MySQL reales ni integración IIS/DA. El test histórico MODELO/551 de renombrado sigue vigente y no se convirtió en un PASS ficticio de edición.

## Candidato y estado real

- DLL candidata: `.tmp/doc132-indices-20261203/bin/GestionDocumental-Docuarchi.net.dll`, SHA256 `4f0dae2011cedb695396820cca79b0793fc2cd56c0919ef926086db2220c51c9`.
- DLL activa antes/después: `3a05e6f060076f7fb2692a3e85e28df96d638aef2d51714f30445085fb32416f` / `3a05e6f060076f7fb2692a3e85e28df96d638aef2d51714f30445085fb32416f`; idéntica.
- Escritor protegido SHA256: `54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb`; diff de workflow/ClassAlmacenamiento.vb vacío.
- API, Vista y controlador cliente: versión coherente `doc132-indices-20261203-1`. Capacidad emitida por code-behind mediante data-correccion-indices, sin listas de usuarios o empresas.
- SQL manual: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-correccion-indices-mysql51.sql`. Crea ra_integracion_indice_correccion y ra_integracion_intento_indice en la misma base RA de importación. No aplicarlo con la cuenta SELECT. Verificar padres InnoDB/base/respaldo y definiciones antes de activar.

## Trabajo pendiente y aceptación

17.4 sigue pendiente: recepción de otro archivo con incertidumbre ajena necesita escenario propio; un PDF de índices no lo sustituye.

18.18 sigue pendiente: se incorporó runIndicesCorrection al soporte DOC132 y los métodos/control SELECT al driver DOC111, con ventana/recurso/hash de solicitud propios y cero retry. Falta seleccionar un perfil/índice ARCHIVO/TEXTO elegible en una ventana nueva y componer el manifiesto completo con material, límites y único almacenamiento/control físico. No se inventó ese perfil ni se habilitó el modo nuevo sobre el manifiesto histórico que usa el índice automático de expediente.

18.19 requiere instalar el SQL revisado y acreditar candidato activo en IIS local, después autorización de ambiente/cuenta/empresa/recursos y presupuesto propios. Los controles usan exclusivamente SELECT; una cuenta SELECT no aplica DDL. No se reutilizan ventanas consumidas ni lote68. Primer fallo inesperado detiene, sin retry ni recuperación automática.

18.20 sigue pendiente de aceptación real; registrar este avance no cierra DOC-132. Estado112/116, cuatro tareas pendientes. Rollback: sin marcas nuevas la ruta histórica conserva sus preimágenes; con correcciones/intentos existentes se necesita mantener lector compatible o drenar operaciones antes de retirar código/esquema.

## Continuación: esquema comprobado y candidato activo

Después del aviso del usuario de que había ejecutado los archivos SQL restantes, la ventana de lectura `bf3335490cf4e12886d6b23cce058dff` terminó PASS: siete SELECT, cero DDL y cero solicitudes HTTP. El validador real del candidato confirmó dos tablas,14 columnas,12 componentes de índices y siete componentes de claves foráneas, además del índice de eventos requerido. La consulta anterior `e131aeb06dcf11892b142a4df6ce8f2e` quedó detenida con cero tablas visibles; no se reintentó esa ventana. Las credenciales se liberaron al terminar ambas consolas.

La lectura del snapshot del lote68, sin modificarlo, identificó perfil29/versión54/gabinete43 y dos campos candidatos ARCHIVO/TEXTO sin proveedor:547 NUMEROORDEN varchar(40) y551 MODELO varchar(60), ambos latin1. Esto aporta metadatos para preparar el escenario; no demuestra todavía la elegibilidad operativa de un archivo nuevo ni completa18.18. No se almacenó un documento ni se corrigió un archivo del lote68.

Se activaron la DLL candidata `4f0dae2011cedb695396820cca79b0793fc2cd56c0919ef926086db2220c51c9` y su PDB `1131028dfa9450c1e6bbdd0a83248d55d8d9dd92371b8a433474384cfe5a4fa2` en la ruta física de IIS local verificada contra la carpeta principal. La operación autorizada conservó permisos y cuatro respaldos: dos de la DLL anterior y dos del PDB anterior. Código fuente del candidato: `6aa8392f66d5fa9beb24d2854b2c0ecd0365fc27`; escritor compartido sin cambios. Registro, scripts y respaldos permanecen excluidos en `.tmp/doc132-indices-20261203/activation-indices/` y `.tmp/doc132-index-schema-bf3335490cf4/`.

Una solicitud GET sin autenticación al inicio del sitio devolvió HTTP200. Acredita respuesta del sitio tras la activación; no valida permisos, endpoints autenticados, correcciones ni almacenamiento. No se ejecutó una E2E autenticada nueva.18.19 conserva su aceptación pendiente;17.4,18.18 y18.20 también permanecen abiertas. Progreso112/116.
