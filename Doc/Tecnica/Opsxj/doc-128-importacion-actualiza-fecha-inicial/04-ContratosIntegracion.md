# DOC-128 — Fecha inicial por importación

- Ticket: DOC-128
- Clasificacion: cross_cutting
- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación y aceptación E2E aplicable completadas,36/36 tareas; QA manual visual local de Codex registrada PASS, gobierno local PASS y cambio archivado con especificación principal sincronizada.

## Contratos e integraciones

Entrada de raíz: fechaInicialImportacion As String opcional; modelo y EjemploPerfilImportacion: FechaInicialImportacion As String opcional. Usar JsonProperty NullValueHandling.Ignore localmente en documentos Newtonsoft. PreparacionImportacionResultado, EstadoPreparacionPlanResultado y RevisionPlanSegmentadoResultado exponen fechaInicialImportacion opcional desde documentos persistidos; sin raíces guardadas se omite. ASMX necesita proyección localizada de datos para esas tres respuestas, porque JsonProperty no garantiza omisión en su serialización HTTP; preservar campos actuales/envoltura y verificar el cuerpo real sin cambiar serializadores globales.

Fecha civil exacta yyyy-MM-dd, años1000–9999 conforme al servidor, sin hora ni conversiones UTC. Transportar/persistir en partes RAICES/manifiestos y huellas de ejecución, nunca en configuración/reglas/snapshot de publicación o MismaPublicacion. JSON sigue cerrado y con tipos exactos, mismos endpoints/CSRF/permisos/propietario/ámbito.

PrepararPlan y RegistrarPartePreparacion reciben el contenedor ASMX como Object para evitar que el dispatcher convierta la fecha antes del guard. XmlElement declara el DTO original para XML; los esquemas y bytes de estas dos entradas se conservaron en las pruebas locales. El argumento enlazado solo determina presencia: los datos proceden de LeerJson(Of DTO) sobre el cuerpo original, después de autoridad, CSRF, origen y límites. Los DTO conservan sus propiedades String y el contrato JSON no requiere cambios del cliente. La comparación integral de WSDL no está acreditada; su reflexión local falla con NotSupportedException tanto en activa como en candidata.

FI-02 exige hashes históricos iguales; FI-07 round-trip y FI-08 recuperación. No añadir tablas/columnas ni SQL. Código antiguo no reconoce la fuente/propiedades: publicar backend/cliente coordinados y conservar lector compatible con operaciones abiertas antes de retornar. No convertir reglas o fechas silenciosamente. Origen D-01/D-03/D-05/D-06/D-10/D-12.

## Verificación local de la entrega

Build real net461 correcto,185 pruebas locales aprobadas y D-RI-07 intacto. La tabla de funciones y el inventario únicos están en el diseño vigente. La corrección se publicó con autorización y pasó7/7 contra el HTTP servido, conservando perfil31/version48 y los recursos previos mediante SELECT final. El fallo original en object-date queda registrado por separado.7.7 se completó posteriormente con las ventanas autorizadas y el último PASS fe2ea769 de respuesta tardía. Ver [evidencia vigente](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#verificacion-final-doc128).
