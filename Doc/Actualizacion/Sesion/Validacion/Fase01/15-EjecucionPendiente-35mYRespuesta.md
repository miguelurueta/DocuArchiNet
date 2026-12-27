# DOC-137 — Próxima ejecución: lectura prolongada y ciclo de ventanas

Estado actualizado del 2026-12-26: **7.4 y 7.2 PASS en sus alcances documentados**. Avance: 32/34. [Consulta SII al regresar](20-RetornoConsultaSII-20261226.md). [Ciclo de ventanas](16-CicloVentanasIIS-20261226.md) y [35 minutos reales](18-SesionProlongada35m-20261226.md).

## 7.2: prueba de 35 minutos reales

La configuración efectiva del IIS propio DOC137SessionLab fue leída sin modificarla: Session InProc, timeout de 10 minutos; Forms con timeout efectivo de 30 minutos y slidingExpiration=true. El valor Forms proviene de la configuración efectiva de IIS, no de asumir que exista un atributo explícito en Web.config.

El arnés preparado reutiliza la confirmación autenticada del PDF 9772. Tras login manual con YADIRA.DUQUE-ABO / WORKFLOW REGISTRO abre el contenedor nativo de consulta, la matrícula de prueba y el visor PDF real. Mantiene diez minutos el documento visible y veinticinco minutos adicionales una pestaña de actividad externa simulada. No consulta el proveedor SII ni acelera el reloj.

Cada minuto registra sólo duración real, fase de sesión, conservación de IDs/criterios/URL del visor y conteo de solicitudes. Observa como booleano la emisión del cookie Forms; no guarda su valor, contraseña ni cookies de sesión. Al regresar exige HTTP 200/active:true, los mismos resultados y el PDF nativo con una página/loadState=success. Termina con logout y heartbeat 401. Si falla conserva el resultado real y ejecuta limpieza de su propia sesión.

Objetivo temporal: 2100000 ms; tope autenticado de seguridad: 2400000 ms, incluyendo preparación y cierre; máximo 500 solicitudes. No cambia el máximo de las corridas anteriores ni sus resultados. El usuario indicó continuar después del plan y listado de pendientes; se ejecutó manteniendo el alcance local de lectura/logout y login manual. No acredita varias horas reales en el portal SII ni reinicios del proceso IIS.

Arnés privado listo para revisar: C:/Users/maum_/source/repos/.tmp/doc137-long-read-35m-20261226.cjs. SHA256: 3cea3aa4204c70c2626a092ce5d334f7fbabece7ab17f773ffbaf2fccafaf372. Manifiesto privado: doc137-long-read-35m-plan.json. Su inicio exige DOC137_LOCAL_E2E_AUTHORIZED=SI y DOC137_LONG_READ_AUTHORIZED=SI. Esta referencia corresponde al arnés preparado. La ejecución posterior usó una copia identificada en el resultado 19, con autorización local y limpieza al finalizar.

## 7.4: ciclo de ventanas del recorrido de sesión

Corrección expresa del usuario: no corresponde incorporar el proceso de respuesta de radicación ni ra_respuesta_radicado a esta prueba. Se retira la solicitud anterior de una tarea desechable y de autorización para seleccionar una tarea o abrir/actualizar su respuesta. La investigación del Page_Load de ese formulario fue una ampliación incorrecta del ensayo; no se ejecutó ese recorrido ni se modificó esa tabla.

La comprobación se limita a los contenedores e iframes de Workflow, consulta documental y sellos SII: conservación de la consulta independiente, desaparición de los iframes al cerrar su contenedor, responsables de renovación y compatibilidad de las guardas existentes. No implica crear, cargar, guardar ni enviar una respuesta de radicación, ni asignar o cambiar tareas para forzar el escenario.

Las cuatro pruebas controladas existentes de la guarda de ventana permanecen como evidencia de compatibilidad del script usado por la ventana que se abre desde Workflow. No acreditan el proceso de negocio de respuestas ni justifican entrar en él. El requisito original de conservar las guardas no se amplía a probar tablas de radicación. La tarea 7.4 se completó posteriormente con el ciclo real de ventanas en IIS, sin la condición añadida por el agente de una tarea real seleccionada; ver 16-CicloVentanasIIS-20261226.md.

## Pendientes y límites

- 7.2: completada con dos corridas independientes: E01 (35 minutos) y E02 (consulta SII tras regreso). Ver 18-SesionProlongada35m-20261226.md y 20-RetornoConsultaSII-20261226.md.
- 7.4: completada en el corte de ciclo de ventanas; sin abrir el formulario de respuestas ni exigir una tarea desechable.
- 7.6: E2E autónoma ejecutada; preparación normal del contexto completada, dos Get y cero Execute. El usuario confirmó haber eliminado el sello 5250: el código de recurso ausente es esperado. La UI muestra undefined y requiere corregir su contrato. Ver 24-E2EAutonomaRecuperacion220615-20261226.md. Repetir con datos adecuados; no restaurar ni reimportar automáticamente.
- 7.7: sólo queda confirmar/probar el enlace público aplicable; no se asume su inexistencia por falta de respuesta.

Las cinco superficies protegidas conservaron sus hashes. El laboratorio seguía detenido al preparar este arnés; no se modificó configuración ni código de aplicación. manual_qa, publicación y cierre de Jira siguen pendientes.
