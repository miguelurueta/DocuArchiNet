# DOC-132: ventana de índices detenida antes de corregir

Ventana `1ff025d7f36241bd6c0aeddc54cbbfe2`, autorizada expresamente por el usuario sobre el plan preparado. Estado CONSUMED_STOPPED, sin retry. IIS local, cuenta141/empresa2, nivel7/gabinete43; fuente/driver en `5a1420111b08b11009acd13046970927e1488aed`, DLL `4f0dae2011cedb695396820cca79b0793fc2cd56c0919ef926086db2220c51c9`. No repetir el productor ni su consola. La aceptación18.19 sigue pendiente.

## Resultado real

| Recurso / control | Resultado |
| --- | --- |
| Perfil/publicación nuevos |35/56 |
| Plan/lote/raíz/archivo |124/70/93/5156 |
| Nombre recibido | `225-DOC132-7000000000-MODELO'PRUEBA.pdf` |
| Controles finales |POSTFLIGHT y SOURCE_POSTFLIGHT COMPLETE |
| Conteos iniciales→finales |planes0→1; lotes0→1; expedientes43→44; documentos917→917 |
| Presupuesto consumido |266HTTP,28SELECT, una sesión; stopped=true |
| Resultado de consola |STOPPED, secretos liberados |
| Código publicado original | `DOC111_REC_FAILED` |

El log local de IIS muestra upload y dos `AvanzarLote` HTTP200, seguidos por `ConsultarCorreccionIndices` HTTP200 con31303ms y Win32=64. La consulta tenía un límite de30000ms en el driver. La interrupción de la conexión y el exceso de esa espera explican la parada en esta frontera; el sobre original del runner no conservó el detalle del transporte. No atribuir por ese código genérico un fallo funcional a la corrección ni presentar su HTTP200 tardío como respuesta recibida por el cliente. No hubo `CorregirIndicesArchivo` ni solicitud de almacenamiento en el recorrido; el conteo final no añadió documentos.

Las lecturas posteriores fueron exclusivamente de archivos locales de evidencia y log IIS, con salida limitada a operación, fecha, estados y tiempo; ninguna conexión SQL, HTTP autenticada ni efecto nuevo. La lectura del log activo requirió apertura compartida; no se repitió la E2E. Credenciales y cuerpos HTTP/SQL no se guardaron. Datos excluidos en `.tmp/doc132-indices-window-1ff025d7f362/`.

## Corrección del runner y continuación preparada

La espera de consulta y confirmación de índices pasa a90s sólo cuando coinciden ventana DOC132, concesión de índices, lote y archivo autorizados. Mantiene un envío, maxRetries=0/maxRedirects=0; el resto conserva sus esperas. El catch de la spec ahora usa el clasificador DOC132 y distingue `DOC111_INDICES_TRANSPORT_LOOKUP` / `DOC111_INDICES_TRANSPORT_CORRECTION`, en lugar de perder el detalle como REC_FAILED. La evidencia histórica anterior no se reescribe con un código que no emitió.

Selector DOC132 versión6 sobre el mismo CLI/spec/driver: continuar exclusivamente35/56/124/70/93/5156 con ventana nueva, una corrección conjunta de MODELO/nombre y un almacenamiento pendiente. Cero perfiles, publicaciones, planes, lotes, expedientes, PDFs o recepciones nuevos; sin reconciliación ni replay. Conserva600HTTP/180SELECT/una sesión/15min, primer fallo inesperado detiene/sin retry. Su ejecución requiere autorización específica posterior; no hereda la autorización consumida.

Preflight SELECT y revalidación del archivo exigen propietario/empresa/nivel y configuración publicados, original recibido y hash/bytes del fixture, valores históricos esperados, efecto NO_INICIADO, cero correcciones/versiones previas, cero vínculos de índices, cero intentos de almacenamiento/incorporación y ausencia de documento. Un cambio concurrente o evidencia incompatible detiene antes de mutar. La corrección se confirma explícitamente con capacidades/revisiones actuales; el almacenamiento ocurre una sola vez y su control usa los IDs conocidos DOC117. Reutiliza el comprobador de vínculo/historia/cursor/reapertura del productor, y vuelve a leer ambos perfiles sin alterarlos. Conteos finales sólo permiten un documento nuevo.

124/124 pruebas locales PASS en las ocho suites del [plan original](doc132-indices-e2e-plan-20261203.md), nueve casos adicionales respecto de115. Cubren espera/transporte y su diagnóstico, continuación completa con dobles, rechazos por intento/corrección existente, fallo en corrección o almacenamiento sin retry, autorización adicional/IDs exactos, preflight y CLI. Log excluido `.tmp/doc132-indices-20261203/e2e-continuation-protocol.tap`. No certifican una segunda ejecución real. No cambió código de producto VB/JS/SQL ni DLL; progreso113/116 y tareas17.4/18.19/18.20 pendientes.

Continuación posterior autorizada y ejecutada:36b19e9241cd corrigió conjuntamente y añadió un documento, pero perdió el acuse de ALMACENAR por331,6s frente a180s. No repetir ese comando. [Estado actual y control SELECT preparado](doc132-indices-almacenamiento-acuse-pendiente-20261204.md); la aceptación sigue pendiente. La preparación descrita antes es histórica.
