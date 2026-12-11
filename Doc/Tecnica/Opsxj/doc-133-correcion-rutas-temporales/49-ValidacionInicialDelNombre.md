# DOC-133: validación inicial del nombre completo, ruta y capacidad

Fecha: 2026-12-11, America/Bogota. Alcance autorizado: «continua con la tarea siguiente», tarea 17.1, D-02/RQ-02. Diseño y escenarios ampliados antes de implementar. Se completa localmente 17.1; quedan 73/80 tareas completas y siete pendientes, incluida 17.2.

## Comportamiento

Preparar revisión clásica y segmentada comprueban el nombre completo antes de confirmar la importación. El límite sigue siendo 160 caracteres incluida `.pdf`; extraer un segmento más corto para índice/listado no vuelve importable un original de 161. El cálculo utiliza la raíz real de la aplicación y App_Data/ICWork/GUID32, admitiendo ruta de hasta 259 y directorio de hasta 247 caracteres. Se reutilizan las restricciones de nombre existentes, sin renombrar, truncar o normalizar valores para superar límites.

La composición productiva reutiliza LeerRepresentacionDocumental para consultar longitud/codificación del índice de expediente, listado documental y NOMBRE del gabinete cuando existe. La columna opcional acreditada como ausente no se exige. Las consultas son SELECT acotados de metadatos, compartidas en el ámbito de preparación: la regresión con 1000 nombres efectúa cuatro lecturas físicas de metadatos con gabinete presente. Iniciar otra preparación renueva la caché y vuelve a comprobar permisos.

ServicioPreparacionImportacion transforma los rechazos en incidencias existentes ligadas a raíz/archivo/campo. Los detalles de longitud usan el formato numérico público cerrado de DiagnosticoOperacionImportacion; vista y cliente existentes ya lo presentan como texto. La política de integridad parcial/expediente/lote decide qué recursos permanecen elegibles. Un nombre incompatible se conserva en el inventario y su extensión se consulta como texto, evitando que Path aborte toda la revisión al encontrar caracteres inválidos. Una composición ausente bloquea con CAPACIDAD_NO_DISPONIBLE.

No se agregan endpoints, DTO ni fuentes VB; los archivos ya están incluidos en el proyecto. Las guardas de recepción, ruta de trabajo y almacenamiento permanecen vigentes. La ampliación de restricciones de apóstrofos y otros caracteres en textos resueltos/catálogos corresponde a 17.2, todavía pendiente.

## Verificación local

- `node --test tests/doc110-perfil-importacion-behavior.test.cjs`: PASS, dos entradas, incluido el arnés .NET completo. Mantiene snapshots, contratos, reglas, fases, recuperación y lectores existentes.
- `node --test tests/doc133-work.test.cjs tests/doc133-preparacion-nombres-browser.test.cjs tests/doc120-segmentada-browser.test.cjs`: PASS, 19 pruebas. El arnés de trabajo exige 13 casos nativos nuevos y conserva sus ocho casos previos; seis pruebas nuevas de Chromium cubren nombre/ruta/capacidad en preparación clásica y segmentada con transportes sintéticos.
- `node --test tests/doc111-importacion-carpetas-client.test.cjs tests/doc133-api.test.cjs`: PASS, 49 pruebas de cliente/API con transporte sintético.
- La matriz nativa cubre nombres 160/161, rutas 259/260, directorios 247/248, prefijos descartados por las reglas, destinos físicos menores, codificación ASCII, gabinete sin NOMBRE, integridad parcial/expediente/lote, caché de 1000 nombres, ausencia de composición y sellado segmentado de 1000 archivos con rechazo conservado.
- Las seis pruebas browser comprueban identidad del archivo, longitudes públicas y Confirmar e importar deshabilitado; cero ConfirmarPlan, RECEPCION o AvanzarLote. No se envían PDF ni se inician efectos documentales.
- OpenSpec estricto y `opsxj:refine -- DOC-133`: PASS. La disposición de congelamiento conserva PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED, el FAIL original conocido, baseline intacta, escritor igual a DOC132 y resto de fuentes congeladas sin cambios.

Las pruebas usan metadatos SQL/servicios doblados y cálculo de rutas .NET real. El arnés previo conserva sus pruebas NTFS locales. No se acredita MySQL operativo ni IIS autenticado con estas pruebas. Un primer montaje del browser segmentado con un solo archivo tomó el recorrido clásico; se corrigió la prueba a 127 archivos para ejercitar realmente las partes segmentadas y se repitió con PASS. La aceptación no se apoya en ese montaje inicial.

## Compilación y conservación del entorno

MSBuild Debug aislado en `.tmp/doc133-initial-review-final-769b9cce95704da7a97209b1bbe02774`: cero errores y 309 advertencias existentes, 1022 inputs de aplicación. DLL candidata SHA256 `90658f8be36ca7da535ab743e789e218f4e5bed89f922837c8f1dbeeed39408b`. La DLL activa conserva su hash antes/después `f1f3968879d909fa968ae45a3e5d7a372fa95bf7ac917cfee28669fbd92d8fa9`.

Sin instalación, reinicio de pool, mantenimiento, login, consultas de negocio, recepción real o ejecución sobre lotes conservados. El cambio local previo del vbproj se conserva fuera de esta entrega. Los logs y binarios permanecen en `.tmp`, excluidos de Git. Esta entrega no certifica un paquete de despliegue/retorno nuevo ni cierra las tareas reales de integración/E2E.
