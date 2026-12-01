# DOC-131 — Material local de Egresos preparado, 2026-12-01

## Resultado

Solicitud del usuario: «tienes material para esta prueba? puedes crear el ambiente con egresos». Se creó una carpeta nueva de material local, sin login, HTTP, SELECT o escrituras de base de datos. No se creó todavía un lote en la aplicación ni se ejecutó una E2E real.

Carpeta que contiene únicamente el PDF para seleccionar al importar:

`D:\Pruebas\DOC131_EGRESOS_20261201_9d4c349bd739\DOC131-9d4c349bd739-EGRESOS_1846_20070226`

El directorio padre contiene `LEEME.txt` y `manifest.json`, fuera de la carpeta seleccionable. Los datos de preparación se conservaron también en `.tmp/doc131-egresos-9d4c349bd739/`; no se versionan el PDF, el manifiesto operativo ni datos de ejecución.

| Material | Valor verificado |
| --- | --- |
| Referencia de preparación |9d4c349bd739aac4418b56bd4a2f005b, no consumida por ejecución real |
| Archivo |1846.pdf; un único PDF,45405 bytes |
| SHA256 |3f7f7b1c60b905a11b57935ed57b4b9cd70e8de8e30194a59626f065913004ac |
| Procedencia |Copia del fixture Egresos ya verificado en DOC128; el original permanece intacto |
| Clave/fecha del caso |1846 /2007-02-26 |
| Carpeta |41 caracteres; el tercer segmento separado por `_` contiene20070226, compatible con la regla histórica de Egresos |
| Runtime activo |e25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b; sin despliegue nuevo |
| Verificación local |PASS_LOCAL_MATERIAL_ONLY: inventario, bytes, SHA, segmento de fecha y DLL comprobados |

## Configuración candidata y escenario

Se prepara para IIS local `https://localhost/GestionDocumental-Docuarchi.net/`, módulo GESTOR, cuenta141/empresa2, destino PRUEBA-IMPORT7/gabinete10, perfil Egresos28/publicación45. Son referencias históricas del Egresos real previamente verificado; se debe comprobar su vigencia, permisos, configuración y fila1846 del proveedor antes de efectos nuevos. No se modifican perfiles, proveedores, tablas de integración Egresos o SQL11 para forzar el resultado.

El error propuesto es una revisión desactualizada en `CorregirNombreArchivo`, sobre un archivo nuevo previamente recibido y con expediente confirmado. Primera solicitud: misma identidad de archivo y revisión esperada incrementada deliberadamente en1; resultado previsto409/CONFLICTO_REVISION. Segunda solicitud distinta, con clave propia y revisiones actuales: una corrección explícita a `1846-DOC131.pdf`. Solo después se solicita un almacenamiento. No se corrompe, retira o reemplaza el PDF original para provocar un fallo.

En la captura actual este rechazo conserva certeza INCIERTO; no se debe convertir en NO_INICIADO a partir de una excepción. El caso demuestra mediante controles separados que el rechazo no produjo cambios de archivo o escritor. Las observaciones de error y éxito de corrección deben coexistir; una consulta del historial no corrige ni almacena.

Se amplió el harness nativo existente con `egresos_preparation_stale_revision_records_error_then_explicit_correction_without_writer`: usa el coordinador, la decisión de revisión del repositorio y la captura productivos, con repositorio en memoria y staging sintético. Reproduce el rechazo, conserva el diagnóstico público vinculado al archivo, acepta una corrección posterior con otra clave, verifica cero escritores/reservas/detenciones y conserva los bytes/nombre originales.27/27 casos DOC131 dirigidos PASS; no es una ejecución del proveedor Egresos, MySQL o IIS. El primer intento de compilar esta nueva prueba detectó referencias erróneas a propiedades del fixture, corregidas para reutilizar el staging existente; se conservan ambos logs locales. No hubo cambio de producto, DLL o necesidad de repetir compilación del producto.

## Alcance propuesto para la ejecución posterior

Máximos:1 plan,1 lote,1 raíz/expediente,1 PDF y1 documento nuevos;1 recepción,1 creación,1 materialización,2 solicitudes de corrección (un rechazo previsto y una versión confirmada),1 almacenamiento.600 HTTP/180 SELECT/2 sesiones/15min desde entrada privada; primer fallo inesperado detiene, retry0. Cero DDL, cambios de perfiles, borrados o modificaciones de lotes50/52/63/64. No se ha autorizado esta ejecución autenticada por el hecho de preparar los archivos.

Antes de lanzar todavía hace falta componer el recorrido productor dentro del CLI/spec DOC111 existente, con límites instrumentados, preflight de autoridad/esquema/proveedor y controles físicos DOC117. Reutilizar login/CSRF/transporte DOC111 y reapertura DOC119; no crear una configuración o login paralelo. El manifiesto de material no es el DTO del `--diagnostic-profile` actual y no se le debe pasar directamente. Ese segmento lector exige NO_INICIADO; el caso propuesto registra INCIERTO, por lo que su contrato de lectura también debe adaptarse de forma explícita, sin reclasificar la certeza.

La supresión de acuse, acceso de otra cuenta y otras variantes D01–D05 no se consideran cubiertas por el material local ni por esta prueba dirigida. Conservan su preparación/evidencia/aceptación propias.5.10/6.3 continúan abiertas,37/39 tareas. Las credenciales, cuando corresponda ejecutar una ventana autorizada, se introducirán únicamente en la consola privada existente; el usuario no necesita copiar SQL o comandos.

Comprobaciones locales excluidas: `.tmp/doc131-egresos-9d4c349bd739/verify-material.cjs`, `material.json`, `.tmp/doc131-egresos-controlled-preparation-fixed.log`. Estado: material local preparado; cero conexiones o efectos reales de aplicación.
