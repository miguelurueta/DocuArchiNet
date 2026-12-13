# DOC-133: preparación operativa y decisión pendiente del congelamiento

Actualización posterior: el usuario aceptó la excepción histórica exacta como D-12-EXC-DOC132-01. La disposición de 9.2 está verificada, con FAIL original conservado y escritor/baseline intactos; **43/47**. [Registro y build nuevo](17-AceptacionHistoricaYBuildVerificado.md). Lo siguiente conserva el corte previo a la aceptación.

Fecha: 2026-12-08. **42/47 tareas verificadas**. Este corte prepara 8.3/8.4 y aclara el bloqueo de 9.2; no activa backend, cambia IIS ni interviene el intento de 10213. La aceptación de laboratorio de 7.7 se conserva; no repetir sus efectos.

## Congelamiento: diferencia exacta y procedencia

El verificador original sigue fallando en dos comprobaciones: archivo protegido `workflow/ClassAlmacenamiento.vb` y función `AlmacenamientoDocumentoProduccionDocumental`. La baseline D-RI-07 procede de `95d7c8d377a960e551b62757c21c50d441e205d5` y no se modificó.

La única diferencia del archivo completo frente a esa baseline son siete líneas añadidas por **DOC-132**, commit `d6fe8b464b581f35a0d9df44d34b4408df53d99a`: dentro del Catch existente, registrar la excepción original si hay captura activa de importación; aislar los errores de ese diagnóstico y conservar el retorno de rechazo del escritor. No se modificó la lógica de almacenamiento en este corte.

El nuevo verificador **complementario** `tools/diagnostico/verify-doc133-storage-provenance.cjs` acredita:

- El bloque aparece una sola vez y, retirándolo sólo en memoria del texto de DOC-132, el archivo completo coincide con la baseline original.
- El escritor actual coincide exactamente con ese commit DOC-132: no hay cambios posteriores introducidos por DOC-133.
- Las demás fuentes/funciones protegidas conservan sus huellas originales. Cualquier cambio adicional en el escritor u otra función protegida se rechaza.
- El resultado sigue siendo `PREEXISTING_DOC132_EXCEPTION_NOT_ACCEPTED`, con `frozenGuardPass=false`, `exceptionAccepted=false` y `deploymentAllowed=false`.

SHA256 del escritor actual: `54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb` en bytes; `dcb99e944a15ac8166d51a69ccfc0e1b0d06ef978965ddae6151185c49eb14d1` con normalización LF. Son representaciones distintas del mismo fuente, no una nueva baseline. El verificador original y su baseline permanecen intactos; el nuevo informe no los sustituye ni transforma el fallo en PASS.

Restaurar esas siete líneas sin otra decisión eliminaría la observación de excepciones absorbidas por el Catch del escritor. Las pruebas DOC-132 cubren la causa tipada, la ausencia de captura, la conservación del retorno y el fallo del propio observador. No retirar esa capacidad ni cambiar sus expectativas para superar el gate.

**Propuesta para decisión del usuario, todavía no aprobada:** aceptar como excepción histórica de D-RI-07 exclusivamente el bloque de siete líneas de ese commit DOC-132, conservar el escritor y la baseline sin cambios y exigir el control estricto de procedencia para impedir diferencias nuevas. La decisión deberá quedar explícita en el criterio de 9.2 y su evidencia: el verificador original conserva su FAIL conocido y no se etiqueta como PASS. Sin esa aceptación, 9.2 y el despliegue permanecen bloqueados. La propuesta no autoriza despliegue ni efectos sobre datos.

La restricción que obliga a decidir está en D-12 de `openspec/changes/doc-133-correcion-rutas-temporales/design.md`: «No tocar workflow/ClassAlmacenamiento.vb ni el baseline congelado»; la baseline añade «Read-only baseline. Do not update to authorize changes to frozen storage». No se infiere una excepción de una autorización genérica de continuidad.

## Paquete principal preparado, sin activar

Paquete `fe9f126d3278b21bd840d26df09dd277`, en `.tmp/doc133-main-package-fe9f126d3278b21bd840d26df09dd277/`, estado **PREPARED_BLOCKED_NOT_AUTHORIZED**.

IIS fue consultado únicamente para verificar que `Default Web Site/GestionDocumental-Docuarchi.net` apunta a `D:\imagenesda\DocuachiNet\DocuArchiNet` y utiliza `DefaultAppPool`. No se reinició ni cambió ese pool. No se comprobó exclusión de actividad: un contador desconocido no acredita cero solicitudes.

Se prepararon seis archivos coherentes: DLL/PDB, los tres scripts de ImportacionCarpetas y la página WebForms que mantiene la versión de caché `doc133-preparado-20261207-1`. Hay copias de lectura del estado actual, candidato y retorno compatible, verificadas por hash, y un snapshot local de ACL. Las copias y sus datos permanecen excluidos de Git.

