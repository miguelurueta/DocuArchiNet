# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: refinamiento técnico; implementación de producto no ejecutada.

## Contratos e integraciones

Entrada de raíz: fechaInicialImportacion As String opcional; modelo y EjemploPerfilImportacion: FechaInicialImportacion As String opcional. Usar JsonProperty NullValueHandling.Ignore localmente en documentos Newtonsoft. PreparacionImportacionResultado, EstadoPreparacionPlanResultado y RevisionPlanSegmentadoResultado exponen fechaInicialImportacion opcional desde documentos persistidos; sin raíces guardadas se omite. ASMX necesita proyección localizada de datos para esas tres respuestas, porque JsonProperty no garantiza omisión en su serialización HTTP; preservar campos actuales/envoltura y verificar el cuerpo real sin cambiar serializadores globales.

Fecha civil exacta yyyy-MM-dd, años1000–9999 conforme al servidor, sin hora ni conversiones UTC. Transportar/persistir en partes RAICES/manifiestos y huellas de ejecución, nunca en configuración/reglas/snapshot de publicación o MismaPublicacion. JSON sigue cerrado y con tipos exactos, mismos endpoints/CSRF/permisos/propietario/ámbito.

FI-02 exige hashes históricos iguales; FI-07 round-trip y FI-08 recuperación. No añadir tablas/columnas ni SQL. Código antiguo no reconoce la fuente/propiedades: publicar backend/cliente coordinados y conservar lector compatible con operaciones abiertas antes de retornar. No convertir reglas o fechas silenciosamente. Origen D-01/D-03/D-05/D-06/D-10/D-12.
