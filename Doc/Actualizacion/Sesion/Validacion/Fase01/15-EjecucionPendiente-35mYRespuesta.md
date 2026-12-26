# DOC-137 — Próxima ejecución preparada: lectura prolongada y respuesta

Estado del 2026-12-26: **preparada, no ejecutada**. Continúan 30/34 tareas verificadas. No hay un nuevo resultado PASS ni cambio de producto por esta preparación.

## 7.2: prueba de 35 minutos reales

La configuración efectiva del IIS propio DOC137SessionLab fue leída sin modificarla: Session InProc, timeout de 10 minutos; Forms con timeout efectivo de 30 minutos y slidingExpiration=true. El valor Forms proviene de la configuración efectiva de IIS, no de asumir que exista un atributo explícito en Web.config.

El arnés preparado reutiliza la confirmación autenticada del PDF 9772. Tras login manual con YADIRA.DUQUE-ABO / WORKFLOW REGISTRO abre el contenedor nativo de consulta, la matrícula de prueba y el visor PDF real. Mantiene diez minutos el documento visible y veinticinco minutos adicionales una pestaña de actividad externa simulada. No consulta el proveedor SII ni acelera el reloj.

Cada minuto registra sólo duración real, fase de sesión, conservación de IDs/criterios/URL del visor y conteo de solicitudes. Observa como booleano la emisión del cookie Forms; no guarda su valor, contraseña ni cookies de sesión. Al regresar exige HTTP 200/active:true, los mismos resultados y el PDF nativo con una página/loadState=success. Termina con logout y heartbeat 401. Si falla conserva el resultado real y ejecuta limpieza de su propia sesión.

Objetivo temporal: 2100000 ms; tope autenticado de seguridad: 2400000 ms, incluyendo preparación y cierre; máximo 500 solicitudes. No cambia el máximo de las corridas anteriores ni sus resultados. El ensayo todavía requiere autorización explícita de esta duración y login manual. No acredita varias horas reales en el portal SII ni reinicios del proceso IIS.

Arnés privado listo para revisar: C:/Users/maum_/source/repos/.tmp/doc137-long-read-35m-20261226.cjs. SHA256: 3cea3aa4204c70c2626a092ce5d334f7fbabece7ab17f773ffbaf2fccafaf372. Manifiesto privado: doc137-long-read-35m-plan.json. Su inicio exige DOC137_LOCAL_E2E_AUTHORIZED=SI y DOC137_LONG_READ_AUTHORIZED=SI. No se activaron esas opciones ni se inició el sitio para esta preparación.

## 7.4: efectos detectados al abrir una respuesta real

La ventana depende de radicador/WebFormContendorPage.aspx, js/radicacion/WebFormContendorPage.js y radicador/WebFormRespuestaRadicado.aspx. La guarda ya tiene cuatro pruebas controladas PASS; no sustituyen la E2E con una tarea real.

Abrir la página no es necesariamente lectura: WebFormRespuestaRadicado.Page_Load llama Classgestionrespuesta.Actualiza_ruta_workflow_respuesta_radicado. Si falta la vinculación, ejecuta UPDATE ra_respuesta_radicado SET ID_RUTA_WF=..., ID_TAREA_WF=... WHERE ID_RESPUESTA_RADICADO=.... También crea, si falta, Temp_Image/adjuntos_respuesta/{id_respuesta}. Retorna_id_respuesta_radicado sí realiza SELECT; no se le atribuye creación de respuesta.

Seleccionar desde la lista pasa por prevent_lista_tareas → ButtonSeleccionGrupo_Click → Classselecciotarea.Seleccion_tarea_workflow → Asigna_tarea, con ramas adicionales según actividad/configuración. Por eso no se ejecutará como si fuera una consulta de sólo lectura. Primero se necesita identificar una tarea local desechable asignada a la cuenta autorizada y revisar su estado/configuración antes de concretar la selección.

Se solicitó al usuario ID de tarea y autorización para los efectos normales de seleccionarla y abrir su respuesta. La autorización anterior de lectura/logout no se usa para ejecutar escrituras de negocio. No se enviará, guardará ni firmará una respuesta; no se creará una tarea ficticia ni se editará la base para satisfacer el ensayo. Las ramas adicionales de la actividad deben revisarse para ese ID antes de ejecutar.

## Pendientes y límites

- 7.2: autorización de duración y ejecución real; preparada, sin resultado aún.
- 7.4: tarea desechable y alcance de sus efectos; no ejecutada con tarea real.
- 7.6: fixture mutable y autorización específica de recuperación; no cambia su condición.
- 7.7: sólo queda confirmar/probar el enlace público aplicable; no se asume su inexistencia por falta de respuesta.

Las cinco superficies protegidas conservaron sus hashes. El laboratorio seguía detenido al preparar este arnés; no se modificó configuración ni código de aplicación. manual_qa, publicación y cierre de Jira siguen pendientes.
