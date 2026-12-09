# DOC-133: activación principal verificada y consulta preparada

Fecha de ejecución: **2026-12-09 UTC / 2026-12-08 America/Bogota**. Estado **44/47**, tarea 8.3 completada. La aplicación principal está activada; 8.4–8.6 conservan su estado pendiente. No se cerró, reanudó ni almacenó ningún recurso del lote 76.

## Despliegue autorizado y resultado

La respuesta del usuario «autorizado» aprobó la ventana **e9b84079ff7b3dea4f2fc368d5831332**, propuesta en el corte 18: seis archivos permanentes, mantenimiento propio de hasta 900 segundos, ICWork/Modify y hasta tres GET públicos, sin login, SQL operativo del ejecutor ni reinicio del pool. Código de partida: **32a52d89**; paquete **fe9f126d3278b21bd840d26df09dd277**.

El ejecutor terminó **PASS / COMMITTED**, con commit del diario a **02:29:18.466 UTC** y finalización a **02:29:35.854 UTC**. Aplicación verificada: `Default Web Site/GestionDocumental-Docuarchi.net`, ruta física de la carpeta principal del repositorio y `DefaultAppPool` con `ApplicationPoolIdentity`. No se reinició el pool compartido.

| Comprobación | Resultado |
| --- | --- |
| Exclusión durante mantenimiento propio | Tres observaciones WMI AppDomain consecutivas con cero para esta aplicación. No se interpretó AppCmd fallido como cero solicitudes. |
| Paquete activo | Seis SHA256 coinciden: DLL, PDB, tres JavaScript y página de Producción. |
| ACL de archivos | SDDL de cada archivo activo coincide con su respaldo original. |
| Respaldos | Dos originales y dos retornos compatibles por archivo; ambas familias verificadas. |
| ICWork | `App_Data/ICWork` creado; Modify heredable para `IIS APPPOOL\DefaultAppPool`, sin Deny. No hubo ensayo de escritura bajo la identidad del runtime. |
| GET públicos | localhost, 127.0.0.1 y ::1: **200**, controles actualizados y módulo Gestor comprobados; tres de tres solicitudes permitidas. |
| Final | Sin mantenimiento propio residual; diario COMMITTED. Cero sesiones autenticadas, SQL del ejecutor o acciones documentales. |

La DLL activa tiene SHA256 **df036095ec6436b063cd9b37a4b67bce1b1ee7988cc6a699a7d620c3854ba820**. El retorno compatible certificado conserva SHA256 **1b3e55f3d77c48cd044d2b199630b06d9556fdde449bdc2d9647d5c9e7a07d2e** y lectura de los protocolos nuevos. La DLL anterior queda como evidencia forense: **no usarla para retornar después de cierres nuevos**. El commit del despliegue es permanente; no ejecutar de nuevo la ventana consumida ni su preflight anterior, que esperaba ICWork ausente y los bytes previos.

Evidencia local excluida de Git: `.tmp/doc133-main-deploy-e9b84079ff7b3dea4f2fc368d5831332/`: `authorization.json`, `result.json`, `deployment-journal.json`, `final-verification.json`, `final-acl-verification.json` y respaldos. La comprobación final independiente dio **PASS_DEPLOYED**: candidato, originales, retorno, lectores y seis ACL verificados. Los GET públicos no acreditan el recorrido autenticado ni ausencia de consultas internas del servidor.

Se conserva D-12-EXC-DOC132-01: escritor/baseline intactos y FAIL histórico original visible. Las 138 regresiones del activador acreditadas en el corte 18 preceden a la activación; no se atribuyen a una repetición posterior.

## Consulta de elegibilidad preparada, sin autorización

Ventana nueva **49a22bc05eb57def8646bcbc44dadd79**, `EXISTING_PREPARED / INSPECT`, estado **PREPARED_NOT_AUTHORIZED**. URL `http://localhost/GestionDocumental-Docuarchi.net/`; usuario **141**, empresa **2**, nivel **223**; lote **76**, raíz **99**, archivo **10213**, intento **20163**; revisiones esperadas **5489 / 5** y SHA256 de la DLL activa indicado arriba. Si cambiaron, detener sin actualizar automáticamente el alcance.

