# DOC-133: contexto real 223 y activación principal preparada

Fecha: 2026-12-08. **43/47**. Se avanzó en 8.3/8.4 sin activar el sitio principal ni cerrar/guardar archivos. La elegibilidad física y autenticada de 20163 sigue pendiente; los controles SQL no la conceden.

## Contexto y estado actual por lectura

El control `af8668e55829a815b0f2b3b69d30edca` ejecutó un SELECT de metadatos de lote 76. Las columnas y el contexto documental coincidieron en **usuario 141 / empresa 2 / nivel 223**. La suposición anterior del nivel 7 pertenecía al laboratorio. No hubo discrepancia de usuario o empresa en esta lectura; no se modificó el guardia de la ventana 417 consumida.

Con ese contexto se preparó una ventana nueva, `8d825872ba90b2ed1644310b9a9b3867`. Resultado **READ_COMPLETE_ELIGIBILITY_PENDING**, 11 SELECT, cero HTTP/sesiones de aplicación/mutaciones; credenciales liberadas. Lectura terminada a las 22:33:14 UTC:

| Recurso | Observación |
| --- | --- |
| Lote 76 | EN_CURSO, revisión **5489**, detención solicitada. |
| Raíz 99 | INCIERTO, revisión **4**, expediente **717**, relación **1141**. |
| Archivo 10213 | RECIBIDO / EN_CURSO, revisión **5**, intento activo **20163**, sin resultado documental. |
| Intento 20163 | EN_CURSO, sin fin; evidencia observada PREPARADO. Diario acotado: RESERVAR_INTENTO 130394 e INICIAR_ALMACENAMIENTO_V2 130395. |
| Creación del expediente | Resultado de creación confirmado y concordante con la identidad de la raíz. |
| Archivo 9678 | RECIBIDO / INCIERTO, intento activo **19093**, fase ALMACENAR e intento INCIERTO. |
| Incertidumbre de raíz | Marcador genérico CONSOLIDAR_ESTADO **123447**, anterior al diario de 20163; carece de procedencia causal versionada. |

Los inventarios acotados no excedieron sus límites: dos intentos/archivos aún bloqueados y una raíz incierta. No se infiere que el marcador genérico pertenezca a un intento concreto. La lectura de JSON PREPARADO no demuestra por sí sola ausencia de invocación, identidad física/exclusión ni elegibilidad. Cerrar 20163 no permite prometer la liberación de la raíz ni el guardado de 10213: se conserva el otro intento incierto y el origen no acreditado del marcador. No actuar sobre 9678 por este alcance.

Se conservan los resultados de las ventanas anteriores. Los manifiestos, credenciales efímeras y datos de ejecución permanecen locales excluidos de Git; los informes sólo proyectan referencias, estados y códigos saneados.

## Activador principal preparado y ensayado

Ventana **e9b84079ff7b3dea4f2fc368d5831332**, estado PREPARED_NOT_AUTHORIZED, basada en el paquete fe9f126d3278b21bd840d26df09dd277. No existe autorización o claim de ejecución real. Comprobación local:

```powershell
node tools/e2e/scripts/run-doc133-main-deployment.cjs --check .tmp/doc133-main-deploy-e9b84079ff7b3dea4f2fc368d5831332/deployment.json
```

PASS: seis archivos, 1.000 inputs de producto conservados, excepción D-12 aceptada y ambos lectores ligados a las DLL. El manifiesto también liga por SHA256 nueve fuentes del ejecutor/guardián/helpers y el registro de aceptación. Un cambio exige preparar/revisar las huellas antes de autorizar la ventana; no se amplía automáticamente su alcance.

IIS leído: `Default Web Site/GestionDocumental-Docuarchi.net`, carpeta principal del repositorio, `DefaultAppPool` con identidad **ApplicationPoolIdentity**; bindings HTTP80/HTTPS443. La identidad virtual IIS APPPOOL\DefaultAppPool y la regla Modify heredable se resolvieron sólo en memoria. No se creó ICWork ni se cambió ninguna ACL.

### Alcance propuesto para autorización

