# DOC-132 — Importación: nombre documental, diagnóstico y corrección de índices

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Superficies UI

Editor de perfil: completo o segmentos, separador literal, posiciones visibles desde1 y Quitar extensión; ensayo y revisión presentan resultados escapados del servidor. El título documental sigue separado del nombre técnico y de los índices. No se añaden listas de usuarios ni indicadores globales de activación.

En el archivo recibido, Cambiar nombre corrige sólo el nombre PDF de almacenamiento. Corregir índices muestra campos editables autorizados con histórico/vigente/propuesto, un nombre PDF opcional diferenciado y motivo. Cuando nombre y MODELO son inválidos se confirman ambos en la misma operación. Los controles están en bloques, el campo NOMBRE recibe foco real/centrado al fallar y explica la causa cerrada. Copiar nombre vigente para editar es explícito; no normaliza ni elimina caracteres por sí solo.

Acuse incierto conserva solicitud/clave/borrador y exige consulta antes de otro envío. Confirmar la corrección no almacena ni reanuda. CSS/API/Vista/controlador comparten doc132-correccion-conjunta-20261204-1; cuatro GET sin autenticación acreditaron contenido servido con hashes iguales.

## Validacion visual

Base15 casos Chromium PASS. La interacción de grabación140117 produjo tres fallos nuevos antes del arreglo: geometría, foco y nombre rechazado sin incidencias. Después20/20 casos del editor PASS, incluidos1140/720px, copia explícita, filtros/foco con1021 archivos lógicos, error seguro y confirmación conjunta. Regresión cliente/Chromium DOC120/130/131:55/55 PASS. No son una nueva carga real de1021 PDF.

El usuario comunicó «aprobado el funcionamiento» después de aclarar ambas acciones; aceptación registrada sobre la entrega95d97ded y documentada en ee56a40f. No se infiere de ella que todos los documentos del lote68 hayan finalizado. [Acta visual, despliegue y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-grabacion140117-correccion-conjunta-20261204.md).
