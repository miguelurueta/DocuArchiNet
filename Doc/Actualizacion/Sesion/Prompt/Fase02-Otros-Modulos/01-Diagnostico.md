# Diagnóstico — fase 2: incorporación de módulos y cobertura restante

Fecha: 2026-12-23. Exploración sobre árbol de `origin/main` en `7d233b316afc1721801d43da76683ae8121c8d63`. Es una línea base previa a ambas fases; no acredita que fase 1 esté implementada.

## Por qué es una entrega separada

La prioridad inmediata del usuario es Workflow y consulta documental, incluido el aviso del importador SII. La ampliación al resto incorpora entradas de login, páginas independientes, visores públicos/privados, formularios y descargas con comportamientos diferentes. El trabajo principal es garantizar compatibilidad y cobertura, no copiar un script en todos los archivos.

Leer el [diagnóstico de fase 1](../Fase01-Workflow-Consulta/01-Diagnostico.md). Sus correcciones y pruebas reales, cuando existan, deben convertirse en la línea base de esta fase. La mera existencia de un prompt o de una tarea completada no prueba un contrato operativo.

## Inventario estático reproducido

| Clasificación literal | Recuento |
|---|---:|
| Páginas ASPX versionadas inventariadas | 141 |
| Sin atributo MasterPageFile | 134 |
| Con Masterpage/Principal.Master | 6 |
| Con Site1.Master | 1 |
| Archivos master | 2 |
| ASPX con referencia directa a mecanismos de sesión buscados | 4 |

El [inventario JSON](../Evidencia/inventario-paginas-20261223.json) contiene las rutas y el criterio de búsqueda. Debe recalcularse después de fase 1. No incluye una clasificación exhaustiva de autenticación en tiempo de ejecución ni todos los HTML estáticos/handlers; éstos requieren inspección por host/endpoint. No interpretar 134 páginas autónomas como 134 páginas sin seguridad o 134 archivos a modificar.

Ejemplos de superficies que necesitan clasificación individual:

- Entradas autenticadas: `Defaul/WebFormInicioDocuarchiGestion.aspx`, `workflow/WebPrincipal.aspx`, `Docuarchi/WebFormDaPrincipal.aspx`, `radicador/WebFormRadicacion.aspx` y los accesos reales del login.
- Ventanas/iframes: `workflow/WebFormContenedorPageWF.aspx`, `Rues/WebFormListadoConsultaRue.aspx`, pantallas de Gestión, correspondencia y migración.
- Superficies públicas/mixtas: `Publico/`, `consultaweb/`, `Docuarchi/WebFormDaVisorExternoPublico.aspx`, `Docuarchi/WebFormDaVisorVersionPublico.aspx`, login, recuperación y enlaces compartidos. Un directorio o nombre no decide por sí solo su política.
- Impresión, reportes, exportación y descarga: no convertir una respuesta de archivo o proceso sin DOM en una página con avisos/temporizadores.

## Riesgos y hechos ya comprobados

1. La incorporación en masters sólo cubre las páginas que realmente los usan; los visores pueden abrirse en iframe, pestaña propia o enlace público. Un mismo código puede participar en más de un modo.
2. El heartbeat existente no reconoce directamente todas las identidades de módulo. En una caracterización con contextos sintéticos autenticados e ID sólo de módulo, Gestión y Docuarchi respondieron 200; Workflow y Radicación, 401. Ver [evidencia](../Evidencia/caracterizacion-modulos-20261223.json). Verificar si fase 1 ya corrigió este contrato antes de tocarlo.
3. Las comprobaciones de seis segundos y un minuto conviven. La presencia de varias pestañas/ventanas puede duplicar trabajo. Una deduplicación global sin aislamiento por aplicación/contexto podría mezclar usuarios o entornos.
4. El cliente común actual confunde una pérdida de red seguida de respuesta válida con interrupción que obliga a salir; trata 403 como sesión inválida y no reanuda explícitamente sus timers desde pageshow/online. Son defectos del diagnóstico de origen, no resultados esperados después de fase 1.
5. La sesión general puede estar activa y el contexto Workflow no estar completo. No se deben universalizar las reglas de tarea/ruta/proveedor del importador a todos los módulos.
6. El cierre explícito debe invalidar autenticación, detener renovación y propagarse. No recrear contexto desde una cookie residual ni mezclar preautenticación/2FA con una sesión operativa.
7. InProc y Forms Authentication tienen límites distintos. Cambiar sólo un timeout no conserva el estado ante reinicio. No se inspeccionó ni modificó IIS productivo.

## Contrato de entrada de fase 1 requerido

Localizar sus commits y artefactos de diseño, clases/métodos del núcleo, reglas por módulo, endpoint y adaptadores legacy, códigos/HTTP, carga del cliente, semántica de cierre, cobertura y resultados E2E. Conocer el límite aceptado: fase 1 puede tener un sondeo por cada ventana superior, sin líder único entre todas las pestañas.

Si faltan piezas, identificar exactamente cuáles y conservar las pruebas independientes posibles. No fabricar una implementación de fase 1 ni ejecutar su prompt completo automáticamente. Corregir un defecto mínimo de su núcleo sólo con trazabilidad, regresión de los recorridos prioritarios y sin duplicar reglas.

## Decisiones por completar antes del despliegue global

- Clasificación por ruta y modo: autenticada, pública, mixta, auxiliar delegada o respuesta de archivo. Especificar incorporación/exclusión y prueba para cada una.
- Política de jornada: tolerancia entre solicitudes, renovación deslizante, inactividad y eventual límite absoluto. Cuatro/ocho horas no son valores aprobados. Su adopción requiere una decisión concreta y configuración efectiva revisada.
- Definición de contexto de cada módulo desde servidor. RUES o una consulta pública no deben adquirir una identidad nueva inventada ni heredar automáticamente reglas de Workflow.
- Coordinación entre ventanas: ámbito por aplicación y contexto, mensajes sin información privada, relevo ante cierre/congelación y comportamiento al cambiar de usuario/empresa.
- Necesidad real de un líder único entre pestañas: decidir con conteos de solicitudes y carga. Si no se justifica, conservar un sondeo por ventana superior como límite explícito; no declarar deduplicación global inexistente.
- Compatibilidad de logout y login/2FA para entradas aún no incorporadas. No emitir tickets desde rutas de vencimiento.

## Verificación y límites

La fase global necesita pruebas de regresión por módulos y de exclusiones públicas. Las caracterizaciones incluidas no son E2E de cuentas reales. La E2E de DOC-136 de importación de carpetas y los 25 tests de SII no acreditan cobertura global de sesión.

Su entrega debe mantener las mejoras de fase 1 y comprobar formularios, estudio documental, dos pestañas, ventana huérfana, pérdida de red, suspensión, cierre explícito y cambio de contexto. Configuración global/proveedor fuera de proceso sólo si forman parte de un cambio específico diseñado y autorizado; no usarlos como atajo de incorporación.
