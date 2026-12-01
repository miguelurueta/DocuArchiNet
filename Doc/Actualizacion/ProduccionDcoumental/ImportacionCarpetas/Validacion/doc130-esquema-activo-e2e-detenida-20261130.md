# DOC-130 — Esquema verificado, DLL activa y E2E detenida

Continuación posterior: [resultado real del lote63 confirmado por SELECT](doc130-resultado-real-lote63-20261130.md).
El rechazo de fecha y los datos siguientes corresponden a la ventana anterior.

Tras «implementado», se continuó el alcance previamente autorizado de IIS local
HTTPS/GESTOR, cuenta141/empresa2, nivel7/publicación47 y un único PDF sintético.
Ventana nueva `6b6a70e56cd978b0c3d50c0d03e44b7f`, fuentes `b2ca7c80`; conserva
intacta la ventana anterior consumida. No se pidieron credenciales de instalación.

## Resultado real

Las tablas comunicadas como instaladas por el usuario superaron el validador
real del repositorio: dos tablas,14 columnas,12 partes de índices y7 columnas de
FK, con sus tipos, motor, colación y reglas RESTRICT. También se comprobó el índice
por recurso de SQL09. Cinco SELECT de metadatos y uno de identidad completados;
cero DDL. Estos seis controles se informan aparte de los SELECT internos de la
E2E, cuyo total no se instrumentó. La ventana histórica conserva sus dos SELECT.

Se activaron DLL y PDB con dos respaldos verificados de cada archivo y sustitución
atómica conservando ACL. DLL activa:
`718c11bb41b974bc1ecd57fb58064e89d3600bc4fa61b3482755a2b1e355f20f`.
PDB activo: `11d6f6ad4ba8d16b8839adb0c9b917d7e0796abf6eec69c354161cc897f8aece`.
Respaldos y registro de despliegue excluidos en
`.tmp/doc130-implementacion/e2e-continuacion-6b6a70e56cd9/`.

El spec/ejecutor DOC111 existente autenticó la cuenta, comprobó el contrato DOC130
y abrió la importación. Se detuvo en PrepararPlan: HTTP400,
CONFIGURACION_INVALIDA. El postflight SELECT del conductor terminó COMPLETE.
No se creó plan, lote, expediente, documento ni corrección: el rechazo ocurre al
leer el DTO, antes de invocar la preparación. Consola29016, exit2 natural del hijo
a2026-11-30T22:36:39.085Z; credenciales liberadas. Estado CONSUMED_STOPPED, sin
retry ni reapertura automática.

## Causa reproducida y corrección local

El guion DOC130 añadía fechaInicialImportacion al objeto exterior de PrepararPlan.
Ese campo pertenece a cada raíz: raices[0].fechaInicialImportacion.
El DTO exterior solo admite nivelRef/versionId/raices/archivos, y el lector JSON
cerrado rechaza el atributo exterior con CONFIGURACION_INVALIDA.

Se reprodujeron ambas formas mediante PerfilImportacionJson.Leer del ensamblado
activo: la forma exterior produce el mismo código y la fecha dentro de la raíz
se acepta. Cero HTTP/SQL en esta reproducción. La respuesta HTTP original no se
guardó íntegra; la asociación se basa en la forma determinista del guion, el DTO
real y la reproducción local, sin atribuir una configuración inválida al perfil47.

Se corrigió únicamente `tools/e2e/tests/support/doc130-correccion-nombre.cjs`,
siguiendo la ubicación que ya usa runRec en DOC111. Dos pruebas nuevas verifican
la fecha por raíz y la ausencia de fecha en perfiles históricos. Las siete suites
de soporte existentes/ampliadas pasaron131/131. El contrato ASMX y las fuentes de
producto se conservan; no se recompiló ni sustituyó de nuevo la DLL tras corregir
el guion. No se ejecutó otra prueba autenticada después del fallo.

Resumen, reproducción y logs excluidos: execution-summary.json de la ventana,
prove-date-contract-result.json y e2e-date-contract-final.log bajo
`.tmp/doc130-implementacion/`. El cambio sigue31/33: E2E integral y cierre abiertos.
N01 otra cuenta, N02 completo, N03, N04 y N05 no quedan acreditados por esta parada.
Una nueva ejecución necesita continuación manual conforme a la regla del usuario
de detenerse al primer fallo, sin reintentos.
