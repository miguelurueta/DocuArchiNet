# DOC-132: corrección de la interacción mostrada en grabación140117

La grabación del2026-12-04 dura84,90s y muestra lote68/archivo4141, con1021 archivos originales. El usuario propone corregir el nombre y recibe INDICE_GABINETE:551/TEXTO_LEGACY_INVALIDO porque MODELO conserva la comilla. Después modifica MODELO en Corregir índices sin proponer un nombre nuevo; el nombre vigente también conserva la comilla y el servidor rechaza NOMBRE con CONFIGURACION_INVALIDA. El editor presenta controles en línea, estrechos y sin separación. El PASS anterior de120 tareas no acreditaba esa interacción; se conservó como historia y se añadieron20.1–20.6 bajo D-11/RQ-11.

## Causa y cambio

ValidarArchivoIndicesCorregidos capturaba la excepción de ValidarNombreDocumento y publicaba ex.Codigo, que es CONFIGURACION_INVALIDA aunque su incidencia interna contenga TEXTO_LEGACY_INVALIDO o NOMBRE_ARCHIVO_INVALIDO. Se conserva ahora esa causa cerrada y se remapea su campo a NOMBRE, sin mensajes libres de excepción ni cambio de elegibilidad, validación, esquema, hash, transacción o escritor.

El editor reutiliza doc130-name/doc130-name-fields: cada índice, nombre PDF y motivo se presenta en su bloque. Nombre vigente y propuesta se distinguen; el placeholder ya no reproduce el nombre vigente como si estuviera escrito. Copiar nombre vigente para editar requiere pulsación explícita y conserva la comilla hasta que el usuario la cambie. No hay normalización automática. La ayuda indica que un nombre vigente incompatible debe corregirse junto con los índices en la misma confirmación.

Un error NOMBRE con causa conocida muestra la acción concreta y enfoca el nombre PDF, conservando MODELO/motivo/propuesta. También se asigna ese foco cuando un nombre propuesto inválido llega sin lista de incidencias. Se corrigió el selector de foco: una lista CSS de inválido/input devolvía el primer input del DOM, aunque el inválido fuera posterior. El campo enfocado se desplaza al centro. Los resultados inciertos conservan bloqueo, clave y consulta; copiar no confirma ni reenvía.

CSS/API/Vista/controlador comparten revisión doc132-correccion-conjunta-20261204-1. El CSS anterior seguía referenciado con revisión DOC131; la página debe recargarse para obtener los componentes actualizados.

## Evidencia antes/después

| Verificación | Resultado |
| --- | --- |
| Base actual antes del producto |15 pruebas Chromium y19 contratos nativos PASS |
| Reproducción nativa antes del cambio |falló `name cause lost behind generic configuration code: TEXTO_LEGACY_INVALIDO`, alcanzando el catálogo real con consultas dobles |
| Reproducción Chromium antes del cambio |15 anteriores PASS y3 nuevas FAIL: geometría del nombre compartía fila, foco en otro campo y ausencia de aria-invalid para nombre propuesto rechazado sin incidencias |
| Nativo después |19 contratos PASS, con catálogo ampliado para comilla/pipe, causa/campo y cero escritor/checkpoint/históricos intactos |
| Base nativa completa |2/2 PASS, sin HTTP/SQL reales |
| Chromium del editor ampliado |20/20 PASS: escritorio1140px/ancho720px, nombre pendiente y confirmación posterior de ambos, nombre propuesto inválido, copia explícita, caché y los15 anteriores |
| Regresión cliente |55/55 PASS: editor DOC130/132, diagnóstico DOC131 persistente/Chromium y diagnóstico/parada DOC120 |
| Build aislado |cero errores;308 advertencias con códigos/conteos idénticos a la base. DLL activa antes/después del build intacta |

Los nuevos casos no certifican un commit MySQL real sobre4141. Los nativos usan dobles de catálogo/persistencia/escritor y Chromium usa ASMX simulado; se ejecutan componentes reales del módulo, no una reproducción independiente de su lógica. Los rechazos conservan cero escrituras y el positivo sólo confirma cuando el usuario propone ambos valores válidos.

Evidencia excluida `.tmp/doc132-video-20261204-140117/`: overview/detail y frames, native-baseline/red/green/full, browser-baseline/red/green, client-final, doc120-regression y build-summary. Capturas sintéticas: `.tmp/doc130-implementacion/ui/doc132-correccion-conjunta-1140.png`, `doc132-correccion-conjunta-720.png` y `doc132-nombre-pendiente.png`.

## Candidato y entrega

DLL candidata9767127411cc2ed1114b4e9b84c22dd08cd7400b324e3f7411b0bc4aba523b4f; PDB4df79cf9b33b728ba763693d0e2753f3eeb18a3654a48343f6293f24c69d0f03. La DLL encontrada al compilar era526fa9d18a7a956d0f0f4ca0d22a20e28d6af3d6cb8706629205028d98b9cac3 y PDB972a3e391dce0fd8e24b370dab8179f39cbea568509d71ec0b5c9344ed2b8dff, con fecha18:22:41.609Z; difiere de la restaurada al terminar la E2E anterior. No se atribuye esa compilación a un actor ni se descarta: la activación debe respaldar los binarios realmente encontrados. Escritor protegido54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb intacto.

Activación local pendiente de guardar/verificar el candidato y efectuar el reemplazo con cuatro respaldos/ACL, ubicación IIS y ausencia de solicitudes activas. No se ejecutó una nueva E2E real, corrección, recepción, recuperación o almacenamiento de68/4141. No se reutilizan las concesiones consumidas de70/71. La acción sobre el archivo del usuario sigue siendo una confirmación explícita desde la interfaz.

Intento de activación sobre7eb41ae1: comprobación de fuente limpia/pruebas/hashes/candidato/escritor e identificación de ruta IIS PASS. Se detuvo en ACTIVE_REQUESTS_PRESENT_OR_UNREADABLE antes de crear claim, respaldos o reemplazar DLL/PDB. El control independiente de appcmd confirmó ERROR/hresult80004001 en list requests, un worker del pool DefaultAppPool y pool Started; no hay evidencia de cero solicitudes ni se interpreta el error como ausencia de ellas. DLL526fa9d1/PDB972a3e39 permanecen activos. No se detuvieron servicios ni procesos.20.6 sigue pendiente y se solicita pausa explícita de esta aplicación/importaciones para una activación controlada; no ampliar ni reintentar la E2E consumida.

Verificación posterior de contenido servido: cuatro GET sin autenticación, todos HTTP200 y SHA256 iguales a los archivos locales CSS/API/Vista/controlador con revisión nueva; PASS en served-assets.json. Cero SQL/operaciones de negocio por el comprobador. El formulario corregido ya se entrega al recargar; la preservación adicional de causa interna del backend sigue pendiente de activar la DLL candidata. No afirmar activación completa por este PASS de archivos estáticos. La confirmación de la pausa quedó solicitada y pendiente; no detener el pool completo ni modificar otras aplicaciones para suplir la lectura fallida.