- Activar permanentemente los seis archivos del paquete principal, con mantenimiento propio de la aplicación y máximo **900 segundos**.
- Crear únicamente `App_Data/ICWork` y asignar/verificar Modify heredable para **IIS APPPOOL\DefaultAppPool**, rechazando puntos de reanálisis o reglas Deny. El informe distingue ACL comprobada de un ensayo de escritura del runtime, que no se ejecuta en esta ventana.
- Tomar dos respaldos de los originales y dos copias del retorno compatible por archivo, conservar bytes/ACL y comprobar hashes.
- Realizar como máximo **tres GET públicos**, sin login ni consultas SQL del ejecutor, y sin cerrar, reanudar, recibir o almacenar recursos documentales.
- No reiniciar DefaultAppPool ni cambiar la configuración IIS o permisos de carpetas ajenas. Si ICWork se creó antes de un fallo, se conserva y se informa para revisión.

La autorización del despliegue es independiente de la excepción D-12 y de las lecturas SQL. No ejecutarlo por una concesión histórica del laboratorio.

### Exclusión y recuperación

El conductor valida alcance, mapeo/identidad de IIS, fuente, paquete y autorización propios antes de comenzar. El guardián independiente debe confirmar su PID y liberar el bloqueo de preparación antes de crear mantenimiento. Sólo después de tres muestras consecutivas de exclusión se permite copiar.

AppCmd devolvió una salida vacía sin éxito durante la preparación; una prueba coordinada de tres GET públicos pasó y, con el worker activo, AppCmd devolvió `0x80004001`. Ese monitor no acredita la exclusión. Se verificó en vivo el proveedor WMI `root/WebAdministration:AppDomain`: observó exactamente esta aplicación y su ruta física. El helper final devolvió count=1/source=IIS_WMI_APPDOMAIN antes del mantenimiento.

Durante la activación, con mantenimiento propio conservado, el conductor exige tres observaciones consecutivas sin el AppDomain de esta aplicación. El resto de aplicaciones del pool queda fuera del alcance. Una ruta física distinta o un estado WMI no interpretable bloquea; si el proveedor no está disponible, sólo se admite la ausencia de todos los procesos w3wp confirmada por el sistema operativo. No se deduce cero de un contador fallido ni se instalan componentes para forzarlo. El lector de solicitudes conserva pruebas de rechazo de XML con errores y datos desconocidos. La observación de preparación no acredita exclusión futura: se repite al ejecutar.

La transición y la recuperación usan un bloqueo de paquete entre procesos. La muerte del propietario permite recuperar el bloqueo abandonado; un propietario vivo no se sobrescribe. Si se interrumpe la copia antes del commit durable, el guardián completa los seis archivos del **retorno compatible certificado** y retira sólo su mantenimiento. No restaura la DLL original incompatible. Si no se llegó a cambiar el paquete, conserva los originales. Cambios externos o mantenimiento ajeno detienen la recuperación sin sobrescribirlos.

Un COMMITTED durable exige los seis hashes candidatos y un guardián vigente; después se retira el mantenimiento y la instalación queda permanente. La muerte posterior del propietario no revierte la instalación. Si falla la comprobación pública después de ese commit, se informa **COMMITTED_PUBLIC_CHECK_FAILED** y se conserva el candidato para revisión, sin downgrade silencioso. Esa situación no acredita 8.3 como completa.

## Pruebas y pendientes

El ensayo en `.tmp` ejecutó propietario y guardián en procesos independientes: el propietario murió abruptamente tras la tercera sustitución, dejó el bloqueo abandonado y el guardián recuperó el conjunto compatible completo. Otros casos acreditan commit permanente, rechazo sin exclusión, propietario/guardián incorrectos, corrupción de fuentes/retornos, mantenimiento ajeno, cambio externo y plazo agotado. El ensayo detectó y corrigió una carrera entre publicar GUARD_READY y liberar el bloqueo antes de usar el ejecutor real.

**138 regresiones PASS**, junto con los controles de contexto y los anteriores de DOC133/DOC131/DOC132, en `.tmp/doc133-main-activation-regression-final.log`. No sumar grupos solapados. El primer ensayo del lector PowerShell necesitó la misma política de ejecución limitada al proceso que ya emplea el conductor; no se cambió la política global.

8.3 permanece pendiente de autorización y ejecución. 8.4 dispone de contexto/estado SQL actuales pero requiere elegibilidad autenticada y guardas físicas del runtime. 8.5/8.6 conservan sus límites y decisiones separadas; el archivo 9678 y el marcador genérico no se liberan para hacer avanzar 10213. No repetir efectos del laboratorio 77 ni cerrar/archivar el cambio por esta preparación.
