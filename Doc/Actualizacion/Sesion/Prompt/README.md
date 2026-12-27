# Continuidad de sesión — prompts de implementación por fases

Fecha: 2026-12-23. Plataforma: ASP.NET Web Forms / VB.NET, .NET Framework 4.6.1 y JavaScript existente.

Estos documentos preparan dos implementaciones futuras. Crearlos no implementa el producto, modifica tiempos de sesión ni autoriza efectos en producción.

| Orden | Alcance | Diagnóstico | Prompt |
|---|---|---|---|
| 1 | Workflow, consulta y visores documentales autenticados, importador de sellos SII. Entrega prioritaria acotada al plazo disponible. | [Fase 1](Fase01-Workflow-Consulta/01-Diagnostico.md) | [Implementación fase 1](Fase01-Workflow-Consulta/02-PromptImplementacion.md) |
| 2 | Incorporación de Radicación, otras pantallas de Gestión, RUES y superficies restantes, reutilizando el núcleo verificado de fase 1. | [Fase 2](Fase02-Otros-Modulos/01-Diagnostico.md) | [Implementación fase 2](Fase02-Otros-Modulos/02-PromptImplementacion.md) |

## Cómo utilizarlos

1. Leer el diagnóstico y después el prompt de la fase elegida. Ejecutar únicamente la fase solicitada.
2. Contrastar rutas y contratos contra la rama vigente. Abrir un cambio propio con diseño, especificación y tareas; no reabrir ni editar los DOC-135/DOC-136 archivados.
3. La fase 1 entrega el núcleo común mínimo y su integración prioritaria. La fase 2 recibe sus archivos, contratos, pruebas y límites reales: no presume que el núcleo exista por estar descrito aquí.
4. No convertir el plazo orientativo de dos días en una declaración de pruebas completadas. Las comprobaciones pendientes quedan identificadas por escenario y motivo.
5. Los permisos ya concedidos para una sesión, cuenta o lote histórico no habilitan automáticamente nuevos efectos. Reutilizar cualquier autorización vigente que sí cubra la prueba; preparar el escenario concreto antes de solicitar una autorización que realmente falte.

## Límites entre fases

- Fase 1: una renovación por ventana superior; los iframes cooperan con su anfitrión. Varias pestañas pueden tener un sondeo cada una, con cierre coordinado. La elección de un único líder entre todas las pestañas se evalúa en fase 2, no bloquea la entrega prioritaria.
- No cambiar IIS, Web.config, proveedor InProc, autenticación/2FA completa, esquema de datos ni ClassAlmacenamiento.vb como atajo. La continuidad mediante solicitudes no garantiza conservar InProc ante reinicios.
- La posible tolerancia de 4–8 horas y un límite máximo de jornada son decisiones distintas y no aprobadas. Fase 1 conserva la política vigente; fase 2 debe concretar cualquier cambio de política antes de aplicarlo.
- No confundir sesión autenticada, contexto de módulo/tarea y disponibilidad de SII. Una referencia recuperada no concede permisos ni autoriza repetir una operación.

## Evidencias y antecedentes

Los JSON de [Evidencia](Evidencia/) son caracterizaciones locales del código compilado o del cliente con contextos/callbacks sintéticos. No son una E2E autenticada, una espera real de varias horas ni una inspección de IIS de producción. El manifiesto registra procedencia y hashes.

La [revisión de prompts](Evidencia/revision-prompts.json) registra validación estructural con el perfil `legacy-webforms-vb`, enlaces y revisión de coherencia documental. No es aprobación humana, ejecución del producto ni aceptación de las fases futuras.

El diagnóstico del video local de 32,9 segundos observó error genérico del importador, aviso global posterior y retorno al login; no se incorporan el video, sus fotogramas ni valores de cookies.

Leer también [el prompt histórico del 14 de diciembre](../../../Diagnostico/prompts/prompt-implementacion-manejo-sesion-net-framework.md) y las guías de diagnóstico que cita. Contiene una revisión más amplia de autenticación: usarlo como antecedente, no como ampliación automática del alcance prioritario de estos dos prompts. Conservar las correcciones ya implementadas que se encuentren al revalidar.

El inventario inicial contiene 141 ASPX y dos masters: 134 páginas no declaran master. Incluye superficies públicas, login, visores y descargas; no significa modificar 141 archivos ni extender autenticación a todas ellas.
