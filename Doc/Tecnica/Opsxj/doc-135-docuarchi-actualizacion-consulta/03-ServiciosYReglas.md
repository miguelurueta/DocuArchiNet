# DOC-135 — Servicios y reglas

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Servicios y reglas

El endpoint existente delega en ClassDaGabinete.ConsultaGabinete y el constructor SQL concatenado; DataSet y JSON interno materializan hasta 5000 filas. El recorrido nuevo sera tipado y aditivo: endpoint→GabineteQueryService→autorizacion/metadatos→builder parametrizado→repositorio DA. Modelos y DTOs no abren conexiones; el repositorio no decide permisos ni presenta mensajes al usuario.

D-01: conservar precedencia actual de grupos/usuario y resolver tabla/conexion por gabinete en servidor, independientemente de nombres enviados o permisos globales guardados al abrir otra pestaña. D-02: DBT<=1 restringe todo el grupo y valores son MySqlParameter tipados. D-03: Contiene conserva subcadena, modos Exacto/Prefijo son explicitos y rangos aplican ambos extremos cuando existan.

D-04: cursor opaco protegido, orden estable, N+1 y maximo 100 filas publicas; validar identidad/contexto y no usar COUNT exacto rutinario. D-06: sugerencias unicas con limite en SQL y un origen DA coherente. D-07: las acciones revalidan pertenencia y permiso por ID; no se amplian reglas de edicion, eliminacion ni almacenamiento.

D-11: conservar sesion y autenticacion; limites SQL/cliente explicitos y correlacion segura. La espera por sesion y conexiones se mide; cancelar HTTP no demuestra cancelacion SQL. D-12: cualquier indice depende de version/planes reales, con DDL separado y reversible. No ejecutar SQL mutante, carga ni APIs reales durante el refinamiento.
