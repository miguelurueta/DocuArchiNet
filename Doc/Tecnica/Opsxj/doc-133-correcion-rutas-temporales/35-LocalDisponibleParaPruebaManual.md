# DOC-133: LOCAL disponible para prueba manual

Fecha:2026-12-09, activación finalizada23:54:52UTC; verificación independiente23:55:35UTC. **LOCAL_MANUAL_CANDIDATE_INSTALLED_VERIFIED.** La instalación es para validación manual; la integración MySQL y el E2E autenticado de la reparación siguen sin ejecutar.

## Instalación observada

Ventana nueva `9240a03876c1d9c7ba7041f866d26281`, paquete `75d101cc00b8b7390ec31ac7a8eff8f9`, código del commit `885b811b` en la carpeta principal y sincronizado con su rama remota. La autorización propia fue `DEPLOY_ONLY`, con aceptación explícita de validación manual sin ensayos reales de reparación todavía. La ventana quedó consumida; no repetirla ni editarla para otro paquete.

El ejecutor confirmó `PASS`, `committed=true`, `COMMITTED` y hashes concordantes de los seis assets. IIS apuntaba a la carpeta principal, DefaultAppPool/ApplicationPoolIdentity. Bajo mantenimiento propio observó tres muestras consecutivas de ausencia del AppDomain mediante IIS WMI. Instaló la DLL/PDB, JavaScript de aplicación/API/vista y la página de producción documental prevista. Retiró su mantenimiento y comprobó tres GET del formulario público de acceso: localhost,127.0.0.1 e IPv6, todosHTTP200 con controles esperados. No inició sesión en la aplicación.

La verificación independiente comprobó los seis archivos instalados, doce respaldos originales y doce copias de retorno compatibles. No quedó `app_offline.htm`; Web.config permaneció idéntico. ICWork conservó identidad/ACL y su permiso Modify, sin crear directorios o cambiar permisos. No hubo reinicio del pool, consultas SQL operativas, reparación, reconciliación, reanudación o almacenamiento del lote76 por el agente.

- DLL instalada SHA256: `360224e8985d215c7c5280775c31e1f83b07c7a535d1185a5b291a795b845658`.
- Retorno compatible SHA256: `c36efa42b438265f2a9f0b33607670c42db6fc787c3acf698a51138616269527`.
- Prueba de lectores v3: cierre PREPARADO, consolidación causal, continuidad y restauración.
- DLL anterior7ac4cd6c... conservada como respaldo forense; origen no atribuido. No es el retorno autorizado después de eventos nuevos.
- Evidencia local excluida: `.tmp/doc133-main-deploy-9240a03876c1d9c7ba7041f866d26281/{authorization.json,window.claim.json,deployment-journal.json,result.json,final-verification.json}` y sus respaldos. Sin credenciales.

## Cómo probar manualmente

1. Abrir `http://localhost/GestionDocumental-Docuarchi.net/gestor.aspx`, iniciar sesión en Gestión y recargar con Ctrl+F5 para obtener el JavaScript instalado.
2. En Producción documental → Importar carpetas → Consultar importación, consultar el lote76 en su destino autorizado.
3. Para el archivo9678/documento11455, usar **Revisar documento existente**. La consulta muestra las diferencias actuales; no se deducen de los valores aportados anteriormente.
4. Usar **Comprobar reparación**. Sólo si el servidor acredita el original, esquema, diario y relaciones ofrecerá **Restaurar y verificar** con los textos exactos. Esa confirmación modifica metadatos del documento existente; conserva PDF e IDs y no almacena nuevamente ni reanuda el lote.
5. Si la operación informa resultado pendiente, usar **Consultar resultado de restauración** antes de tomar otra decisión. Si la capacidad no se acredita, conservar el mensaje exacto para diagnosticar la condición; no sustituirla por un UPDATE manual.

La continuidad de otros pendientes tiene sus decisiones separadas: **Revisar pendientes seguros** y levantar únicamente la pausa cuando la capacidad lo permita. Guardar un pendiente requiere otra acción explícita sobre ese archivo.

## Estado de aceptación

Permanecen **66/71 tareas verificadas**. Se conservan abiertas8.6,14.3,14.4,15.3 y15.4: la instalación manual observada no sustituye integración/E2E real, aceptación integral de entrega o resolución del caso existente. Aún no se afirma que11455 esté reparado o10213 almacenado. [Código y pruebas locales](34-RestauracionImplementada.md).
