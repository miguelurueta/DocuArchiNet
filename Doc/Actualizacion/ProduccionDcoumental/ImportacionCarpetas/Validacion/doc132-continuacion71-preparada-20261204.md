# DOC-132: continuación preparada sobre lote71

Preparada, sin autorizar ni ejecutar: ventana4241d47b9bb5f9028b0f9345ce17d008. Reutiliza spec/driver DOC111, controles SELECT DOC111/117, conteos/publicación DOC114 y guardián de restauración existente. No crea un runner ni modifica la aplicación para permitir el ensayo. Fuentes/credenciales/diarios de ejecución permanecen fuera de Git.

## Alcance propuesto de17.4

IIS local, cuenta141/empresa2/nivel7, perfil35/publicación56, plan126/lote71/raíz94, A5157 y B5158. Cero perfiles/publicaciones/planes/lotes/expedientes nuevos; cero correcciones, recuperación o recepción repetida de A. Un ALMACENAR de A y un documento como máximo, seguido de una recepción de B. A permanece incierto; no se recupera para conseguir PASS. No mutar68/4134/4135 ni70/5156.

Preflight exclusivamente SELECT antes de activar DLL y repetido antes del único escritor: identidad/propietario, configuración de expediente/listado, dos archivos y origen/bytes/hash, A RECIBIDO/NO_INICIADO rev4, B PENDIENTE/NO_INICIADO rev1, raíz confirmada por intento/identidad, cero ALMACENAR previos/activos, cero correcciones/vínculos y cero documentos físicos. Si cambió cualquier condición, detener sin fabricar ni sustituir recursos. El estado real sigue siendo el último control6351d4785a91; la preparación actual no efectuó otra lectura real.

## Fallo controlado compatible con la persistencia

Overlay temporal únicamente sobre enlace V2 y composición del verificador. Helper compilado exclusivamente mediante targets de laboratorio: claim durable CreateNew antes del recorrido, guardas de raíz/nombre/hash/bytes/actor/empresa/nivel/perfil/versión/lote/raíz/archivo y vencimiento. El verificador físico original se ejecuta una vez y debe devolver true; el helper retiene esa confirmación devolviendo false sólo en esa solicitud. Scope vive en HttpContext.Items y se retira al salir. No se pierde OBSERVAR ni se cambia SQL, escritor, transacciones, DTO, flags HTTP o proyecto productivo.

La persistencia V2 normal debe completar su checkpoint: lote PENDIENTE_VERIFICACION, archivo/intento INCIERTO, intento sin fin y activo. El retorno V2 se prueba mediante SELECT del evento OBSERVAR_RETORNO_DOCUMENTAL por lote/archivo/intento/actor; el intento final contiene ResultadoEfectoImportacion, no el sobre V2. Se exigen un retorno durable y un resultado incierto únicos, además del marker cerrado/no ocupado con una confirmación física verificada y retenida. Una pérdida de transporte o un simple EN_CURSO no acredita el escenario.

Antes de B, comprobar documento/inventario por IDs con controles físicos existentes y título de listado7000000001 distinto del nombre técnico. Consultar independencia y revisión pendiente de B de nuevo. Después de recibir B, A/intento/eventos/retorno/original/índices y raíz deben permanecer iguales; B queda RECIBIDO/NO_INICIADO sin ALMACENAR, publicación intacta y delta de conteos0planes/0lotes/0expedientes/1documento. Sin recuperación automática ni segunda invocación del escritor.

## Pruebas ejecutadas sin negocio real

- 94/94 pruebas locales PASS en seis archivos: continuación, recorrido anterior, binding nativo, reutilización DOC132 y dos suites del guardián DOC117. Incluyen guardas de propietario/hash/corrección/almacenamiento previo, estado EN_CURSO insuficiente, retorno ausente, independencia perdida antes/después del escritor, B recibido por otra intervención, cambio de A y detención antes de B.
- Helper de confirmación ejecutado en .NET con modelos reales: verificador original, retorno false una sola vez, claim previo, alcance ajeno rechazado, segunda invocación impedida, limpieza y ventana consumida sin rearmar. Cero HTTP/SQL/escritor real.
- Caracterización nativa V2 con SQL/escritor dobles en los19 contratos de índices: pérdida OBSERVAR mantiene EN_CURSO; verificador false sí persiste incertidumbre. La corrección de reserva null tiene reproducción previa y180 protocolos/base nativa2/2 PASS registrados en el acta propia.
- Build completo aislado: cero errores y308 advertencias, mismo conteo que producto. Candidato temporal `a35532242741c7218c696abf209b69a3452cfce00961885ba30c4e0c8c94e909`. Definitivo activo `9c265b51a2dc2b5dd9d1ec929904b147eafffe07c59932568f434fddcb872bb9`; escritor protegido `54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb` intactos.
- Ensayo de copias reales únicamente en.tmp PASS: candidato observado, dos respaldos, guardián independiente y restauración tras morir propietario; DLL IIS intacta. Sin autenticación, consultas SQL ni efectos reales.

Evidencia excluida: `.tmp/doc132-null-indices-20261204/continuation-regression-final.tap`, `.tmp/doc132-reception-4241d47b9bb5/build/` y `.tmp/doc132-reception-rehearsal-mrvTPw/result.json`.

## Autorización y límites

La concesión anterior dcf1f5de1a76 terminó STOPPED y no se reutiliza. Hace falta autorización propia para el alcance anterior: una sesión, máximo600HTTP/180SELECT/15min; primer fallo inesperado detiene y cero retry. DLL temporal con dos respaldos/ACL, guardián independiente600s y restauración en finally; guardas de fuente limpia/HEAD/bytes/IIS/ausencia de solicitudes activas antes de activar. Controles MySQL sólo SELECT, secretos sólo en memoria de consola privada.

17.4 y18.20 siguen abiertas,118/120 tareas. Preparación, dobles y compilación no son aceptación E2E; no cerrar/archivar DOC-132 por ellos. La latencia total de un nuevo almacenamiento tampoco está acreditada.
