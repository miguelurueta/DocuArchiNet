# DOC-137 — Revisión de prueba manual en video

Resultado: los recorridos visibles de Workflow, consulta SII, consulta Mercantil y lectura PDF funcionan sin un aviso de sesión expirada en los fotogramas revisados. El usuario confirmó posteriormente que todos los recorridos probados fueron correctos. La aceptación manual de esos recorridos queda aprobada; DOC-137 conserva pendiente la aplicabilidad del acceso público.

Fuente aportada por el usuario: **Grabación 2026-12-26 213214-pueba-aceptacion.mp4**, 95867198 bytes, duración **97,067 segundos**, 1904 × 974, 30 fps. SHA256: **f3c09f4d76e0fbe91fc81626035507f920ee950c62f9f94ee4d3191e1b7b06b5**. Se revisaron fotogramas distribuidos por toda la duración y muestras densas del cierre de importación. La pista de audio existe, pero no se analizó. El archivo original permanece privado fuera de Git.

| Tiempo | Evidencia visual |
|---|---|
| 00:00–00:10 | Principal autenticado y entrada a Workflow. |
| 00:20–00:27 | Tarea **220615**, un documento SII **RE53 / 3406**, selección y mensaje de preparación validada. |
| 00:29–00:31 | Estado Importando; el modal se cierra y vuelve a la lista. No queda capturado un resumen terminal legible. |
| 00:35–00:40 | Constancia de inscripción renderizada como PDF de una página en Workflow. La lista muestra tres documentos. |
| 00:50–01:00 | Consulta Mercantil por RAZONSOCIAL / Es igual a; contador de cinco documentos y criterio aplicado. |
| 01:10–01:20 | Documento **9062**, PDF visible de dos páginas. |
| 01:30–01:37 | Documento **9063**, PDF visible de cuatro páginas; al volver se conserva la consulta y su contador. |

El sitio visible es localhost/GestionDocumental-Docuarchi.net, sin el puerto 8140 del laboratorio E2E. La grabación no acredita el hash de la compilación instalada. No se atribuye automáticamente a la candidata del laboratorio ni se identifica por imagen un nuevo ID de importación.

## Cierre del modal

El código actual de **importar-servicio-web-ui.js**, mediante executeCreatedIntent → settleAfterResult → shouldCloseAfterResult → closeAfterResult, contempla cerrar el modal después de éxito total, confirmación autoritativa y proyección de documentos en la lista. Por ello, su desaparición en el video no basta para diagnosticar un fallo. Tampoco prueba por sí sola la respuesta recibida, la persistencia de una importación nueva o la ausencia de duplicados. No se modifica ese comportamiento al revisar la grabación.

## Alcance de aceptación

El video sirve como evidencia manual del recorrido normal observado. No muestra caducidad ni aviso de sesión, desconexión, recuperación de intención incierta, inactividad prolongada, TIF, avanzada, exportación, móvil o acceso público. Esos casos no se dan por ejecutados manualmente ni se anulan sus evidencias E2E previas. Las ayudas superpuestas de Chrome/Gemini/Acrobat pertenecen al navegador; no se atribuyen a DocuArchi.

En el corte inicial se incorporó la evidencia sin marcar manual_qa como PASS ni interpretar el nombre del archivo como aprobación completa. La confirmación posterior del usuario, registrada a continuación, completa la aceptación manual de lo probado. Continúan **33/34** tareas; 7.7 conserva pendiente únicamente la aplicabilidad/prueba del acceso público. No se ejecutó una nueva importación, SQL, cambio de IIS, compilación o despliegue durante esta revisión.

[Resumen estructurado](31-AceptacionManualVideoResumen.json).

## Confirmación explícita del usuario

Después de solicitar la aprobación de Workflow, importación SII y consulta documental, el usuario respondió: **«todos fueron correctos»**. Se registra **manual_qa PASS para los recorridos probados**, apoyado en esta grabación y conservando los resultados E2E previos de sesión prolongada/recuperación. No se presenta esa respuesta como una nueva ejecución de pruebas ni como confirmación de acceso público: el video no lo muestra y su aplicabilidad sigue sin resolver. Avance 33/34; no se archiva ni se cierra Jira.

## Corte final de alcance y aceptación

El usuario confirmó «todos fueron correctos» para los recorridos manuales y después precisó «no aplica por ahora consulta publica». Se registra acceso público NO APLICA únicamente para esta entrega, sin declarar una E2E pública ejecutada ni retirar ese módulo del producto. 7.7 completada con la regresión autenticada 12/12 ya acreditada y la exclusión explícita del recorrido público. **34/34 tareas completas; manual_qa aprobado.** Sin nuevas pruebas, cambios de aplicación, SQL, instalación o despliegue. Jira no se cierra ni se archiva automáticamente. Ver 32-CierreValidacionAlcance.md.
