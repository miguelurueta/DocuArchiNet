# DOC-133: caracteres incompatibles antes de importar

Fecha: 2026-12-11, America/Bogota. Alcance autorizado: «continua», tarea 17.2, D-02/RQ-02. Diseño y escenarios ampliados antes de implementar. Estado local: 74/80 tareas completas, seis pendientes de validación/entrega real.

## Comportamiento implementado

Preparar revisión clásica y segmentada aplican las mismas restricciones textuales que el recorrido legacy de guardado, sin cambiar el escritor. El nombre físico completo reutiliza ValidarNombreDocumento dentro de la guarda de preparación de 17.1. Un nombre como `prefijo'-FACTURA.pdf` no se vuelve importable por producir el listado corto `FACTURA`. Las restricciones de comillas dobles/barra vertical de nombres físicos no se extienden a todos los campos de texto.

Los valores no diferidos se comprueban después de resolver reglas, constantes, proveedores y catálogos operativos. TextoLegacy rechaza apóstrofos, barras inversas, controles y sustitutos Unicode según su contrato actual; las guardas existentes de NUL/Unicode en configuración/resolución conservan su rechazo anterior. Acentos, ampersand, comillas curvas y comillas dobles en texto permanecen admisibles si el tipo, longitud y charset real los representa. Un carácter descartado por la regla de carpeta no bloquea por sí solo esa carpeta. No se sustituyen, eliminan, escapan ni truncan valores para hacerlos pasar.

ICatalogosTextoPreparacion es un puerto interno de lectura implementado por el catálogo operativo existente. Reutiliza el núcleo de consultas parametrizadas de creación con contexto/configuración/responsable resuelto/ciclo, sin fabricar un comando escritor ni IDs de lote/intento. Comprueba exactamente los nombres que consume ValidarDatosLegacy, incluidos responsable/identificación cuando existen, y la descripción de tipología por ID resuelto. Una etiqueta de tipo de expediente no agrega una prohibición cuando ese recorrido consume su ID. Se comparten lecturas sólo dentro del ámbito de preparación y se conservan relecturas posteriores.

La ausencia del puerto o un catálogo no verificable produce incidencia bloqueante; se conserva la denegación de autoridad. Los valores diferidos y NULL opcionales mantienen su estado. Incidencias existentes identifican raíz/archivo/campo y siguen la integridad parcial/expediente/lote. Las claves CATALOGO del campo público son una lista cerrada; los mensajes no contienen los valores privados del catálogo. Se reutilizan interfaz, códigos, DTO y endpoints actuales; no hay configuración o esquema nuevos.

## Pruebas ejecutadas

- `node --test tests/doc133-work.test.cjs`: PASS. Se conservan 13 grupos de revisión de nombre/ruta y ocho grupos de trabajo privado, y se exigen 21 grupos nuevos de caracteres.
- `node --test tests/doc133-preparacion-nombres-browser.test.cjs`: PASS, 12 pruebas Chromium con transporte sintético. Seis nuevas cubren apóstrofo, índice y catálogo en ambos recorridos; conservan los seis casos anteriores de longitud/ruta/capacidad. Verifican identificación, confirmación deshabilitada, ausencia de mensajes privados y cero ConfirmarPlan/RECEPCION/AvanzarLote.
- `node --test tests/doc110-perfil-importacion-behavior.test.cjs tests/doc111-importacion-carpetas-client.test.cjs tests/doc133-api.test.cjs`: PASS, 51 entradas, incluido el arnés .NET completo, contratos/hashes históricos, guardas de creación/recuperación, cliente y API.

La matriz nueva cubre: nombre completo con segmento descartado, constantes incompatibles, texto válido exacto, reglas de carpeta, integridad parcial/expediente/lote, proveedor resuelto sin reescritura, diferidos/NULL opcional, latin1/cp1252 frente a ASCII, nombres de catálogos de creación, responsable/identificación, descripción de tipología, conexión del catálogo real al cálculo del plan con SQL doblado, caché acotada y renovada, capacidad ausente, errores sin fuga, sellado segmentado de 1000 archivos y sanitización pública de campos.

Las pruebas iniciales corrigieron dos supuestos del montaje: NUL/sustitutos en constantes ya son rechazados por la validación de configuración, y las propiedades de expediente mantienen la etapa declarada TRAS_EXPEDIENTE aunque la clasificación permita resolver una omisión conocida durante la preparación. Se corrigieron esos montajes y se repitió la matriz sin relajar guardas de producto.

## Compilación y límites

MSBuild Debug aislado en `.tmp/doc133-character-review-build-01fec9d4b3084b068d39db9af2761be2`: cero errores, 309 advertencias existentes y 1022 inputs. DLL candidata SHA256 `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179`. La DLL activa conserva su hash antes/después `f1f3968879d909fa968ae45a3e5d7a372fa95bf7ac917cfee28669fbd92d8fa9`.

La comprobación de procedencia conserva PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED: baseline intacta, escritor igual a DOC132 y resto de fuentes congeladas sin cambios; el FAIL original conocido no se convierte en PASS. OpenSpec estricto y auditoría OPSXJ se ejecutan para esta entrega.

Sin instalación, reinicio de IIS/pool, login, E2E autenticada, SQL operativo, recepción real o efectos sobre lotes conservados. Catálogos/proveedores/HTTP están doblados en las pruebas; no acreditan integración real. Los logs/binarios quedan excluidos en `.tmp`; el cambio previo del vbproj se conserva fuera de este commit. La entrega no certifica un paquete nuevo de despliegue/retorno ni cierra las seis tareas operativas restantes.
