# DOC-131 — Diagnóstico persistente

- Ticket: DOC-131
- Cambio OpenSpec: doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

Captura acotada hasta16KiB/4 puntos/16 incidencias, contexto e IDs comprobados, primera causa conservada y certeza basada en pruebas. Persistencia independiente, AutoEnlist=False, conexión/comandos2s individualmente y cero retry. Lecturas reautorizan propietario/empresa/destino/gabinete; cursor estable tamaño+1. Sin padre solo observaciones sin plan/lote.22 casos nativos dirigidos y regresión completa2/2; puertos en memoria no demuestran transacción MySQL. [Implementación, funciones, evidencias y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-implementacion-local-20261201.md).