El ejecutor compartido DOC111 reutiliza login, CSRF, presupuesto, lectura SELECT y lease consumible. Máximos: **180 SELECT RA/DA, 600 HTTP, una sesión y 900 segundos**, con **50 páginas por snapshot**, compartidas entre las tablas protegidas, 100 filas más lookahead por página. Un límite agotado o cualquier fallo detiene; no ampliar, reintentar ni reutilizar la ventana. Se consume incluso ante un SELECT fallido. Las cuentas y contraseñas se recogen únicamente en la consola privada y se liberan al terminar; no se guardan cookies, trazas ni conexiones.

Sólo se permite consultar; cero cierre, reanudación, almacenamiento, recepción, plan, expediente o documento nuevo. No cambiar IIS, ACL o pool en esta ventana. El perfil mantiene campos de compatibilidad del conductor (`versionId`, `rootNames`, `pdfFixture`, `expectations`) que **INSPECT no usa**; no representan la publicación, los nombres ni valores del lote 76 y no habilitan creación de fixtures.

```powershell
node tools/e2e/scripts/run-doc111-importacion-carpetas.cjs --profile .tmp/doc133-eligibility76-49a22bc05eb57def8646bcbc44dadd79/profile.json --scenario EXPEDIENTE --prepared-recovery-window .tmp/doc133-eligibility76-49a22bc05eb57def8646bcbc44dadd79/window.json --check
```

La preparación y `--check` no autentican ni consultan bases reales. La ejecución real requiere autorización específica del ambiente y la cuenta según AGENTS.md; la concesión de e9 excluía autenticación.

El informe ahora conserva el DTO cerrado de diez campos de `ConsultarRecuperacionDocumentoV2`: referencias, revisiones, fase observada, creación confirmada, disponibilidad y motivo públicos. Se rechazan propiedades extra, motivos/fases desconocidos, revisiones ajenas o disponibilidad incoherente antes de cualquier cierre. El saneador conserva una decisión negativa válida sin interpretarla como un fallo técnico ni revelar texto privado. Los informes históricos guardados permanecen intactos.

**La consulta es indicativa.** PREPARADO_CANDIDATO no adquiere exclusión física NTFS ni autoriza una mutación. Las guardas físicas se adquieren y revalidan en una ventana CLOSE propia. Los controles de lectura comparan antes/después, documentos, hermanos y pausa; PASS de INSPECT significa lectura inalterada, no cierre realizado ni aptitud futura garantizada.

La lectura SQL anterior 8d825872 acreditó además **9678/19093 INCIERTO** y el marcador genérico **123447**, anterior al diario de 20163 y sin atribución causal. Se conservan ambos: no se promete liberar raíz 99 o guardar 10213 al cerrar 20163, ni se autoriza intervenir 9678. Para completar 8.4 debe incorporarse el resultado autenticado y explicarse el alcance temporal de las otras causas; 8.5/8.6 necesitan sus decisiones y permisos propios.

## Verificación local de esta continuación

Las **12 pruebas** de `tests/doc133-e2e-window.test.cjs` pasan: lectura positiva y negativa, contrato cerrado, saneamiento, parada antes de mutar, ausencia de productores, presupuestos, ventana consumida y conservación de hermanos/pausa. Una corrida conjunta con `doc111-importacion-carpetas-client`, `doc131-e2e-reuse` y `doc133-api` dio **54 PASS**. Se volvió a verificar el grupo de 12 después de admitir espacios/ANSI del reporter y exigir elegibilidad en el resultado saneado. No son pruebas autenticadas.

El comando `--check` de la ventana49a dio **PASS / REAL_EXECUTION=false**. `openspec.cmd validate doc-133-correcion-rutas-temporales --strict` y `git diff --check` pasan. No se recompiló ni reinstaló producto para estos cambios del informe E2E y la documentación; la DLL desplegada conserva su hash certificado.
