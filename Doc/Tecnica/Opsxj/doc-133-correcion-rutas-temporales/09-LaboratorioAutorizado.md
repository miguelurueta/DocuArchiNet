# DOC-133: laboratorio LOCAL autorizado

Fecha:2026-12-07. Estado del corte: **CONSUMED_STOPPED; ACCESO CORREGIDO**. OpenSpec40/47; tareas7.5/7.7 abiertas. La autorización del usuario habilitó esta ejecución; se detuvo al primer fallo inesperado y no se repite. Una siguiente ventana está preparada sólo offline.

## Alcance y preparación efectiva

Ventana760e28ad20224c58a8ebcdc32ab0d23f. Cuenta141/empresa2/nivel7, perfil24/publicación38. Sitio/pool nuevo DOC133Lab-760e28ad20224c58a8ebcdc32ab0d23f, aplicación GestionDocumental-Docuarchi.net y binding127.0.0.1:8133:localhost. Raíz local excluida de Git: `.tmp/doc133-lab-760e28ad20224c58a8ebcdc32ab0d23f/site`. El instalador conservó DefaultAppPool y las aplicaciones principales.

Se copiaron8494 contenidos declarados del proyecto y dependencias de la compilación aislada, sin copiar App_Data ni datos de ejecución. El enlace externo `.editorconfig` se excluye expresamente. La primera preparación offline se detuvo en ese enlace antes de IIS/SQL y quedó conservada separadamente; no es una ventana real consumida.

Se instaló inicialmente la variante de retorno compatible, SHA256 DLL `1b3e55f3d77c48cd044d2b199630b06d9556fdde449bdc2d9647d5c9e7a07d2e`. La prueba previa de lectores de DLL completas liga ese hash y el candidato a RECUPERAR_PREPARADO_V1/CONSOLIDAR_CAUSAS_V1. GET al formulario y script:200, sin error de configuración/compilación. No hubo login ni consultas SQL de control durante esa comprobación.

La consola privada recibió usuario/contraseña de aplicación y usuario/contraseña SQL de sólo lectura, ocultos y efímeros. Terminó y liberó las entradas; no se guardan `.env`, cookies, tokens ni conexiones. Los artefactos de estado sólo conservan códigos, IDs y presupuestos.

## Resultado real y corrección

Entre23:25:07Z y23:30:09Z la ventana se detuvo en LOGIN con DOC111_LOGIN_TRANSPORT_FAILED:1HTTP/2SELECT/1contexto de navegador, sin autenticación exitosa. Los dos controles iniciales acreditaron la cuenta autorizada y ausencia de la raíz nueva. Cero planes/lotes/expedientes/PDF recibidos/documentos, sin claims nativos ni fixture. No se ejecutaron rollback/concurrencia, cierre, reinicio ni continuidad.

La petición de localhost recibió400 porque resolvió IPv6; el binding del laboratorio sólo escuchaba127.0.0.1. El GET inicial se había dirigido explícitamente aIPv4, por lo que no acreditaba la ruta que usa el navegador. Se agregó exclusivamente `[::1]:8133:localhost` al sitio propio. La comprobación posterior obtuvo200, controles de acceso y opciónGESTOR en localhost/127.0.0.1/::1, sin autenticar. Se conserva este fallo; no se transforma el ensayo en PASS.

El preparador/instalador admite puertos locales8133–8199 y exige los dos bindings de loopback. El host acredita ambos antes de consumir la ventana. La consola comprueba además formulario/opciónGESTOR en las tres rutas antes de pedir secretos. Esto corrige el defecto de preparación y evita consumir otra ventana de autenticación por el mismo problema.

Retorno real PASS: seis archivos con hashes originales compatibles, doce respaldos válidos y ningún app_offline propio. Credenciales liberadas. El sitio y pool del laboratorio quedaron detenidos después de verificar la corrección, conservando configuración/archivos/respaldos. El escritor mantiene su hash y el sitio/pool principal no recibió cambios. Los GET diagnósticos públicos se registran separados del presupuesto E2E; no son sesiones autenticadas ni casos MySQL.

## Recorrido preparado

El provisionador DOC120 compartido crea exactamente una raíz nueva con dos PDF de677bytes, un plan/lote/expediente. Sólo un hermano se almacena inicialmente. El puerto real del repositorio reserva e inicia PREPARADO en el seleccionado sin autorizar/invocar al escritor; conserva la pausa. La integración comprueba cinco rollbacks reales, dos competidores/un ganador, historia durable y preservación del hermano/original. No hay SQL manual para simular o resetear el intento.

