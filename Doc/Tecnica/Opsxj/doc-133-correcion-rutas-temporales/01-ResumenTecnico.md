# DOC-133 — Corrección de rutas temporales

- Ticket: DOC-133.
- Cambio OpenSpec: doc-133-correcion-rutas-temporales.
- Clasificación: cross_cutting (Transversal).
- Estado: implementación parcial verificada localmente; sin aceptación operativa.

## Objetivo

Evitar el fallo de copia temporal bajo .NET Framework 4.6.1 y definir el cierre verificable de intentos PREPARADO sin invocación documental. La ruta corta previene nuevos errores; la recuperación histórica requiere prueba propia y no se obtiene cambiando una ruta solamente.

## Alcance y compatibilidad

El diseño contiene 12 decisiones D-01–D-12, 12 requisitos RQ-01–RQ-12, 50 escenarios y 47 tareas atómicas (5 S y 42 M). Su fuente está en [refinement.md](../../../../openspec/changes/doc-133-correcion-rutas-temporales/refinement.md), con inventario y transiciones en [design.md](../../../../openspec/changes/doc-133-correcion-rutas-temporales/design.md).

Se implementaron trabajo V2 en App_Data/ICWork/<GUID32>/<nombre efectivo>, preflight antes de reservar, lease propietario, recuperación por identidad NTFS/diario/CAS y acciones seleccionadas. GUID32 siempre tiene 32 caracteres hexadecimales; el nombre documental se conserva íntegro. La consolidación causal D-06 sigue pendiente: no se libera una incertidumbre histórica por cerrar un archivo. No se modifica el escritor, nombre efectivo, listado DOC132, originales .bin, snapshots históricos ni esquemas MySQL.

El antecedente LOCAL 76/99/10213/20163 no se ha reconsultado durante esta implementación. El intento puede seguir inelegible y la raíz tiene una incertidumbre anterior que debe explicarse. Los IDs son referencias operativas, no condiciones fijas del producto.

La continuación del usuario inició implementación y verificación local. No se desplegó DLL, reinició IIS, ejecutó SQL operativo ni E2E autenticada. La arquitectura deniega ante evidencia insuficiente. El ensayo de retorno se hizo con seis archivos en un sitio .tmp aislado, sin cargar el binario. MSBuild aislado pasó; el verificador de congelamiento presenta una diferencia preexistente DOC132 y sigue fallando con el escritor intacto. Ver [pruebas](05-PruebasEvidencia.md) y [guía de operación](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/17-doc133-validacion-y-retorno.md).
