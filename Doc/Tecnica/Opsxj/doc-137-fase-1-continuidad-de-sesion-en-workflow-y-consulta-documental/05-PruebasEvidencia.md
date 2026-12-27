# DOC-137 — Pruebas y evidencia

- Ticket: DOC-137
- Cambio OpenSpec: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental
- Clasificacion: cross_cutting

## Evidencia requerida

34/34 tareas completas y manual_qa aprobado explícitamente por el usuario. El acceso público NO APLICA a esta entrega por su confirmación. Regresión inicial 659/659; fixtures compiladas de sesión 100 y diagnóstico SII 177 aserciones aprobadas; tras corregir la presentación/alias de recuperación, 26/26 regresiones dirigidas, incluidos tres casos de DOM Chromium. Compilación final aislada SHA256 c52b413e477c02776cb04255b53515f9e1cd05b4d48d026fc1c535ac9d3937e3, sin instalar en el runtime principal.

La revisión final compara el producto y los tests con adb1dfa8: no cambiaron después de la última implementación probada. Esta comparación conserva la trazabilidad de las evidencias; no se presenta como una ejecución nueva. [Revisión final](07-RevisionFinal.md).

## QA/E2E WebForms

- Sesión prolongada: 2100009 ms reales, PDF y consulta conservados, 73 renovaciones, logout/401. [18-SesionProlongada35m](../../../Actualizacion/Sesion/Validacion/Fase01/18-SesionProlongada35m-20261226.md).
- Retorno SII: corrida separada de 65000 ms y consulta real de tarea 220615. [20-RetornoConsultaSII](../../../Actualizacion/Sesion/Validacion/Fase01/20-RetornoConsultaSII-20261226.md).
- Consulta/visores: 12/12 autenticados; transporte 4/4, PDF real y TIF 9790, exportaciones y móvil. [11-PDFYTransporte](../../../Actualizacion/Sesion/Validacion/Fase01/11-PDFYTransporte-20261226.md).
- Logout ante fallo de auditoría: fixture IIS desechable invoca método compilado real ante conversión inválida antes de SQL; no simula caída de base de datos. [13-LogoutAuditoriaYRespuesta](../../../Actualizacion/Sesion/Validacion/Fase01/13-LogoutAuditoriaYRespuesta-20261226.md).
- Ciclo de ventanas: 6/6, sin abrir negocio de respuesta de radicación. [16-CicloVentanasIIS](../../../Actualizacion/Sesion/Validacion/Fase01/16-CicloVentanasIIS-20261226.md).
- Recuperación: 26/26, referencia inicial controlada sobre intención existente/documento 5251, primera respuesta Get perdida y segundo Get real; cero Create/Execute. [26-Recuperacion5251](../../../Actualizacion/Sesion/Validacion/Fase01/26-Recuperacion5251Verificada-20261226.md).
- Manual: video aportado y aprobación explícita del usuario. [30-AceptacionManualVideo](../../../Actualizacion/Sesion/Validacion/Fase01/30-AceptacionManualVideo-20261226.md).

No se extrapolan estos resultados a varias horas reales en SII, suspensión/reciclado IIS, nueva ejecución interrumpida o E2E pública. Las incidencias y corridas detenidas permanecen en sus informes. Sitio/pool de laboratorio detenidos al terminar, sin despliegue productivo. [Corte de alcance final](../../../Actualizacion/Sesion/Validacion/Fase01/32-CierreValidacionAlcance.md).