Un segundo PREPARADO propio permite comprobar el cierre HTTP por separado de la transacción ya probada. Se recicla exclusivamente el pool aislado, se autentica de nuevo la misma cuenta y se consulta la elegibilidad en UI. Cancelar no envía; cerrar, reanudar y guardar son decisiones separadas con un envío permitido para los IDs/revisiones elegidos. La reanudación no habilita otro almacenamiento implícito. El presupuesto total es un plan/lote/expediente, dos PDF/dos documentos,600HTTP/180SELECT/15min y dos sesiones necesarias para el reinicio. Se conservan todos los recursos; cero efectos sobre76/10213.

La CLI reutiliza la consola privada, spec DOC111, openSession, transporte/CSRF, controles SELECT y leases existentes. El host valida mapping/pool/binding antes de consumir la ventana; el lease y claims nativos impiden repetición. El puente usa la resolución del módulo existente sólo en memoria y fija su huella de ambiente. PREPARE2 requiere integración anterior PASS. Primer fallo inesperado detiene sin retry; un acuse perdido nunca se clasifica como ausencia de efectos.

Paquete de seis archivos, dos respaldos por archivo, ACL conservadas y mantenimiento propio durante reemplazos. Guardián independiente900s. El respaldo real es compatible; protocolos posibles se marcan y sincronizan a disco antes de cualquier efecto. Retorno comprueba hashes y lectores, conserva datos/historia y retira únicamente mantenimiento propio. Ningún retorno al binario previo incompatible.

## Verificación local de este corte

- 70 pruebas de protocolo/lectores/regresión PASS en `.tmp/doc133-laboratory-regression.log`; incluye las tres nuevas guardas de UI/red y las regresiones DOC131/DOC132/ventana PREPARADO.
- 4 entradas nativas/guardas/UI PASS en `.tmp/doc133-laboratory-native-check.log`, incluyendo21 casos causales y guardas de la entrada real, sin conexión.
- 70 entradas PASS después de corregir el binding, en `.tmp/doc133-laboratory-after-binding.log`; incluye regresión causal/guardas reales sin conexión. No sumar con las corridas anteriores.
- Ensayo del conductor de paquete PASS en ventana sintética19a21f3a147657691b8b0bcc7b71e0b3: seis archivos/doce respaldos, retorno certificado y mantenimiento retirado. Sin IIS/SQL en ese ensayo. Artefactos conservados en su `.tmp/doc133-lab-…`.
- Node syntax y parser PowerShell de los tres scripts PASS. La compilación del arnés nativo incluye la preparación acotada y las guardas adicionales. OpenSpec estricto/refinement15/15 PASS.

Las cantidades anteriores se solapan: no sumarlas como casos únicos. El primer ensayo de guardas detectó la normalización faltante de JSON null y se corrigió antes de abrir la consola; su repetición acotada pasó. Las pruebas locales no prueban MySQL real ni cierre HTTP.

## Pendientes

No relanzar la ventana760e28ad20224c58a8ebcdc32ab0d23f. Leer sus `console-state.json`, `progress.json`, `e2e-result.json`, `final-runtime-check.json` y `public-preflight-after-ipv6-repair.json` sólo mediante contratos saneados. No hay references.ndjson ni resultados nativos porque no se alcanzó el provisionador.

Siguiente propuesta concreta: e991938a769c4396bc7f4fff430999d2, LOCAL/141/empresa2/nivel7, `http://localhost:8134/GestionDocumental-Docuarchi.net/`. Directorio propio `.tmp/doc133-lab-e991938a769c4396bc7f4fff430999d2`, paquete/retorno/arnés preparados; estado PREPARED_NOT_AUTHORIZED en authorization-proposal.json. Sin sitio/pool/consola/SQL/negocio de esa ventana. Requiere aprobación propia antes de instalar/ejecutar: mismos máximos un plan/lote/expediente, dos PDF/dos documentos, dos PREPARADO,600HTTP/180SELECT/dos sesiones/15min; conservar recursos, excluir76/10213 y detener al primer fallo. No reutilizar secretos de la ventana anterior.

El congelamiento D-RI-07 conserva el fallo previo DOC132; el escritor permanece SHA25654cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb. No cambiar baseline/escritor para aprobar9.2. Despliegue operativo, lectura/decisiones sobre76/10213, merge, archivo OpenSpec y cierre Jira no están acreditados por este laboratorio.
