# DOC-137 — Continuidad de sesión durante 35 minutos reales

**PASS.** IIS local DOC137SessionLab; cuenta YADIRA.DUQUE-ABO / WORKFLOW REGISTRO; gabinete MERCANTIL. La continuación del usuario después del plan publicado habilitó este ensayo de lectura/logout. No se cambió producto, configuración ni datos de negocio; no hubo llamadas al proveedor SII.

Se completó un intervalo real de **2100009 ms**, con 36 observaciones de consulta y estado. El arnés no acelera ni modifica el reloj. Las fases planificadas fueron diez minutos con el PDF visible y veinticinco adicionales de actividad en otra pestaña simulada, manteniendo Docuarchi abierto en segundo plano.

| Verificación | Resultado |
|---|---|
| Configuración efectiva | InProc 10 min; Forms 30 min, slidingExpiration=true |
| Conservación de consulta | Todos los checkpoints conservaron las cinco filas, criterios y URL del visor |
| Regreso al contenedor | Pasó la aserción de retorno HTTP 200/active:true |
| Documento al regresar | PDF nativo: una página, loadState=success |
| Renovaciones capturadas | 73; 36 de WebFormInicioDocuarchiGestion.aspx; 37 de WebFormContenedorPageWF.aspx |
| Emisiones del cookie Forms observadas | 2; sólo fecha/ruta, sin valores del cookie |
| Heartbeats desde iframe Docuarchi | 0 |
| Solicitudes | 360 interceptadas + tres verificaciones por APIRequestContext |
| POST bloqueados | 0 |
| Logout final | YES; control posterior 401/active:false |

El PDF 9772 y su descarga base se verificaron con el hash del archivo original. Las observaciones periódicas son lecturas de DOM del automatizador, no interacción de negocio. La pestaña externa es una simulación identificada como tal; no representa una sesión real de varias horas dentro de SII. No se ensaya suspensión del equipo, reciclado de IIS ni un cambio de proceso InProc.

Se verifica E01 y el retorno local desde otra pestaña. **7.2 sigue pendiente parcialmente**: E02 requiere abrir la consulta de sellos SII después del retorno, lo que esta corrida no ejecutó. Avance: **31/34**. Permanecen pendientes 7.6 (recuperación incierta real con fixture/autorización), 7.7 (enlace público aplicable) y manual_qa. No se cierra Jira ni se inicia DOC-138.

[Resumen con checkpoints y métricas](19-SesionProlongada35mResumen.json). Captura real de regreso: C:/Users/maum_/source/repos/.tmp/doc137-long-read-execution-20261226/35m-return-document.png. Runner y resultados originales permanecen en la carpeta privada; sus hashes están en el JSON. No se guardó contraseña ni valores de cookies. Las cinco superficies protegidas conservaron sus hashes y se detuvo sólo el sitio/pool del laboratorio al finalizar; no se publicó ni desplegó.
