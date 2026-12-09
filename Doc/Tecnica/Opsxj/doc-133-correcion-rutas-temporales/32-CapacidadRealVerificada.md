# DOC-133: capacidad real del destino verificada

Fecha: 2026-12-09. El usuario autorizó la ventana66a127504fe1f9b634a2d378ebfa0880 después de recibir su alcance concreto. Se ejecutó una sola vez y está **consumida: no repetir**.

## Ejecución y custodia

- Tipo: `SQL_READ_ONLY_RECOVERY_SCHEMA`, LOCAL, contexto141/2/223.
- Recursos: lote76, raíz99, archivo9678, intento19093; documento11455, inventario32858, expediente717, relación1141; revisiones5491/6.
- Propuesta SHA256 `23eb605a764a520aded1fef54030953a6e5ff5b5e23318bfe0c8f61cd50d4e6b`, fuentes de lectura del commitb51e2e8e y DLL7ac4cd6c... ligadas antes de ejecutar. Sin reencuadrar una ventana anterior.
- Claim: `2026-12-09T20:19:14.759Z`; fin: `2026-12-09T20:21:29.623Z`; verificación independiente: `2026-12-09T20:22:12.643Z`.
- Resultado: **READ_COMPLETE_RECOVERY_SCHEMA**, **50SELECT** de un máximo64; dos recorridos estables.
- CeroHTTP, sesiones de aplicación, mutaciones, reparaciones, reconciliaciones, reanudaciones o almacenamientos. No hubo activación de DLL ni DDL.
- Credenciales introducidas ocultas en la consola privada existente, sólo en memoria y liberadas al terminar. No se guardaron ni imprimieron cuentas, contraseñas, cookies o cadenas de conexión.

El verificador local terminó **READ_SCHEMA_EVIDENCE_VERIFIED**, sin otra conexión SQL. Revalidó autorización/propuesta, resultado/estado, presupuesto, los diez hashes de fuentes, perfil y DLL; sin mantenimiento activo. No convierte la autorización de lectura en permiso de efectos.

Evidencias excluidas de Git: `.tmp/doc133-selected-metadata-66a127504fe1f9b634a2d378ebfa0880/authorization.json`, `claim.json`, `result.json`, `state.json` y `final-verification.json`. El resultado saneado sólo conserva referencias, capacidad y hashes; no incorpora nombres documentales privados, SQL o conexiones.

## Hallazgos comprobados

Los orígenes RA y DA consultados coinciden en base/servidor/puerto/instancia. Las ocho tablas observadas existen, son tablas base e **InnoDB**:

1. `ra_integracion_lote`.
2. `ra_integracion_raiz`.
3. `ra_integracion_archivo`.
4. `ra_integracion_intento`.
5. `ra_integracion_evento`.
6. `registro_producion_documental`.
7. `ra_cert_indice_expediente`.
8. Gabinete del documento seleccionado; se conserva su identificador privado fuera de Git.

| Ubicación lógica | Columna | Tipo | Capacidad | Charset | NULL |
|---|---|---|---|---|---|
| Nombre del archivo en el índice | `ra_cert_indice_expediente.segundo_nombre` | VARCHAR |250 caracteres |latin1 |No |
| Nombre del listado | `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` | VARCHAR |255 caracteres |latin1 |Sí |
| Nombre técnico del gabinete | `NOMBRE` |**Columna ausente** |No aplica |No aplica |No aplica |

La lectura de referencias conocidas conservó la correspondencia por IDs y las revisiones esperadas. La observación completa de ambos recorridos tiene SHA256 `2584de5aa4c2d61af2c307c6b34d45755c785a8715fecf3281d7f590ce3da78d`. No se atribuye el marcador genérico123447 ni se cambia D-06.

## Consecuencia para la implementación

Se acredita la precondición de origen/motor exigida para el diseño D-15 en este destino. No se necesita suponer soporte transaccional, proponer una excepción de motor o convertir tablas para continuar ese diseño. La reparación/verificación/reconciliación todavía deberá compartir una conexión y transacción reales y demostrar sus rollbacks en integración.

El adaptador no puede emitir SQL sobre `gabinete.NOMBRE` en este caso. La allowlist se deriva de presencia/configuración nativas: aquí las ubicaciones textuales presentes son índice y listado. Para otros gabinetes se conserva la regla condicional de D-15. La configuración de visibilidad deberá seguir siendo validada por el proyector nativo; esta lectura no la caracteriza ni modifica.

La prevención previa al claim de13.6 debe respetar los250 caracteres del índice, aunque el sistema de archivos permita nombres mayores. Los255 del listado son un límite distinto. Ninguno de estos datos acredita por sí mismo una causa de longitud del nombre informado por el usuario.

`latin1` es una propiedad observada del esquema, **no prueba que el dato esté corrupto** ni demuestra cómo se originó el texto mostrado. No se ejecutó una transcodificación, un reemplazo de caracteres o una modificación de `origen_doc`, snapshots o huellas.

Se añadió una regresión nativa con la forma real saneada del esquema: dos columnas latin1 de250/255, listado nullable y gabinete sin NOMBRE. PASS para omitir la columna ausente, admitir el límite250 y denegar251 o texto no representable. Se ejecuta mediante SELECT simulados en el arnés existente, sin repetir la lectura real; evidencia `.tmp/doc133-schema66-native-regression.log`. No se modificó código productivo ni el candidato backend343e06a5... del corte31.

## Lo que permanece pendiente

Los indicadores `fullCatalogVerification`, `pdfBytesVerified`, `causalAttributionVerified`, `reconciliationAuthorized` y `repairAuthorized` siguen **false**. La caracterización no compara el nombre actual con el objetivo sellado ni acredita el contenido/identidad del PDF documental. Tampoco prueba qué DLL conserva cargada IIS.

La reparación automática, la continuación segura por archivo, su integración/E2E y la tarea8.6 no se dan por completadas. Continúan52/71 tareas verificadas:18 adicionales y8.6 histórica pendientes. La lectura enriquece la evidencia de10.2; no cierra tareas ajenas ni autoriza actuar sobre9678 o almacenar10213.
