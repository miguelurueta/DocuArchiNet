# DOC-135: batería E2E reutilizable de correcciones

Fecha: 2026-12-18. Avance de 16.18; la tarea permanece abierta.

Las comprobaciones que estaban en conductores privados ahora tienen un recorrido repetible en tools/e2e/tests/support/doc135-cabinet-corrections.cjs. doc135-cabinet-readonly.run selecciona esa batería con DOC135_E2E_CORRECTIONS=1. Reutiliza openQuery, query, partialPostbacks, assertDatePresentation y assertVersionReadState; conserva los demás modos y la lista estricta de lecturas del runner.

## Cómo repetir

Desde la raíz del repositorio, en PowerShell y con autorización para el ambiente/cuenta:

~~~powershell
$env:DOC135_E2E_READ_ACTIONS='1'
$env:DOC135_E2E_CORRECTIONS='1'
node tools/e2e/scripts/run-doc135-consulta-gabinete.cjs --manual-login
~~~

Los valores por defecto son https://localhost/GestionDocumental-Docuarchi.net/, yadira.duque-abo, WORKFLOW REGISTRO y MERCANTIL. La batería exige esos valores y READ_ACTIONS antes de lanzar Chrome; un destino/usuario/gabinete/módulo diferente falla con DOC135_CORRECTIONS_SCOPE_REQUIRED. El login manual conserva la contraseña fuera de la evidencia. Sin el nuevo flag, el runner conserva sus recorridos anteriores. Para volver a otro modo quitar DOC135_E2E_CORRECTIONS del entorno. Las salidas se escriben en .tmp/doc135-iis-*/result.json, salvo DOC135_E2E_OUTPUT explícito.

## Recorrido y alcance

1. Menú normal, gabinete autorizado y muestra existente: la prueba exige nombre y matrícula, sin generar datos.
2. Avanzada Igual/Contiene/Rango frente al borrador general Prefijo. Editar/cancelar/reabrir, cambiar tamaño de página y colapsar conservan las reglas del criterio aplicado.
3. Cinco consultas separadas de acento, ñ, apóstrofo, porcentaje y subrayado. Se verifica aceptación y preservación del término; no se certifica collation ni resultados representativos de producción.
4. Una lectura de consulta y una de sugerencias con campo deliberadamente no autorizado atraviesan el validador real. El observador restringido al handler de esa aplicación espera el HTTP real y contrasta código, mensaje completo y referencia con el DOM. Se recupera sin recargar ni borrar registros; las sugerencias no se reintentan automáticamente.
5. Fechas tipadas reales en lista/detalle y Versiones con la fase que devuelvan los datos existentes, en 1280x900, 390x844 y 844x390. Cierre recibe clic y devuelve foco a la fila sin nueva consulta. No se crean versiones para forzar ready/error.
6. Se espera a que finalice el resize de viewport antes de instalar los contadores exactos del helper de postback; diez deltas reales conservan un solo ciclo por solicitud. Reapertura y etiquetas UTF-8 se vuelven a comprobar.

La batería solo altera controles de prueba/estado de lectura en el navegador. El campo inválido se retira al terminar ese escenario. No incorpora endpoints, mocks de respuestas ni cambios al backend, almacenamiento, DLL, Web.config, tablas de BD, framework o controles compartidos. Los logs normales de login/sesión de la aplicación pueden existir: no se afirma ausencia de toda escritura de sesión.

El observador no conserva filas/cuerpos ni mensajes internos. Solo mantiene el error público en memoria para compararlo; result.json registra operación, HTTP, código y coincidencia de referencia. No persiste el nombre/matrícula usados, términos, IDs documentales, cookies o credenciales. El listener se retira en finally y se restaura el viewport original.

## Evidencia de este corte

- Siete pruebas del runner PASS: alcance LOCAL previo al navegador, observación asíncrona de respuestas, descarte de destinos ajenos/cuerpos documentales/excepciones, retirada del listener y controles anteriores de rutas/acciones.
- 136 comprobaciones Chrome/IIS PASS a través del modo nuevo de doc135-cabinet-readonly.run, reutilizando el Chrome autorizado y el login existente. No se declara una ejecución nueva del CLI de login: el conductor privado suministra contexto, contadores y barrera de lecturas al mismo módulo versionado.
- 16 consultas de listado, diez postbacks reales y cero solicitudes POST bloqueadas, diálogos o errores JS. Los dos errores reales son HTTP 200/GAB_QUERY_INVALID, con mensaje y referencia completos verificados en pantalla.
- Fechas: cuatro campos de la muestra disponible; se comprueba lista/detalle en los tres tamaños. Versiones: empty en los tres tamaños, cero filas. Ready/error/respuesta tardía mantienen su evidencia de componente anterior, sin atribuirlos a esta corrida IIS.
- Archivos protegidos intactos; DLL B1C1AC8E51BC52A3EF85820437ECE533D3C51A13ED6515CFECB25EC3F87E9492. Solo se modifican arnés y documentación; no se recompila ni instala producto.

Evidencia privada: C:/Users/maum_/source/repos/_build/doc135-reusable/iis-1797634789208/result.json. Se conservan aparte tres intentos no aprobados: módulo runner antiguo en caché del conductor, resize de viewport contabilizado junto al primer postback y navegación del menú en ventana no enfocada. Se recargó el módulo del conductor, se drenó el resize con dos animation frames y se llevó Chrome al frente antes del menú; los criterios del producto y las aserciones exactas del postback permanecen iguales.

No se repiten las 106 pruebas UI históricas ni la batería SII en este corte de arnés. OpenSpec estricto y diff-check se validan al cierre. 16.17/16.18 continúan parciales: nativeZoom=NOT_EXECUTED y privateDiagnostic=PENDING_16_12_TO_16_14 se registran expresamente. Diagnóstico privado, permisos/cache/concurrencia pendientes, otros consumidores, producción y escala requieren sus propios casos y evidencias.
