# DOC-137 — Ciclo real de contenedores e iframes: IIS/Chromium

Fecha: 2026-12-26. **6/6 PASS** en la confirmación final: una comprobación base del PDF y cinco del ciclo de ventanas. Se completa **7.4** con el alcance corregido por el usuario; avance **31/34**. No se abrió el formulario de respuesta de radicación, no se seleccionaron tareas y no se realizaron llamadas al proveedor SII o escrituras manuales de negocio.

## Recorrido ejecutado

IIS local DOC137SessionLab; YADIRA.DUQUE-ABO / WORKFLOW REGISTRO. Tras login manual se utilizó loading_iframe del principal para alojar Docuarchi/WebFormDaPrincipal.aspx en su iframe existente. Se abrió además la consulta independiente por la ruta nativa y Hidden_tipo_contenido_content ya existente. No se acredita un clic completo del menú. Se consultó la matrícula de prueba y se abrió el PDF 9772 real, sin cambiar documentos ni permisos.

| Caso | Resultado observado |
|---|---|
| 07 — PDF base | Descarga 50781 bytes con SHA256 del original; visor nativo success/una página |
| 18 — Responsables y delegados | Principal y consulta independiente son responsables; los dos iframes Docuarchi delegan |
| 19 — Cerrar principal | Principal cerrado; 3 contextos hijos dejan de ser accesibles. Consulta, cinco filas, criterios y PDF conservados. Se observó una renovación posterior de la consulta independiente |
| 20 — Cerrar consulta independiente | Contenedor cerrado; sus 10 contextos hijos, incluido el visor, dejan de ser accesibles. No se llamó logout por cerrar la ventana |
| 21 — Todas las ventanas cerradas | 65010 ms observados, cero renovaciones y cero llamadas de logout desde el navegador. Un control HTTP explícito posterior confirmó 200/active:true |
| 22 — Logout explícito | Servicio devuelve YES y el control posterior devuelve 401/active:false |

Los contextos hijos incluyen iframes auxiliares del documento; no representan diez documentos o diez páginas PDF. El informe de resultados quedó en una página about:blank del arnés, sin componente ni timer de sesión. No mantuvo la sesión de Docuarchi. El GET de control tras los 65 segundos se contabiliza como verificación explícita, no como una renovación periódica de una ventana cerrada.

## Corrección del arnés, no del producto

La primera corrida quedó PARTIAL, 4/6: comprobó PDF, responsables, cero renovaciones sin ventanas y logout, pero dos aserciones esperaban Frame.isDetached=true tras Page.close. Una prueba aislada confirmó que Playwright mantiene ese indicador false aunque la página esté cerrada y el contexto ya sea inaccesible.

La repetición exige Page.isClosed=true y que ejecutar JavaScript en cada contexto hijo falle porque su página cerró. Los valores reales wrapperIsDetached=false se conservan en el JSON; no se falsea el indicador ni se cambia código de aplicación. Se conservan la primera corrida y sus errores por separado.

## Tráfico y limpieza

Primera corrida: 97060 ms autenticados, 357 solicitudes interceptadas y cuatro peticiones adicionales por APIRequestContext. Repetición: 138608 ms, 358 interceptadas y cuatro adicionales. Cero POST bloqueados. Se observó la petición de renovación nominal posterior al cierre del principal, no una reimportación ni reconstrucción del contexto.

Ambas corridas finalizaron con logout confirmado y control 401. No se almacenó contraseña ni cookies. Se conservan los hashes de las cinco superficies protegidas; no se sustituyó la DLL activa. Al finalizar se detuvo sólo el sitio/pool propio. No se publicó ni desplegó.

## Cobertura y límites

Se acredita el ciclo de los contenedores de Workflow/consulta, sus iframes y el visor; las guardas existentes conservan además las cuatro comprobaciones controladas del corte anterior. No se convirtió esa compatibilidad en una prueba de negocio de respuestas. No se afirma autonomía para recargar la consulta independiente sin opener ni funcionalidad de páginas ajenas a este recorrido.

[Resumen verificable](17-CicloVentanasIISResumen.json). Captura del PDF conservado después del cierre del principal: C:/Users/maum_/source/repos/.tmp/doc137-window-lifecycle-recheck-20261226/19.png. Originales y runners privados: doc137-window-lifecycle-iis-20261226 y doc137-window-lifecycle-recheck-20261226. El JSON incluye sus hashes. Informe local: C:/Users/maum_/source/repos/.tmp/doc137-visible-results-20261226.html#window-lifecycle-results.

Quedan 7.2 (lectura prolongada), 7.6 (intención incierta con fixture/autorización) y 7.7 (enlace público aplicable), además de manual_qa. La prueba de 35 minutos está preparada, no ejecutada. DOC-137 sigue abierto y DOC-138 no se inicia.
