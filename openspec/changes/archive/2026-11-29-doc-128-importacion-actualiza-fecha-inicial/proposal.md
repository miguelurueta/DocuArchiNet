## Why

Permitir que el usuario elija una fecha inicial documental fija para todos los expedientes nuevos de una importación por carpetas. Una carpeta llamada ABRIL 2025 no expresa un día; deducirlo o usar el reloj produciría metadatos que el usuario no eligió.

## What Changes

- Añadir el origen IMPORTACION únicamente para CAMPO_EXPEDIENTE:FECHA_INICIAL en la publicación del perfil; cada lote aporta su propio valor.
- Pedir una fecha civil explícita yyyy-MM-dd, mostrarla en la revisión y conservarla por raíz en los JSON existentes de preparación y plan.
- Validar uniformidad global también entre partes segmentadas y conservarla al pausar, reanudar y reintentar.
- Invalidar revisiones antiguas al cambiar fecha, perfil o inventario; preservar creación mediante ValoresPlan, contratos anteriores y huellas históricas.
- Representar la obligatoriedad efectiva de FECHA_INICIAL sin modificar reglas publicadas o históricas por mera lectura.

## Capabilities

### New Capabilities

- `importacion-actualiza-fecha-inicial`: fecha inicial elegida por lote, con transporte, recuperación y compatibilidad controlados.

### Modified Capabilities

No se reemplazan capacidades existentes ni se altera el contrato público de creación de expedientes. El delta se verifica contra los recorridos actuales de perfil/importación.

## Impact

.NET Framework 4.6.1, WebForms, VB.NET, ASMX, JavaScript y MySQL 5.1 existentes. Cambios previstos en modelos/DTOs, resolvedor, preparación clásica/segmentada y editor/ventana. Sin tablas o columnas nuevas, motor, sistema de permisos o runner E2E paralelo.

Almacenamiento y D-RI-07 intocables; no cambiar SII, carga individual, radicación, expedientes existentes, retención, fecha final o auditoría fuera de contratos actuales. No aumentar límites globales ni ejecutar SQL, cargas, sustitución de DLL o despliegue por esta propuesta.

## Fuente y estado

Ticket DOC-128; texto original en [jira-context.md](specs/importacion-actualiza-fecha-inicial/jira-context.md). Decisiones y evidencia técnica en [refinement.md](refinement.md). Inventario único en [Diseno/design.md](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md#doc128-inventario).

Implementación local y compilación real net461 completadas; cobertura local y ventana autenticada documentadas en [evidencia](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md). El usuario autorizó IIS local/cuenta141 y efectos acotados. FI-03, preparación por ambos transportes, calendario y dos importaciones con fechas físicas distintas cuentan con comprobaciones reales; los intentos fallidos y sus continuaciones se conservan. La aceptación aplicable FI-01–FI-14 y la regresión documental se completaron posteriormente por ventanas autorizadas: carga individual, Egresos, rango/herencia y fe2ea769 de respuesta tardía con postflight completo. Estado36/36; [verificación final](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#verificacion-final-doc128). La QA manual visual local de Codex quedó registrada PASS y el gobierno local pasa; [alcance y resultado](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#qa-manual-local-codex). Cambio archivado con especificación principal sincronizada; no se declara firma humana.
