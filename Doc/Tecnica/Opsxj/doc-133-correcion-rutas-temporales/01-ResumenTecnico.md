# DOC-133 — Corrección de rutas temporales

- Ticket: DOC-133.
- Cambio OpenSpec: doc-133-correcion-rutas-temporales.
- Clasificación: cross_cutting (Transversal).
- Estado: refinamiento técnico; implementación sin iniciar.

## Objetivo

Evitar el fallo de copia temporal bajo .NET Framework 4.6.1 y definir el cierre verificable de intentos PREPARADO sin invocación documental. La ruta corta previene nuevos errores; la recuperación histórica requiere prueba propia y no se obtiene cambiando una ruta solamente.

## Alcance y compatibilidad

El diseño contiene 12 decisiones D-01–D-12, 12 requisitos RQ-01–RQ-12, 50 escenarios y 47 tareas atómicas (5 S y 42 M). Su fuente está en [refinement.md](../../../../openspec/changes/doc-133-correcion-rutas-temporales/refinement.md), con inventario y transiciones en [design.md](../../../../openspec/changes/doc-133-correcion-rutas-temporales/design.md).

Se proyecta trabajo V2 en App_Data/ICWork/<GUID32>/<nombre efectivo>, preflight antes de reservar, lease propietario, recuperación por identidad NTFS/diario/CAS, consolidación causal y acciones seleccionadas. No se modifica el escritor congelado, nombre efectivo, listado DOC132, originales .bin, snapshots históricos, recuperación positiva ni esquemas MySQL.

El antecedente LOCAL 76/99/10213/20163 no se ha reconsultado durante este refinamiento. El intento puede seguir inelegible y la raíz tiene una incertidumbre anterior que debe explicarse. Los IDs son referencias operativas, no condiciones fijas del producto.

No hay implementación, despliegue, E2E autenticada ni efecto operativo nuevo en esta entrega. Autorizar refinamiento no autoriza recuperar el lote ni almacenar el archivo. La arquitectura admite denegar con evidencia insuficiente y conservar los documentos existentes.
