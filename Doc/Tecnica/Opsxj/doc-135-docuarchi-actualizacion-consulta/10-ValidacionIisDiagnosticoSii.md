## Validacion IIS de SII-DIAG-01 — 2026-12-17 (15.10 completada)

Resultado PASS en IIS Express aislado LOCAL, puerto loopback 8197. Se reutilizaron run-workflow-e2e-platform.cjs, autenticacion Chrome, seleccion de tarea, escenario de lectura import-sii-recovery, siete controles ODBC y evidencia saneada. El nombre historico del escenario significa aqui consultar la intencion completada; no ejecuta reparacion ni reimportacion. Se admiten los tres documentos mediante sampleSize=3 (el adaptador conserva uno por defecto), con pruebas de ambas cardinalidades y rechazo de cantidades diferentes.

| Comprobacion | Resultado real |
|---|---|
| Get previo | HTTP 200, Completado, tres Disponible, 104 ms |
| Fallo controlado del servidor | HTTP 200, WORKFLOW_RECONCILIATION_UNAVAILABLE, 42 ms |
| Registro privado | WORKFLOW_SNAPSHOT, InnerException MySqlException/1146, misma referencia publica/privada |
| Acceso HTTP al archivo real | 404 con la misma sesion autenticada |
| Get posterior | HTTP 200, Completado, mismos tres IDs Disponible, 322 ms |
| Controles independientes | Siete SELECT antes y despues (14 muestras), todos sin cambio |
| Mutaciones de importacion | Cero Create/Execute/Reconcile/Store; un unico fallo SELECT preparado |
| Seguridad y cierre | Gate anonimo HTTP 200/FORBIDDEN; servidor propio detenido; archivos protegidos intactos |

El fallo es real del motor MySQL sobre una tabla inexistente deliberada, agregado exclusivamente en una sobrecapa compilada privada de MySqlImportReconciliationRepository: despues de leer/autorizadamente un snapshot Completada de la fixture, una marca de servidor de uso unico habilita un SELECT. No se crean/alteran tablas, permisos o datos; no hay bandera de request, endpoint de inyeccion, mock de respuesta ni modificacion de ClassAlmacenamiento. La sobrecapa no pertenece al producto ni al paquete. El catch, catalogo y logger se ejecutan en ASP.NET; el error no se fabrica en el navegador.

La consulta usa APIRequestContext de la sesion que Chrome autentico y selecciono en Workflow. Se contrastan respuestas HTTP reales y el archivo del servidor; este caso no adjudica una nueva prueba visual del texto del modal. La lista estricta del navegador bloqueo dos POST de lectura ajenos al caso (ListarNotas/ContarNotas), sin errores de pagina; no fueron mutaciones de importacion. El login puede producir sus registros normales de sesion: no se afirma cero escrituras de toda la aplicacion.

La fuente productiva base es 36726c16 (DLL candidata d757bfd68cf1151823d2b00e35b7ac30d8df8461787d8bfc124e50f12e4cf935); la DLL de laboratorio es distinta (f18c28e5b77c1cb815974fc7ad3d831e287f1e7ab0c8cc0cb6059cfb9b0c049b) por esa sobrecapa. Se verificaron bin/config privados antes/despues, el metodo de prueba compilado y la marca consumida una sola vez. No se obtuvo hash del modulo mediante enumeracion de memoria; no se presenta el hash del archivo como medicion de los bytes cargados. El paquete normal se vuelve a compilar sin la sobrecapa y una asercion nativa rechaza ese metodo de prueba. La instalacion principal conserva DLL/Web.config/almacenamiento; no se despliega produccion.

Evidencia privada: C:/Users/maum_/source/repos/_build/doc135-diag-iis/{scope,host,runner-inputs,running,exit,capture-proof,platform-evidence,anonymous-gate,final-proof}.json y un evento JSONL bajo site/App_Data/SiiImportDiagnostics. final-proof.json SHA-256=b8437a7ea0aff5b0b303735b6ef91552040a96dc9c1e455eb877739ff7f8ef3c; capture-proof.json=c340b3581f009c86e6aeef81a425f09c9c3079404c5e60e80de0bde814ccff02; platform-evidence.json=962e0e45afa4265b85d11cf1640843005e11dff95ef4dea514671b0649fe9a44. Se conserva la ventana consumida 6b219a3b4dc944e48526774003118942; no repetirla ni rearmar su marcador. Credenciales introducidas solo por consola privada, liberadas por el arnes; no cookies, cuerpos de respuestas, claves o conexiones en los artefactos de seguimiento.

El caso confirma el diagnostico permanente, el codigo seguro y la consulta posterior sin mutaciones. No reproduce ni identifica la causa del IMPORT_UNAVAILABLE productivo, no acredita el resto de la recuperacion 11/12, ni autoriza despliegue o nuevas importaciones. Para otra comprobacion real preparar una nueva ventana de lectura autorizada, nunca reutilizar esta o las ejecuciones consumidas de 220611/220612.

Validacion local complementaria final: 175 comprobaciones SII compiladas, 337 de gabinete y 611 regresiones (14 nuevas del helper/adaptador incluidas). La comprobacion de producto rechaza expresamente Doc135ReadFault para que la sobrecapa no termine dentro del candidato distribuible.
