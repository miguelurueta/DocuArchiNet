# DOC-132 — Importación: nombre documental, diagnóstico y corrección de índices

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

Configuración/resultado de perfil y objetivo opcional del plan son aditivos; ausencia mantiene JSON y huellas históricos. El objetivo del listado permanece separado de los índices y del vínculo interno DOC130. Reserva/relectura validan todas las envolturas antes del escritor. Listado/búsqueda/radicación leen la columna existente; apertura/descarga mantienen IDs, formato y nombre técnico.

ConsultarCorreccionIndices y CorregirIndicesArchivo son los dos contratos ASMX operativos aditivos de D-11, con la envoltura y autorización existentes. capacidadHash/capacidadEsperada protegen metadatos actuales. El cliente puede confirmar nombre/índices juntos y consultar el acuse por clave. No hay endpoint de nombre libre durante ALMACENAR ni otro runner/escritor. Diagnóstico usa el contrato DOC131 existente y catálogos cerrados, con referencias lógicas autorizadas y sin Exception.Message.

El script11-correccion-indices-mysql51.sql crea ra_integracion_indice_correccion y ra_integracion_intento_indice en la base RA de importación. Esquema real acreditado: dos tablas/14 columnas/12 componentes de índices/siete de FK, además del índice de eventos; el script fue aplicado por el usuario y comprobado mediante SELECT. La cuenta de control nunca aplica DDL. Con marcas/intentos existentes, rollback conserva lector y evidencia.

Se acredita identidad física DA/RA, tabla base InnoDB y capacidad de longitud/charset. VARCHAR/TEXT conservan comparación exacta; CHAR con espacios finales se rechaza. NOMBRE físico opcional del gabinete se trata según catálogo; no se crea como sustituto ni se reutiliza NOMBRETITULAR. La carga de relaciones se compone por claves/reglas separadas sin JOIN de catálogos ni caché, conservando el validador completo.

La única variación del escritor compartido frente a main son siete líneas de observación protegida aprobadas en D-09; firmas/SQL/IDs/retorno no cambian. Los helpers de fallo controlado17.4 se compilan mediante overlay fuera del proyecto productivo y se restauran al cerrar. Staging, diarios, credenciales y datos runtime siguen excluidos de Git. [Acta final](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-aceptacion-final-20261204.md).
