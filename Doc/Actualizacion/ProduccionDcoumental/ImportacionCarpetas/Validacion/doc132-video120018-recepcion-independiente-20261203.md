# DOC-132 — Regresión observada en grabación120018

La entrega se reabre por el reporte del usuario del2026-12-03. El PASS de69/5155 acredita su escenario con un PDF; no cubre recibir un segundo archivo cuando otro conserva un guardado incierto. Las92 tareas previas mantienen esa evidencia histórica; se añaden17.1–17.4 y la aceptación del nuevo caso permanece pendiente.

## Hallazgo acreditado

La grabación dura54.03s. En14.60s se observa lote68 PENDIENTE_VERIFICACION, recepción del archivo4135 HTTP409/CONFLICTO_REVISION, segundo de1021. En24.33s se consulta el diagnóstico de almacenamiento del4134: RESULTADO_INCIERTO, intento7998, sin causa ni punto. La fecha de esa observación es2026-12-03T12:32:59.381Z, anterior a la activación16:30Z de la ampliación. No se reconstruye una excepción antigua ni se cambia la historia.

La consulta de estado y el cliente permiten SOLICITAR_AVANCE para archivos independientes cuando no hay escritor vivo, aunque el lote siga PENDIENTE_VERIFICACION. La reserva documental ya admite ese caso. ValidarReservaRecepcion, en cambio, excluía siempre ese estado y usaba el mismo conflicto genérico de revisión. Es una incompatibilidad concreta entre el avance ofrecido y la recepción autorizada, no una demostración de un nombre inválido.

Dos SELECT con la cuenta de lectura confirmaron el lote en ese estado,4134 RECIBIDO/INCIERTO/intento7998 y4135 PENDIENTE/NO_INICIADO. El4134 conserva referencias DocumentoId5913 e InventarioId27315: no prueban por sí solas un guardado correcto. El tercer SELECT de soporte pidió resultado_doc en ra_integracion_intento, columna inexistente; esa columna se conserva en el archivo, no en el intento. La consulta se detuvo sin retry en DOC111_SELECT_COLUMN_UNAVAILABLE y liberó secretos; eventos e historial adicional no se consultaron. Este fallo pertenece al guion de soporte, no se atribuye al importador.

## Corrección concreta

La página conservaba en sus referencias de API/Vista la versión doc131-diagnostico-20261201-1, pese a los cambios del catálogo. Eso permite conservar scripts antiguos en caché; el catálogo anterior descarta códigos nuevos que no reconoce. No se afirma que la grabación pruebe un hit de caché: se acredita la referencia sin actualizar y se corrige a doc132-diagnostico-20261203-2. La recarga obtiene las referencias nuevas; una página abierta conserva sus scripts anteriores hasta recargar.

ReservarIntento de recepción reutiliza bajo su bloqueo transaccional VerificarArchivoFocal y HayEscritorVivoFocal antes de una reserva nueva. PENDIENTE_VERIFICACION se admite exclusivamente con control independiente y procedencia comprobada del receptor. Un escritor activo o no acreditado sigue bloqueando; el comprobador existente solo permite aislar un almacenamiento incierto con retorno V2 duradero. No se utiliza antigüedad ni se libera el intento de otro archivo.

Revisión, identidad, detención, estado no permitido, procedencia, intento activo y efecto documental pendiente conservan sus rechazos con diez motivos concretos del catálogo VB/JS. El handler existente devuelve y persiste el motivo. ObtenerRecepcion también distingue un efecto previo pendiente antes de reservar. Códigos principales/HTTP permanecen compatibles; no hay endpoints, DDL o cambios de SQL literal ni del escritor compartido. La recepción no confirma el lote ni borra su incertidumbre.

## Validación y límites

- Fallo previo reproducido en native-red.log; tras corregir,51 grupos de diagnóstico PASS.
- Regresión nativa completa2/2 PASS, con staging real y repositorios/escritores dobles.
- Cliente/Chromium72/72 PASS: recepción, catálogos, procesamiento independiente, historia y presentación.
- Handler nativo comprueba HTTP409, motivo inmediato y persistido, cero reservas/staging para rechazos.
- Build completo .NET4.6.1 aislado PASS. Candidato y activación se distinguen mediante auditoría y diario locales.

Evidencia excluida en `.tmp/doc132-video-120018/`: fotogramas, logs, consulta SELECT saneada y candidato. Ningún efecto de negocio nuevo en lote68 ni sus archivos durante esta investigación.17.4 no se marca completa por las pruebas locales o por otro escenario de un PDF. El resultado histórico del4134 todavía requiere verificar la evidencia del mismo intento; no volver a almacenarlo para intentar diagnosticarlo.

## Activación posterior a la validación local

Corrección73edcedd activada en IIS local el2026-12-03T17:32:12.047Z. DLL3a05e6f060076f7fb2692a3e85e28df96d638aef2d51714f30445085fb32416f, PDB0f21844a95c16ec9f1eff51f030b269d724769935a5ab87aa332d23826c54a91; cuatro respaldos verificados y ACL conservadas. Entrada sin autenticar HTTP200. La actualización posterior de las dos referencias de caché es contenido ASPX; no modifica ese ensamblado. Activación no equivale a una E2E real del nuevo caso ni a recuperar4134.95/96 tareas;17.4 pendiente.

Continuación SELECT e96456c3b03af767364b53f47ea6d7d5 en consola nueva autorizada: cuatro consultas PASS, exit0 y secretos liberados. Revalida dueño/estado, recepción7996 CONFIRMADA y almacenamiento7998 INCIERTO; existen INICIAR_ALMACENAMIENTO_V2, AUTORIZAR_INVOCACION_DOCUMENTAL y OBSERVAR_RETORNO_DOCUMENTAL para7998, con los mismos IDs. Los diagnósticos4134 conservan únicamente RESULTADO_INCIERTO; los rechazos4135 conservan CONFLICTO_REVISION. La causa original no se acredita con esa historia y no se declara recuperado el documento. Datos saneados en read-continuation-summary.json; cero efectos y sin repetir la ventana detenida.

Publicación comprobada: dos GET sin autenticar a API/Vista con la versión nueva, ambos200 y SHA256 iguales a los archivos locales (publication.json). Cinco pruebas adicionales del navegador de mensajes vigentes PASS (publication-browser.log). Es verificación de publicación y componentes, no una nueva recepción autenticada ni la prueba real de17.4.
