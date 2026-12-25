# DOC-137 — escenarios autenticados preparados

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Clasificación: cross_cutting.

Estado: PREPARED_NOT_AUTHORIZED. No se inicia login, SQL, SII ni instalación por generar este documento. AGENTS.md exige autorización explícita de ambiente y cuentas para E2E real o carga. Las ventanas de DOC-133/135/136 no se reutilizan.

Propuesta concreta: laboratorio IIS propio DOC137SessionLab en localhost:8140, pool/raíz privados y candidato compilado de esta rama; conservar la aplicación local principal y su DLL. Cuenta propuesta YADIRA.DUQUE-ABO en Workflow, sujeta a confirmación de la cuenta de prueba. Reutilizar tools/e2e/tests/support/authenticated-workflow-session.cjs y Chromium existente. Credenciales efímeras, sin imprimir ni persistir cookies/passwords. No crear repositorios DA ni cambiar configuración productiva.

Primera ventana propuesta: una sesión, hasta 15 minutos y 500 solicitudes HTTP. Sólo navegación, lectura de consulta/visores, heartbeat y logout de esa sesión; el login/auditoría normal puede registrar el acceso. Cero importaciones, mutaciones de tareas o SQL manual. No utilizar IDs antiguos como fixtures autorizadas. Instalar el candidato únicamente en la raíz propia al aprobar; detener/restaurar sólo los recursos del laboratorio, conservando evidencia.

| Escenario | Recorrido a verificar | Estado |
|---|---|---|
| E01 | Lectura real >10 min con sesión local aún activa; documento conservado | Pendiente, requiere ventana real |
| E02 | Regreso desde SII tras ausencia; sin reconstruir identidad | Pendiente, varias horas no acreditadas por reloj virtual |
| E03 | Caducidad/logout real, acción entre sondeos y aviso inmediato | Pendiente |
| E04 | Corte de red, 503 y permiso 403 sin falsa expiración | Simulación Chromium PASS; hospedado pendiente |
| E05 | Cierre principal, iframe destruido y consulta independiente viva | Simulación Chromium PASS; hospedado pendiente |
| E06 | Referencia de intención descartable después de respuesta/sesión perdida | DOM/cliente PASS; requiere autorización separada de datos/efectos, no incluida en la ventana de sólo lectura |
| E07 | Consulta exacta/avanzada, selección, PDF/TIF, descarga/exportación y accesos públicos aplicables | Regresión UI aislada PASS; hospedado pendiente. Definir documentos y exportación antes de ejecutar |
| E08 | Ventana de respuesta conserva guarda de origen/tarea | Fuente legacy conservada; pendiente recorrido autorizado, no enviar respuestas |
| E09 | Conteos reales por responsable y esperas de Session | Reloj virtual PASS; medición real pendiente |

La aceptación manual pertenece al usuario. No marcar E2E ni manual_qa PASS por las pruebas aisladas. Antes de cualquier ventana mutable E06, identificar intención/datos descartables y permisos propios sin repetir ejecución automática ni intervenir tareas aceptadas.

Candidato offline preparado: 8771 copias de archivos, SHA256 DLL cda0e72fb88e0fa4e2399c8f15760782aae481b50af0f278fc7c465769cbff69. Hay 20 referencias Content legacy ausentes tambi?n en la fuente local (archivos temporales, ejemplos y referencias bin antiguas); los once archivos cr?ticos de fase 1 est?n presentes y verificados. La ausencia no se presenta como una validaci?n de arranque IIS. No se cre? sitio/pool, ni se modificaron ACL. El puerto 8140 no ten?a listener al preparar.