| DLL | SHA256 |
| --- | --- |
| Presente en el sitio principal | `3875c3166286937ea3e2dd6031c8d5321055dd33d0062fc627367a6a85d050e4` |
| Candidato probado en laboratorio | `df036095ec6436b063cd9b37a4b67bce1b1ee7988cc6a699a7d620c3854ba820` |
| Retorno compatible certificado | `1b3e55f3d77c48cd044d2b199630b06d9556fdde449bdc2d9647d5c9e7a07d2e` |

Los 1.000 inputs de producto siguen coincidiendo con el build aislado ya probado. Candidato y retorno conservan la prueba de lectura de ambos protocolos, ligada a sus hashes. La copia del paquete original es evidencia, **no retorno automático admisible** tras eventos nuevos. Antes de activar habrá que acreditar mantenimiento/exclusión, respaldos y ACL de la ventana, conjunto coherente y retorno compatible; no se instaló ningún lease ni guardián en el sitio principal.

`App_Data/ICWork` no existe todavía en el sitio principal. No aparece una regla explícita de DefaultAppPool en la ACL leída de App_Data; ello no demuestra por sí solo la falta de acceso efectivo, que también puede provenir de grupos/herencia. La creación del directorio y la acreditación de permisos quedan pendientes de la ventana autorizada; no se cambió ninguna ACL.

## Preparación de la relectura 76/10213

Se corrigió el conductor `doc133-preparado-host.cjs`: resolvía la DLL en `tools/bin`; ahora verifica `bin/GestionDocumental-Docuarchi.net.dll` de la aplicación antes de autenticar y antes/después de las operaciones. La regresión demuestra la ruta y rechaza un hash diferente sin depender de un binario presente en el checkout.

El control SQL nuevo `doc133-existing-inspection.cjs` inventaría estado/revisiones actuales, intento y diario, creación confirmada, marcador de incertidumbre de raíz, intentos/archivos aún bloqueados y raíces inciertas. Acota cada conjunto, usa testigo de exceso y proyecta sólo información pública; no persiste documentos ni evidencia SQL privada. Un marcador genérico anterior permanece sin atribución: el inventario no lo transforma en una causa documental conocida. Leer PREPARADO, un ID o un JSON causal no concede elegibilidad ni autoriza cerrar.

Consola privada `417dd7ee488f25cf32f0331bcf354445`: LOCAL, contexto propuesto 141/empresa 2/nivel 7, lote 76/raíz 99/archivo 10213; sólo credenciales SQL de lectura, máximo 20 SELECT/diez minutos desde su recepción, cero HTTP/sesiones de aplicación/mutaciones. Ejecutó **un SELECT** y se detuvo a las 21:57:32 UTC con `DOC133_INSPECT_OWNER_CHANGED`: las referencias del lote/contexto no confirmaron íntegramente el alcance propuesto. No se leyeron archivo, raíz, intento ni diario tras el rechazo y no se ejecutaron efectos. Credenciales liberadas; ventana consumida, sin retry.

El resultado no conserva los valores del contexto discrepante y no identifica qué referencia difiere. No afirmar que haya cambiado el propietario ni que 141 carezca necesariamente de permiso: se comprobó un desajuste del conjunto propuesto, no su causa. La cuenta 141/empresa 2/nivel 7 estaba acreditada para el laboratorio; no debe asumirse para el caso histórico. Es necesario identificar y autorizar el contexto real antes de otra inspección focal o E2E. El diagnóstico histórico del 7 de diciembre no sustituye esa lectura. No se obtuvieron revisiones, elegibilidad ni causas actuales de 76/10213. La evaluación de guardas físicas, exclusión y elegibilidad autenticada necesita además el runtime y la ventana correspondientes; 8.4 sigue pendiente.

## Verificación y pendientes

**121 regresiones PASS**, incluidas las nuevas de procedencia, inventario conservador y ruta del conductor, junto con las 115 anteriores; conjuntos solapados, no sumarlos. Log `.tmp/doc133-operational-readiness-regression.log`. Los dos controles del congelamiento conservan salida de fallo por la diferencia conocida; se registra separadamente de las regresiones del arnés.

Siguen abiertas 8.3–8.6/9.2. El siguiente paso de gobierno es la aceptación o rechazo explícito de la excepción histórica descrita. Después podrá concretarse una ventana de activación, sin heredar las autorizaciones del laboratorio. La lectura actual de 76/10213 debe terminar antes de proponer su cierre o continuidad; no liberar otras causas, limpiar flags por SQL ni ejecutar nuevos efectos para diagnosticar.
