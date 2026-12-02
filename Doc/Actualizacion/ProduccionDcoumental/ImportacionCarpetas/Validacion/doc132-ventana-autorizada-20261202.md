# DOC132 — IIS y ventana real autorizados

El usuario autorizó actualizar IIS local y ejecutar la E2E DOC132 con cuenta141/empresa2. Esa autorización se aplica a la ventana nueva `876a7cd8127c9362913f041c9271ee60`; no reutiliza autorizaciones consumidas.

## Activación

Verificación de IIS mediante appcmd: `Default Web Site/GestionDocumental-Docuarchi.net` apunta al repositorio principal. Candidato DLL SHA256 `8f38b4e39da21651121f6fe49ddf06f92c6d97d8c5f9a41d1cabee3136cbf59a`, PDB correspondiente. Activación PASS, permisos ACL conservados y cuatro respaldos verificados en `.tmp/doc132-implementacion-20261202/activation-authorized/`. La entrada HTTPS respondió HTTP200 sin autenticación. Esto acredita activación, no aceptación E2E.

## Alcance preparado

Runner CLI/spec DOC111 existente con selector opcional `--listing-profile`. Reutiliza sesión, consola, transporte sin retry, carga, controles de plan DOC114, ejecución individual DOC130, comprobación física DOC117 y presupuesto DOC131. Se crea una copia descartable del perfil26/publicación40, tras comprobar su contenido y permisos; no se modifica la fuente. Configuración nueva: segmentos internos1,3, separador `-`, quitar extensión.

Un perfil/publicación nuevos (máximo cuatro mutaciones administrativas), un plan/lote/expediente/PDF/documento, una corrección técnica y una reconciliación. Un PDF sintético de677 bytes se importa como `001-79-2026-CLIENTE.pdf`; el objetivo esperado es `79-CLIENTE` y la corrección técnica `001-79-2026-CORREGIDO.pdf`. El índice14 mantiene su vínculo al ID del expediente confirmado. Cero DDL, permisos, borrados o modificaciones de recursos anteriores.

Preflight SELECT comprueba cuenta141/empresa2, capacidad InnoDB/charset/longitud, identidad física observable de RA/DA y ausencia de la raíz nueva antes de login/efectos. El producto vuelve a validar la identidad efectiva de sus propias conexiones; compartir DSN de control no sustituye esa comprobación. Con metadatos incompatibles, se detiene sin crear recursos.

Límites:600HTTP/180SELECT/una sesión/15min desde la entrada privada completa; primer fallo inesperado detiene; retry0. Se conservan lotes50/52/63/64/65. Tras almacenamiento se retiene la primera entrega del resultado al consumidor y se reconcilia por el intento persistido: no se reenvía ALMACENAR. Este escenario cubre pérdida de entrega de un resultado confirmado, no una caída real entre intención y commit DA; los cortes internos siguen acreditados por pruebas nativas locales. Reapertura y consultas deben conservar el checkpoint. Los controles finales comprueban deltas de recursos y perfil fuente intacto.

## Verificación anterior a ejecutar

`--check` valida manifiesto/PDF sin conexión.132 protocolos compartidos y nuevos PASS; seis casos propios verifican selector, fuente, preflight, salida saneada, autorización y orquestación sin segundo almacenamiento. Se conservó un fallo inicial de sintaxis del fixture y su corrección; no es una falla del servidor. No hubo nuevos cambios de producto/VB/DLL al ampliar esta orquestación.

Credenciales de aplicación y MySQL exclusivamente SELECT se introducen en consola privada enmascarada; no se guardan ni se imprimen. Perfil, manifiesto, consola, autorización, claim y resúmenes quedan excluidos en `.tmp/doc132-real-876a7cd8127c/`. La ventana se consume antes de la primera conexión de prueba; ningún estado preparado equivale a PASS real. La tarea7.6 permanece abierta hasta revisar el resultado y sus límites.
