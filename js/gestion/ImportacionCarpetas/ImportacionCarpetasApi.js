(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) { module.exports = factory; }
    else { root.ImportacionCarpetasApi = factory(root); }
}(typeof window !== "undefined" ? window : this, function (env) {
    "use strict";
    var operations = ["AbrirImportacion", "ListarPerfilesImportacion", "PrepararPlan", "ConfirmarPlan", "ConsultarConfirmacionLote", "ConsultarLote", "ConsultarUltimoLote", "ConsultarRecursosLote", "ExportarPaginaLote", "AvanzarLote", "SolicitarDetencion", "ReanudarLote", "ReconciliarRecurso", "CerrarReservaSinInicio", "ConsultarCorreccionNombre", "CorregirNombreArchivo", "ConsultarCorreccionIndices", "CorregirIndicesArchivo", "IniciarPreparacionPlan", "RegistrarPartePreparacion", "ConsultarPreparacionPlan", "ValidarPartePreparacion", "SellarPreparacionPlan", "ConsultarRevisionPlan", "ConsultarRecursoLote", "ConsultarDiagnosticosImportacion", "RecuperarDocumentoV2", "ConsultarRecuperacionDocumentoV2", "ConsultarRecuperacionRecepcion", "RecuperarRecepcion", "ConsultarResultadoRecuperacionRecepcion", "ConsultarRecuperacionCreacion", "ConsultarReevaluacionValoresArchivo", "ReevaluarValoresArchivo", "ConsultarResultadoReevaluacionValoresArchivo"];
    var puntosDiagnostico={ENTRADA:'Recepción de la solicitud',COORDINACION_CREACION:'Preparación de la creación del expediente',COORDINACION_DOCUMENTO:'Preparación del guardado',ESCRITOR_CREACION:'Creación del expediente',VERIFICACION_CREACION:'Comprobación del expediente',CHECKPOINT_CREACION:'Registro del resultado del expediente',ESCRITOR_DOCUMENTO:'Guardado en el gabinete',VERIFICACION_DOCUMENTO:'Comprobación final del documento',CHECKPOINT_DOCUMENTO:'Registro del resultado del documento'};
    function fallo(code, status, uncertain) {
        var e = new Error(code); e.codigo = code; e.httpStatus = status || 0; e.resultadoIncierto = !!uncertain; return e;
    }
    // DOC120_DIAGNOSTICOS: las frases de este catálogo se contrastan con VB.
    Object.assign(puntosDiagnostico,{"VERIFICACION_RECONCILIACION":"Comprobación del intento pendiente","CHECKPOINT_RECONCILIACION":"Registro de la verificación","LECTURA_FINAL_DOCUMENTO":"Consulta posterior al guardado","LECTURA_FINAL_CREACION":"Consulta posterior a la creación","CONFIRMACION_RECEPCION":"Confirmación de recepción del PDF","REGISTRO_FALLO_RECEPCION":"Registro del fallo de recepción","VERIFICACION_ORIGINAL":"Comprobación del original","LIMPIEZA_ORIGINAL":"Limpieza del original","ESQUEMA_CONTROL":"Comprobación de estructura de control","CONSULTA_CONTROL":"Consulta de control","APERTURA_CONTROL":"Acceso al control de importación","OPERACION_CONTROL":"Operación de control","COMMIT_CONTROL":"Confirmación de transacción de control","LECTURA_PERSISTIDA":"Lectura de información guardada","PERSISTENCIA_DIAGNOSTICO":"Registro del diagnóstico","CAPTURA_DIAGNOSTICO":"Inicio del diagnóstico","ENTRADA_ADMINISTRACION":"Solicitud de administración"});
    Object.assign(puntosDiagnostico,{"RECEPCION_DIRECTORIO":"Preparación de la carpeta privada","RECEPCION_EXCLUSION":"Exclusión de la recepción","RECEPCION_CAPACIDAD":"Comprobación de capacidad de recepción","RECEPCION_APERTURA":"Apertura del temporal de recepción","RECEPCION_ESCRITURA":"Escritura del temporal de recepción","RECEPCION_VALIDACION":"Validación del PDF recibido","RECEPCION_RENOMBRADO":"Confirmación del temporal completo"});
    Object.assign(puntosDiagnostico,{RECEPCION_RECLAMACION:"Comprobación del intento vigente antes de escribir"});
    var diagnosticos = {
    "SEGMENTO_INVALIDO": "La posición o el separador de extracción no cumple la regla configurada.",
    "LONGITUD_INVALIDA": "El límite configurado no está dentro del intervalo admitido.",
    "LIMITE_INVALIDO": "El límite configurado no está dentro del intervalo admitido.",
    "LONGITUD_CODIGO_EXCEDIDA": "El código del expediente excede la longitud o representación admitida por el destino.",
    "CODIGO_NO_REPRESENTABLE": "El código del expediente excede la longitud o representación admitida por el destino.",
    "LONGITUD_NOMBRE_EXCEDIDA": "El nombre del expediente supera la longitud admitida por el destino.",
    "EJEMPLO_INVALIDO": "La entrada de comprobación no contiene los metadatos necesarios o excede su límite.",
    "FUENTE_REQUERIDA": "Falta seleccionar una fuente para resolver el campo.",
    "FUENTE_CIRCULAR_O_AMBIGUA": "La regla del expediente depende de un archivo o del propio expediente todavía no creado.",
    "TIPO_DEPENDENCIA_INVALIDO": "El tipo del campo no es compatible con la propiedad del expediente de la que depende.",
    "ETAPA_INVALIDA": "La etapa de resolución no corresponde a la fuente de la regla.",
    "EXTRACCION_INVALIDA": "La forma de extraer el valor no está admitida por la regla.",
    "EXTENSION_INVALIDA": "Quitar la extensión solo está permitido sobre el nombre de un archivo.",
    "PROVEEDOR_INVALIDO": "El proveedor no es compatible con la regla y versión seleccionadas.",
    "PROVEEDOR_INCOMPATIBLE": "El proveedor no es compatible con la regla y versión seleccionadas.",
    "PROVEEDOR_NO_APLICA": "La regla incluye un proveedor aunque utiliza otra fuente de datos.",
    "REFERENCIA_INVALIDA": "Falta una referencia válida requerida por la configuración.",
    "REFERENCIA_REQUERIDA": "Falta una referencia válida requerida por la configuración.",
    "REFERENCIA_NO_AUTORIZADA": "Una referencia configurada no tiene autorización vigente para esta operación.",
    "RESPONSABLE_NO_AUTORIZADO": "Una referencia configurada no tiene autorización vigente para esta operación.",
    "GABINETE_NO_AUTORIZADO": "Una referencia configurada no tiene autorización vigente para esta operación.",
    "TIPOLOGIA_NO_UNIVOCA": "La tipología documental no tiene una coincidencia única en la clasificación autorizada.",
    "ORIGEN_INVALIDO": "El origen configurado no pudo verificarse o ya no coincide con el confirmado.",
    "ORIGEN_CAMBIADO": "El origen configurado no pudo verificarse o ya no coincide con el confirmado.",
    "ORIGEN_NO_DISPONIBLE": "El origen configurado no pudo verificarse o ya no coincide con el confirmado.",
    "GABINETE_REQUERIDO": "Seleccione el gabinete de destino requerido por el perfil.",
    "INDICE_REQUERIDO": "Falta una regla para un índice obligatorio del gabinete.",
    "INDICE_INCOMPATIBLE": "El índice o su valor no cumple el tipo y formato del gabinete confirmado.",
    "VALOR_INDICE_INVALIDO": "El índice o su valor no cumple el tipo y formato del gabinete confirmado.",
    "ESQUEMA_INVALIDO": "El esquema requerido por la importación no está disponible con la estructura esperada.",
    "ESQUEMA_FUENTES_INCOMPLETO": "El esquema requerido por la importación no está disponible con la estructura esperada.",
    "NOMBRE_INVALIDO": "El nombre indicado no cumple las restricciones de la configuración.",
    "POLITICA_INVALIDA": "La política, modo o ámbito de integridad no forman una combinación admitida.",
    "AMBITO_INVALIDO": "La política, modo o ámbito de integridad no forman una combinación admitida.",
    "AMBITO_REQUERIDO": "La política, modo o ámbito de integridad no forman una combinación admitida.",
    "MODO_INVALIDO": "La política, modo o ámbito de integridad no forman una combinación admitida.",
    "EXTENSIONES_INVALIDAS": "La extensión no está incluida en los formatos permitidos por el perfil.",
    "EXTENSION_NO_PERMITIDA": "La extensión no está incluida en los formatos permitidos por el perfil.",
    "OPCION_REQUERIDA": "Falta una opción requerida o su valor no está permitido por la configuración.",
    "OPCION_INVALIDA": "Falta una opción requerida o su valor no está permitido por la configuración.",
    "CONFIGURACION_REQUERIDA": "Falta una opción requerida o su valor no está permitido por la configuración.",
    "CODIGO_REPETIDO_INVENTARIO": "Esta revisión se guardó con una comprobación anterior que rechazaba códigos repetidos. Prepara una nueva revisión; el importador actual permite repetir el código y asigna un ID a cada expediente.",
    "COINCIDENCIA_AMBIGUA": "La consulta devolvió varias coincidencias donde se exige una sola.",
    "AMBIGUO": "La consulta devolvió varias coincidencias donde se exige una sola.",
    "CODIGO_EXPEDIENTE_EXISTENTE": "Esta revisión se guardó con una comprobación anterior que rechazaba códigos repetidos. Prepara una nueva revisión; el importador actual permite repetir el código y asigna un ID a cada expediente.",
    "REUTILIZACION_NO_DISPONIBLE": "No se pudo comprobar una reutilización compatible con la política del perfil.",
    "IDENTIDAD_INMUTABLE": "La identidad confirmada no se puede sustituir mediante esta operación.",
    "SIN_COINCIDENCIA": "La consulta de datos no encontró una coincidencia para la clave de esta regla.",
    "CLAVE_INVALIDA": "La clave de consulta no cumple el tipo o formato exigido por el proveedor.",
    "PROPIEDAD_AUSENTE": "La fuente no devolvió la propiedad requerida por el campo.",
    "SUBCARPETA_NO_PERMITIDA": "El perfil no admite subcarpetas dentro de la raíz seleccionada.",
    "IMPORTACION_CERRADA": "Esta vista de importación está cerrada. Abra el módulo y consulte su referencia.",
    "PREPARACION_REQUERIDA": "Prepare y revise el plan antes de confirmar la importación.",
    "RESPUESTA_NO_CONFIRMADA": "No hay un acuse válido para confirmar el resultado; consulte la misma referencia.",
    "RECEPCION_NO_CONFIRMADA": "No hay un acuse válido para confirmar el resultado; consulte la misma referencia.",
    "CONTEXTO_INVALIDO": "No se pudo validar el contexto de acceso al módulo. Recargue la página.",
    "RUTA_RELATIVA_INVALIDA": "El archivo no tiene una ruta relativa, tamaño o fecha local válidos para la selección.",
    "METADATOS_ARCHIVO_INVALIDOS": "El archivo no tiene una ruta relativa, tamaño o fecha local válidos para la selección.",
    "SELECCION_MULTIPLES_RAICES": "La selección contiene varias raíces. Agregue cada carpeta mediante una selección independiente.",
    "RUTA_DUPLICADA": "La misma raíz contiene más de un archivo con la misma ruta relativa.",
    "CODIGO_PERFIL_EXISTENTE": "Ya existe un perfil con ese código en el ámbito autorizado.",
    "EVIDENCIA_DOCUMENTAL_V2_INVALIDA": "La evidencia retenida no permite confirmar este resultado documental.",
    "EVIDENCIA_NO_VERIFICABLE": "La evidencia retenida no permite confirmar este resultado documental.",
    "NO_SOPORTADO": "La capacidad solicitada no está habilitada en este recorrido.",
    "DEPENDENCIA_NO_RESUELTA": "Todavía falta resolver una propiedad del expediente o de su clasificación.",
    "ORIGINAL_NO_VERIFICABLE": "El original retenido no pudo comprobarse para esta operación.",
    "LIMPIEZA_NO_CONFIRMADA": "La limpieza no tiene un resultado confirmado; se conserva la evidencia retenida.",
    "RETENCION_NO_CONFIGURADA": "No hay una política de retención configurada para esa capacidad.",
    "FECHA_NO_VERIFICABLE": "No se pudo comprobar la fecha requerida por la operación.",
    "RESULTADO_REGISTRADO": "El intento ya tiene un resultado registrado; consulte su evidencia sin repetir el efecto.",
    "LIMITE_PERFIL_EXCEDIDO": "El archivo supera el límite configurado en el perfil confirmado.",
    "RESELECCION_NO_COINCIDE": "El archivo no coincide con el nombre, tamaño y fecha del pendiente elegido. Seleccione el original correspondiente.",
    "NAVEGADOR_NO_COMPATIBLE": "El navegador no dispone de las capacidades necesarias para este selector de carpetas.",
    "VALOR_REQUERIDO": "Falta un valor obligatorio. Revise la regla del campo.",
    "VALOR_VACIO": "La fuente produjo un valor vacío. Revise la selección y la regla.",
    "SEGMENTO_AUSENTE": "El nombre no contiene el segmento que exige la regla. Revise la estructura del nombre.",
    "LONGITUD_EXCEDIDA": "El texto supera la longitud permitida para el campo.",
    "ENTRADA_EXCEDIDA": "El texto supera la longitud permitida para el campo.",
    "CODIGO_EXCEDE_45": "El texto supera la longitud permitida para el campo.",
    "FECHA_INVALIDA": "La fecha no coincide con el formato de la regla o no es válida.",
    "FECHA_IMPORTACION_REQUERIDA": "Elige una fecha inicial válida para esta importación con formato yyyy-MM-dd.",
    "FECHA_IMPORTACION_INCONSISTENTE": "Todas las raíces de la importación deben tener la misma fecha inicial.",
    "FECHA_IMPORTACION_NO_APLICA": "El perfil no admite una fecha indicada al importar.",
    "FUENTE_IMPORTACION_INVALIDA": "Fecha indicada al importar solo se admite para la fecha inicial del expediente con formato yyyy-MM-dd.",
    "FECHA_CONSTANTE_NO_CANONICA": "La fecha no coincide con el formato de la regla o no es válida.",
    "RANGO_FECHAS_INVALIDO": "La fecha final es anterior a la fecha inicial. Corrija la regla o el origen.",
    "ENTERO_INVALIDO": "El campo requiere un número entero representable, sin separadores.",
    "DECIMAL_INVALIDO": "El campo requiere un número decimal representable con punto decimal.",
    "CARACTER_NO_REPRESENTABLE": "El texto contiene caracteres que el destino no admite. No se modificó ni truncó el valor.",
    "TEXTO_LEGACY_INVALIDO": "El texto contiene caracteres que el destino no admite. No se modificó ni truncó el valor.",
    "VALOR_NO_CANONICO": "El valor guardado no coincide con la representación canónica exigida.",
    "FUENTE_NO_RESUELTA": "No se pudo resolver la fuente del campo. Revise su disponibilidad y configuración.",
    "FUENTE_NO_DISPONIBLE": "No se pudo resolver la fuente del campo. Revise su disponibilidad y configuración.",
    "REGLA_INVALIDA": "La regla del campo no es compatible con el destino o tipo configurado.",
    "DESTINO_INVALIDO": "La regla del campo no es compatible con el destino o tipo configurado.",
    "CAMPO_INVALIDO": "La regla del campo no es compatible con el destino o tipo configurado.",
    "TIPO_INVALIDO": "La regla del campo no es compatible con el destino o tipo configurado.",
    "FORMATO_FECHA_INVALIDO": "La regla del campo no es compatible con el destino o tipo configurado.",
    "DEPENDENCIA_INVALIDA": "La regla del campo no es compatible con el destino o tipo configurado.",
    "FUENTE_INVALIDA": "La regla del campo no es compatible con el destino o tipo configurado.",
    "DESTINO_DUPLICADO": "Hay más de una regla para el mismo campo de destino.",
    "VALORES_NO_COINCIDEN": "Los valores no coinciden con las reglas del perfil confirmado.",
    "SNAPSHOT_NO_COINCIDE": "La configuración no coincide con el perfil confirmado. Consulte la importación sin sustituir su plan.",
    "REFERENCIA_LEGACY_INVALIDA": "Una referencia no cabe en el identificador admitido por el destino.",
    "RECEPCION_INCOMPLETA": "Todavía falta recepción verificada en el ámbito exigido por el perfil.",
    "BARRERA_CREACION_NO_DISPONIBLE": "La reserva, estado o recepción del ámbito exigido ya no permite crear el expediente. Consulte las acciones actuales.",
    "CONTEXTO_DOCUMENTAL_NO_COINCIDE": "El contexto, archivo o intento no coincide con los datos confirmados exigidos para almacenar.",
    "CONTEXTO_EXPEDIENTE_NO_DISPONIBLE": "El expediente de destino no tiene identidad y contexto disponibles o mantiene un intento activo.",
    "REFERENCIAS_EVIDENCIA_INVALIDAS": "Las referencias de la reserva o las huellas de recepción no cumplen el contrato de evidencia exigido.",
    "LIMITES_PERFIL_INCOMPATIBLES": "La extensión o el tamaño del archivo no cumple las restricciones del perfil confirmado.",
    "RESERVA_NO_DISPONIBLE": "La reserva o sus revisiones ya no permiten esta operación. Consulte el estado actual.",
    "PLAN_NO_REVISABLE": "El plan ya no está revisable, cambió de revisión o conserva incidencias que impiden confirmarlo.",
    "PLAN_EXPIRADO": "La vigencia del plan no permite confirmarlo. Prepare una revisión nueva tras verificar que no exista confirmación pendiente.",
    "PERFIL_CAMBIADO": "La publicación del perfil cambió desde la revisión. Prepare un plan con la versión vigente.",
    "COINCIDENCIA_DETECTADA": "La comprobación del destino detectó una coincidencia que bloquea esta unidad. Revise el detalle del plan.",
    "DESTINO_CAMBIADO": "La ruta o el sello del destino ya no coincide con la referencia consultada.",
    "DETENCION_SOLICITADA": "La importación tiene una detención solicitada. Consulte las acciones permitidas antes de continuar.",
    "CATALOGO_NO_DISPONIBLE": "No se pudo comprobar el catálogo requerido por esta fase.",
    "INDICES_PENDIENTES": "Primero debe preparar los índices del archivo en el expediente confirmado.",
    "EXPEDIENTE_NO_CONFIRMADO": "No hay una identidad de expediente confirmada disponible para almacenar este archivo.",
    "GABINETE_INCOMPATIBLE": "El gabinete confirmado no es compatible con el destino de almacenamiento.",
    "TIPOLOGIA_INCOMPATIBLE": "No hay una única tipología documental válida para el archivo.",
    "ORIGINAL_NO_COMPROBADO": "El original recibido no coincide con la evidencia de recepción exigida.",
    "NOMBRE_ARCHIVO_INVALIDO": "El nombre del archivo no es compatible con el destino. Revise su nombre y extensión.",
    "RUTA_TRABAJO_NO_ADMITIDA": "La ubicación temporal no admite la longitud del nombre documental. Solicite revisar la ubicación de trabajo de la aplicación.",
    "PDF_INVALIDO": "El contenido no cumple la validación del PDF admitido.",
    "PDF_FIRMA_INVALIDA": "El contenido recibido no tiene la cabecera PDF admitida.",
    "PDF_CIERRE_INVALIDO": "El contenido recibido no tiene un cierre PDF completo.",
    "PDF_ESTRUCTURA_INVALIDA": "El PDF está cifrado, requiere reconstrucción o supera los límites de páginas u objetos admitidos.",
    "BYTES_NO_COINCIDEN": "Los bytes recibidos no coinciden con el tamaño previsto para el archivo.",
    "RESPUESTA_INVALIDA": "La respuesta del servidor no es válida para esta fase.",
    "ERROR_RED": "Se interrumpió la comunicación con el servidor.",
    "ERROR_TRANSPORTE": "Se interrumpió la comunicación con el servidor.",
    "TIEMPO_AGOTADO": "El servidor no devolvió una respuesta dentro del tiempo de espera.",
    "SOLICITUD_CANCELADA": "Se canceló la espera de la solicitud; esto no revierte efectos ya iniciados.",
    "CONTENIDO_DISTINTO": "El archivo seleccionado no coincide con el contenido retenido; no se sustituyó el original.",
    "PERFIL_REQUERIDO": "Seleccione una versión publicada del perfil antes de preparar la revisión.",
    "VERSION_INVALIDA": "Seleccione una versión publicada del perfil antes de preparar la revisión.",
    "SELECCION_DIRECTORIOS_NO_DISPONIBLE": "Este navegador no permite seleccionar carpetas. Use un navegador compatible.",
    "FORMATO_NO_SOPORTADO": "Esta importación admite PDF; TIFF y otros formatos no están habilitados.",
    "LIMITE_EXCEDIDO": "La selección o el archivo supera un límite configurado para esta importación.",
    "RECEPCION_OCUPADA": "La recepción está ocupada por otro intento. Consulte el archivo antes de volver a enviarlo.",
    "CONFLICTO_REVISION": "La revisión o el estado consultado cambió. Actualice la misma referencia antes de continuar.",
    "RETORNO_CREACION_NO_ACREDITADA": "La reparación no pudo acreditar la creación del expediente en el historial del intento.",
    "RETORNO_CONTROL_NO_ACREDITADO": "La reparación no pudo acreditar el control por archivo y su procedencia. Actualizar la pantalla no genera esa evidencia.",
    "RETORNO_ESTADO_NO_ADMITIDO": "El estado de la raíz o del lote no permite comprobar esta reparación, o la raíz conserva otro intento activo.",
    "RETORNO_INTENTO_NO_ACREDITADO": "El estado, ejecutor o reclamación del intento no acredita un retorno incierto reparable.",
    "RETORNO_RECEPCION_NO_ACREDITADA": "La recepción, sus bytes o los valores fijados no acreditan el archivo de este intento.",
    "RETORNO_RESULTADO_NO_COINCIDE": "El resultado del archivo y la evidencia del intento no identifican el mismo documento incierto.",
    "RETORNO_DIARIO_NO_ACREDITADO": "El diario no acredita una única secuencia V2 completa de reserva, inicio, autorización, retorno y resultado. Revisa ese historial antes de reparar.",
    "RETORNO_DOCUMENTO_NO_COINCIDE": "El retorno registrado no confirma los mismos identificadores del documento y del inventario.",
    "RETORNO_CONTEXTO_NO_COINCIDE": "La solicitud o el contexto del inicio histórico no coincide con el intento actual.",
    "RETORNO_EXPEDIENTE_NO_COINCIDE": "El expediente o el gabinete del inicio histórico no coincide con las referencias del resultado.",
    "RETORNO_ORIGINAL_NO_COINCIDE": "La recepción y la identidad del original no coinciden con el inicio histórico.",
    "RETORNO_VALORES_NO_COINCIDEN": "Los valores documentales actuales no coinciden con los sellados al iniciar el intento. La reparación no puede sustituir esa historia.",
    "RETORNO_REVISIONES_NO_COINCIDEN": "Las revisiones del inicio y la autorización no mantienen el orden requerido con el archivo actual.",
    "RESTAURACION_INVENTARIO_NO_UNICO": "La reparación no encontró una única fila de inventario con todas las referencias y el propietario esperados.",
    "RESTAURACION_GABINETE_NO_UNICO": "La reparación no encontró un único documento del gabinete con el inventario, expediente y propietario esperados.",
    "RESTAURACION_INDICE_NO_UNICO": "La reparación no encontró una única incorporación del inventario en el expediente esperado.",
    "RESTAURACION_RUTA_NO_UNICA": "No se encontró una única raíz de almacenamiento activa para el gabinete de este documento.",
    "RESTAURACION_DIRECCION_NO_ACREDITADA": "Los datos físicos del gabinete no permiten construir la dirección nativa del PDF existente.",
    "ACCESO_DENEGADO": "No tiene autorización vigente para esta operación.",
    "SESION_REQUERIDA": "La sesión no está vigente. Inicie sesión y consulte la referencia conservada.",
    "SOLICITUD_NO_VERIFICADA": "El contexto de seguridad no pudo verificarse. Recargue la página.",
    "SOLICITUD_INVALIDA": "La solicitud no cumple el contrato de esta operación. Revise los datos y la selección.",
    "CONFIGURACION_INVALIDA": "La configuración no cumple una comprobación de esta fase. Revise las incidencias disponibles.",
    "CAPACIDAD_NO_DISPONIBLE": "No se pudo comprobar una dependencia necesaria para esta fase.",
    "CORRECCION_NO_PERMITIDA": "Este archivo no admite la corrección en su estado actual. Consulta sus intentos y resultados.",
    "OPERACION_REUTILIZADA": "La clave ya pertenece a otra corrección. Consulta su resultado antes de continuar.",
    "ESQUEMA_NO_DISPONIBLE": "La corrección de nombres no está disponible en este momento.",
    "OPERACION_EN_CURSO": "Hay un intento sin resultado final confirmado. Consulte su estado; no repita el efecto.",
    "COORDINACION_LIMITE": "Se alcanzó el tope de consultas u operaciones de esta continuación. Consulta el mismo lote y revisa lo confirmado antes de continuar.",
    "RESULTADO_PENDIENTE_LECTURA": "La consulta todavía no refleja el resultado de la última operación. Consulta el mismo lote; no repitas esa operación.",
    "NOMBRE_LISTADO_NO_CONFIRMADO": "El documento existe, pero no se pudo confirmar el nombre del listado. Comprueba el mismo intento antes de continuar; no vuelvas a almacenar.",
    "COMPROBACION_DOCUMENTO_NO_COINCIDE": "El documento se creó, pero su comprobación final no coincide con los datos confirmados. Conserva el intento y revisa el diagnóstico; no vuelvas a almacenar.",
    "RETORNO_DOCUMENTAL_NO_CONFIRMADO": "El guardado no devolvió una confirmación válida. Puede haber creado registros; comprueba el mismo intento antes de repetir.",
    "RETORNO_DOCUMENTAL_INCOMPLETO": "El guardado devolvió referencias incompletas o distintas del documento solicitado. Conserva el intento para comprobar lo que alcanzó a registrarse.",
    "FALLO_TIEMPO_ESPERA": "Se agotó el tiempo de espera de una dependencia. Consulta el mismo intento antes de repetir la operación.",
    "FALLO_PERMISO_ARCHIVO": "El servidor no pudo acceder al archivo con sus permisos actuales. Solicita revisar el acceso y conserva la referencia del intento.",
    "FALLO_ENTRADA_SALIDA": "No se pudo completar el acceso al archivo. Comprueba su disponibilidad y consulta el mismo intento antes de repetir.",
    "FALLO_BASE_DATOS": "No se pudo completar el acceso a los datos. Conserva la referencia y consulta el mismo intento antes de repetir.",
    "RECEPCION_IDENTIDAD_ARCHIVO_NO_COINCIDE": "El archivo solicitado no coincide con el recurso autorizado de este lote. Consulta de nuevo sus archivos antes de enviarlo.",
    "RECEPCION_REVISION_ARCHIVO_CAMBIADA": "Cambió la versión del archivo que se iba a recibir. Consulta su estado actual antes de volver a enviarlo.",
    "RECEPCION_LOTE_DETENIDO": "El lote tiene una detención solicitada. Consulta sus acciones y reanúdalo cuando el servidor lo permita antes de enviar más archivos.",
    "RECEPCION_LOTE_PENDIENTE_VERIFICACION": "Otro resultado del lote requiere verificación y este lote no tiene aislamiento por archivo acreditado. Revisa el intento pendiente antes de enviar más archivos.",
    "RECEPCION_PROCEDENCIA_NO_ACREDITADA": "No se pudo acreditar que este archivo pertenece al inventario original del lote. Consulta su estado; no vuelvas a cargar la carpeta para sustituirlo.",
    "RECEPCION_ESTADO_LOTE_NO_PERMITIDO": "El estado actual del lote no permite recibir archivos. Consulta el resultado y utiliza sus acciones disponibles.",
    "RECEPCION_INTENTO_ARCHIVO_ACTIVO": "Este archivo conserva una recepción o un intento pendiente de verificación. Consulta sus acciones antes de volver a enviarlo.",
    "RECEPCION_ESTADO_ARCHIVO_NO_PERMITIDO": "Este archivo ya no está pendiente de recepción. Consulta su estado actual antes de enviarlo otra vez.",
    "RECEPCION_EFECTO_ARCHIVO_PENDIENTE": "Este archivo ya tiene una fase documental iniciada o pendiente de comprobar. Revisa su intento; enviar de nuevo el PDF no resuelve ese resultado.",
    "RECEPCION_ESCRITOR_ACTIVO": "El lote conserva una operación que todavía puede estar escribiendo. Consulta el intento activo antes de enviar otro archivo; no se libera por el tiempo transcurrido.",
    "RECONCILIACION_COMPROBACION_FALLIDA": "No se pudo terminar la verificación del intento. Revisa las incidencias de esta comprobación; no vuelvas a almacenar el archivo.",
    "RECONCILIACION_SIN_CONFIRMACION": "La comprobación no confirmó el resultado del intento. Conserva su referencia y revisa la causa indicada; no repitas el guardado.",
    "RECONCILIACION_NO_ELEGIBLE": "La evidencia actual no permite verificar este intento. Actualiza su estado y revisa las acciones disponibles.",
    "RECONCILIACION_CICLO_NO_COINCIDE": "El ciclo del expediente no coincide con la evidencia del intento. Solicita revisar esa relación antes de continuar.",
    "CHECKPOINT_RECONCILIACION_NO_CONFIRMADO": "No se recibió confirmación del registro de la verificación. Consulta el mismo intento; su resultado pudo quedar guardado.",
    "LECTURA_POSTERIOR_DOCUMENTO_FALLIDA": "No se pudo consultar el estado posterior al guardado. Se conserva el resultado observado; actualiza el mismo lote sin repetir el almacenamiento.",
    "LECTURA_POSTERIOR_CREACION_FALLIDA": "No se pudo consultar el estado posterior a crear el expediente. Se conserva el resultado observado; actualiza el mismo lote sin repetir la creación.",
    "RETORNO_CREACION_NO_CONFIRMADO": "La creación del expediente no devolvió una confirmación válida. Verifica el mismo intento antes de crear otro expediente.",
    "RETORNO_CREACION_INCOMPLETO": "La creación devolvió identificadores incompletos del expediente o su relación. Conserva el intento para comprobar lo que quedó registrado.",
    "COMPROBACION_CREACION_NO_COINCIDE": "El expediente no superó su comprobación final. Verifica sus relaciones con el mismo intento; no vuelvas a crearlo.",
    "ACUSE_CREACION_AUSENTE": "No llegó la confirmación del registro del resultado de creación. Consulta el mismo intento antes de repetir la creación.",
    "ACUSE_CREACION_INCOMPATIBLE": "La confirmación recibida no coincide con el resultado de creación. Conserva la referencia y verifica el mismo intento.",
    "ACUSE_DOCUMENTO_AUSENTE": "No llegó la confirmación del registro del resultado documental. Consulta el mismo intento; no vuelvas a almacenar el PDF.",
    "ACUSE_DOCUMENTO_INCOMPATIBLE": "La confirmación recibida no coincide con el resultado documental. Conserva la referencia y verifica el mismo intento.",
    "COMPROBACION_IDENTIDAD_NO_COINCIDE": "Las referencias del documento no coinciden con el intento confirmado. Solicita revisar sus relaciones; no repitas el guardado.",
    "COMPROBACION_CLASIFICACION_NO_COINCIDE": "La clasificación del expediente no coincide con la confirmada. Solicita revisar esa clasificación antes de continuar.",
    "ESQUEMA_DOCUMENTAL_NO_VERIFICABLE": "No se pudo comprobar la estructura requerida del gabinete. Solicita revisar su configuración antes de continuar.",
    "DOCUMENTO_NO_UNIVOCO": "No se encontró una única relación entre documento, inventario y expediente. Conserva las referencias y solicita revisar esa relación.",
    "CONFIGURACION_NOMBRE_NO_VERIFICABLE": "La configuración del nombre del gabinete no permite comprobar el documento. Solicita revisar su configuración; no repitas el guardado.",
    "VALOR_DOCUMENTAL_NO_COINCIDE": "Un dato del documento no coincide con el valor confirmado. Revisa el campo indicado y verifica el mismo intento sin volver a almacenar.",
    "AUSENCIA_DOCUMENTAL_NO_ACREDITADA": "No se pudo demostrar que la ejecución no hubiera creado un documento. Conserva la reserva y verifica el mismo intento antes de repetir.",
    "RECUPERACION_COMPROBACION_FALLIDA": "El documento no superó la comprobación para recuperarlo. Revisa las incidencias del mismo intento; no vuelvas a almacenar.",
    "RECEPCION_CONFIRMACION_FALLIDA": "No se pudo confirmar la recepción del PDF. La copia puede estar guardada; consulta el mismo archivo antes de enviarlo otra vez.",
    "REGISTRO_FALLO_RECEPCION_NO_CONFIRMADO": "No se pudo registrar el fallo de recepción. Se conserva el archivo y su referencia para comprobar el mismo intento.",
    "ORIGINAL_COMPROBACION_FALLIDA": "No se pudo comprobar el original de este archivo. Revisa su disponibilidad o las acciones actuales para continuar con los demás.",
    "LIMPIEZA_APERTURA_FALLIDA": "No se pudo abrir el original para la limpieza. Revisa su disponibilidad; el documento almacenado conserva su identidad.",
    "LIMPIEZA_DIARIO_FALLIDO": "No se pudo confirmar la autorización de limpieza. Consulta su estado antes de intentar retirar el original otra vez.",
    "LIMPIEZA_ELIMINACION_FALLIDA": "No se confirmó la retirada del original. Consulta su estado; no repitas la eliminación automáticamente.",
    "LIMPIEZA_ACUSE_FALLIDO": "No se confirmó el registro final de limpieza. El original pudo retirarse; consulta el mismo archivo antes de repetir.",
    "ESQUEMA_CONTROL_NO_DISPONIBLE": "No se pudo comprobar la estructura de control de importación. Solicita revisar su disponibilidad y conserva la referencia.",
    "CONSULTA_CONTROL_FALLIDA": "No se pudo completar una consulta de control de importación. Actualiza el estado del mismo lote antes de repetir una operación.",
    "APERTURA_CONTROL_FALLIDA": "No se pudo abrir el acceso al control de importación. Solicita revisar su disponibilidad antes de continuar.",
    "OPERACION_CONTROL_FALLIDA": "No se pudo completar la operación de control de importación. Consulta el mismo intento para conocer lo que quedó registrado.",
    "COMMIT_CONTROL_NO_CONFIRMADO": "No se recibió confirmación de la transacción de control. Su resultado pudo quedar guardado; consulta el mismo intento antes de repetir.",
    "CONTRATO_PERSISTIDO_INVALIDO": "La información guardada de esta importación no cumple el formato esperado. Conserva la referencia y solicita revisar su compatibilidad.",
    "NOMBRE_LISTADO_FILA_AUSENTE": "No se encontró la relación documental necesaria para asignar el nombre del listado. Verifica las referencias del mismo intento.",
    "NOMBRE_LISTADO_FILA_DUPLICADA": "Se encontró más de una relación documental al asignar el nombre. Solicita revisar la duplicidad; no vuelvas a almacenar.",
    "NOMBRE_LISTADO_ANTERIOR_CAMBIADO": "El nombre actual cambió respecto de la intención registrada. Revisa ese cambio antes de verificar el mismo intento.",
    "NOMBRE_LISTADO_ACTUALIZACION_RECHAZADA": "La asignación del nombre no afectó exactamente al registro esperado. Verifica el mismo intento y sus relaciones; no vuelvas a almacenar.",
    "NOMBRE_LISTADO_LECTURA_NO_COINCIDE": "La lectura posterior no confirmó el nombre del listado previsto. Verifica el mismo intento; el cambio pudo quedar pendiente.",
    "LIMITE_LEGACY_NO_DETALLADO": "El guardado anterior no entregó una causa interna verificable. Se conservan sus referencias; verifica el mismo intento antes de repetir.",
    "LEGACY_ARCHIVO_NO_DISPONIBLE": "El guardado no pudo acceder a su copia de trabajo. Comprueba el mismo intento y la disponibilidad del archivo antes de repetir.",
    "LEGACY_EXPEDIENTE_INVALIDO": "El guardado rechazó el expediente de destino. Solicita revisar su identificación y relación con el mismo intento.",
    "LEGACY_CONTEXTO_INVALIDO": "El guardado rechazó el contexto documental. Actualiza el estado y solicita revisar sus relaciones antes de continuar.",
    "LEGACY_CLASE_DOCUMENTAL_INVALIDA": "El guardado no pudo resolver la clase documental requerida. Solicita revisar ese catálogo y verifica el mismo intento.",
    "LEGACY_FECHA_INVALIDA": "El guardado rechazó la fecha documental. Solicita revisar su formato y verifica el mismo intento antes de repetir.",
    "LEGACY_INDICE_GABINETE_INVALIDO": "El guardado rechazó la configuración o los valores de índices del gabinete. Revisa sus incidencias y verifica el mismo intento.",
    "LEGACY_EXTENSION_INVALIDA": "El guardado rechazó el formato del archivo. Solicita revisar el catálogo de extensiones y verifica el mismo intento.",
    "LEGACY_PERSISTENCIA_RECHAZADA": "El escritor rechazó el registro del documento. Puede haber dejado registros parciales; verifica el mismo intento sin volver a almacenar.",
    "LEGACY_ALMACENAMIENTO_RECHAZADO": "El escritor informó un fallo de almacenamiento sin detalle interno. Conserva las referencias y verifica el mismo intento antes de repetir.",
    "CAPTURA_DIAGNOSTICO_NO_DISPONIBLE": "No se pudo iniciar el registro de diagnóstico. Conserva la referencia de operación y consulta el estado antes de repetir.",
    "ORIGINAL_REQUERIDO": "Falta el PDF original de un archivo pendiente. Vincúlalo al mismo archivo y pulsa Continuar importación; seleccionarlo no lo envía.",
    "SIN_AVANCE_DISPONIBLE": "El estado consultado no permite iniciar otra fase. Revisa los pendientes y sus requisitos en el mismo lote.",
    "REVISION_TAMANO_EXCEDIDO": "Los datos necesarios para preparar esta revisión superan el tamaño que admite el servicio de importación.",
    "ARCHIVO_NO_DISPONIBLE": "No se pudo comprobar el original de este archivo. Decide si continuar con los demás o pausar para revisarlo.",
    "CONTROL_FOCAL_NO_CONFIGURADO": "Falta el índice de control por archivo. Solicita aplicar manualmente el script09 de importación antes de iniciar.",
    "RESULTADO_INCIERTO": "No se recibió un resultado comprobable de esta operación. Conserve su referencia.",
    "ERROR_INTERNO": "No se recibió un resultado comprobable de esta operación. Conserve su referencia.",
    "ARCHIVO_RECHAZADO": "El archivo fue rechazado por una comprobación de la fase. Revise sus incidencias antes de continuar."
};
    function detalleIncidencia(item) {
        if (!item || !Object.prototype.hasOwnProperty.call(diagnosticos, item.Codigo)) { return "La comprobación no pudo completarse con los datos disponibles."; }
        var text = diagnosticos[item.Codigo], supplied = typeof item.Mensaje === "string" ? item.Mensaje : "", tail = supplied.indexOf(text) === 0 ? supplied.slice(text.length) : "";
        if (/^(?: Longitud observada: [0-9]{1,10}\. Máximo permitido: [0-9]{1,10}\.)?(?: Segmento requerido: [0-9]{1,3} \(desde 1\)\.)?(?: Formato requerido: (?:yyyy-MM-dd|yyyyMMdd|dd-MM-yyyy|dd_MM_yyyy|dd\/MM\/yyyy H:mm:ss)\.)?$/.test(tail)) { text += tail; }
        var field = typeof item.Campo === "string" && /^(?:(?:CAMPO_EXPEDIENTE:)?(?:CODIGO|NOMBRE|FECHA_INICIAL|FECHA_FINAL|RESPONSABLE)|INDICE_GABINETE:[A-Za-z0-9_]{1,64}|TIPOLOGIA:TIPO_DOCUMENTAL)$/.test(item.Campo) ? item.Campo : "";
        if(field==='NOMBRE'&&['TEXTO_LEGACY_INVALIDO','NOMBRE_ARCHIVO_INVALIDO','FORMATO_NO_SOPORTADO'].indexOf(item.Codigo)!==-1){
            return 'Nombre PDF: '+(item.Codigo==='TEXTO_LEGACY_INVALIDO'?'El nombre contiene una comilla simple, una barra invertida u otro carácter que el destino no admite.':text)+' Completa «Nombre PDF corregido (opcional)» con un nombre válido terminado en .pdf y confirma el nombre y los índices en esta misma corrección.';
        }
        return (field ? field + ": " : "") + text;
    }
    function describirError(error, context) {
        error = error || {}; context = context || {};
        var code = error.codigo || error.message, phase = error.fase || context.fase || error.operacion,
            labels = {PrepararPlan:"Preparación de la revisión",ConfirmarPlan:"Confirmación del plan",RECEPCION:"Recepción de archivos",CREAR_EXPEDIENTE:"Creación del expediente",RETOMAR_CREACION:"Reanudación de la creación",MATERIALIZAR_VALORES:"Preparación de índices",ALMACENAR:"Almacenamiento documental",REANUDAR_LOTE:"Reanudación de la importación",ReanudarLote:"Reanudación de la importación"},
            text = Object.prototype.hasOwnProperty.call(diagnosticos, code) ? diagnosticos[code] : "No se pudo completar la solicitud de esta fase.",
            id = function (value) { return typeof value === "string" && /^[1-9][0-9]{0,9}$/.test(value) && Number(value) <= 4294967295; };
        if (["ACCESO_DENEGADO","SESION_REQUERIDA","SOLICITUD_NO_VERIFICADA"].indexOf(code) !== -1) { return text; }
        var selection = Number.isSafeInteger(error.cantidadArchivos) && error.cantidadArchivos > 0 && error.cantidadArchivos <= 262144 ? " de " + error.cantidadArchivos.toLocaleString("es-CO") + " PDF" : "";
        if (error.lecturaPosterior) { text = "La operación quedó confirmada, pero no se pudo actualizar su vista. Consulta el mismo lote; no repitas la operación."; if (phase === "RECEPCION" && Number.isSafeInteger(error.totalRecibidos) && error.totalRecibidos >= 0) { text += " Recepciones confirmadas de esta cola: " + error.totalRecibidos + "."; } }
        else if(phase==='CorregirIndicesArchivo'&&!error.resultadoIncierto&&Array.isArray(error.incidencias)&&error.incidencias.some(function(e){return e&&e.Campo==='NOMBRE'&&['TEXTO_LEGACY_INVALIDO','NOMBRE_ARCHIVO_INVALIDO','FORMATO_NO_SOPORTADO'].indexOf(e.Codigo)!==-1;})){
            text='No se confirmó la corrección de índices: el nombre PDF también requiere corrección.';
        }
        else if (phase === "PrepararPlan" && code === "REVISION_TAMANO_EXCEDIDO") {
            text = "La revisión" + selection + " supera el tamaño de datos que admite esta importación.";
            if(Number.isSafeInteger(error.caracteresSolicitud) && Number.isSafeInteger(error.limiteCaracteres) && error.limiteCaracteres > 0 && error.limiteCaracteres <= 262144 && error.caracteresSolicitud > error.limiteCaracteres){text += " Datos de revisión: " + error.caracteresSolicitud.toLocaleString("es-CO") + " caracteres. Máximo permitido: " + error.limiteCaracteres.toLocaleString("es-CO") + ".";}
            text += error.solicitudNoEnviada === true ? " La solicitud se detuvo antes de enviarla; no se guardó una revisión con este intento." : " No se recibió la revisión y no se pudo comprobar si quedó guardada.";
            text += " Se conserva tu selección y perfil. Todavía no se enviaron los PDF ni se crearon expedientes. Para procesar esta cantidad es necesario ajustar la capacidad del importador; repetir la misma revisión no resuelve el límite.";
        }
        else if (phase === "PrepararPlan" && error.resultadoIncierto) { if(code === "RESPUESTA_INVALIDA"){text = "No se pudo obtener la revisión" + selection + ": el servidor devolvió una respuesta no reconocida. No se pudo identificar la causa con esa respuesta.";} text += " No se recibió el resultado de la revisión; puede haber quedado guardada. Se conserva tu selección y perfil. Todavía no hay un lote confirmado con esta respuesta. Puedes preparar otra revisión manualmente cuando no haya una confirmación pendiente."; }
        else if (error.planPendiente && id(error.planPendiente)) { text = "No se pudo confirmar el resultado del plan " + error.planPendiente + ". Usa Verificar confirmación pendiente antes de confirmar otra vez."; }
        else if (error.resultadoIncierto) {
            if (code === "TIEMPO_AGOTADO" && Number.isFinite(error.esperaSegundos) && error.esperaSegundos > 0) { text = "El servidor no respondió dentro de los " + error.esperaSegundos + " segundos de espera de esta solicitud."; }
            text += ["CREAR_EXPEDIENTE","RETOMAR_CREACION"].indexOf(phase) !== -1 ? " No se confirmó la creación del expediente. Consulta el estado del lote; no repitas la creación." : " No se confirmó el resultado de esta fase. El servidor puede seguir procesándola. Consulta el estado del lote antes de repetir cualquier efecto.";
        }
        else if (phase === "PrepararPlan") { text += " Corrige la selección o la regla indicada y prepara una nueva revisión; esta acción no envía ni crea expedientes."; }
        else if (phase === "ConfirmarPlan") { text += " Conserva el plan y verifica su confirmación antes de decidir cómo continuar."; }
        else { text += " Actualiza el estado y utiliza únicamente las acciones disponibles para el recurso."; }
        if (Array.isArray(error.incidencias)) { text += error.incidencias.slice(0, 5).map(function (item) { return " " + incidenciaDiagnostica(item).Mensaje; }).join(""); if (error.incidencias.length > 5) { text += " Hay más incidencias en el detalle de revisión."; } }
        if (id(context.loteId)) { text += " Lote " + context.loteId + "."; }
        if (typeof error.operacionId === "string" && /^[a-f0-9]{32}$/i.test(error.operacionId)) { text += " Referencia de diagnóstico: " + error.operacionId.toLowerCase() + "."; }
        return (labels[phase] ? labels[phase] + ". " : "") + text;
    }
    function detalleOperacion(error, reference) {
        if (!error || !reference || ["ACCESO_DENEGADO","SESION_REQUERIDA","SOLICITUD_NO_VERIFICADA"].indexOf(error.codigo) !== -1) { return null; }
        var phases={RECEPCION:"Recepción del PDF",CREAR_EXPEDIENTE:"Creación del expediente",RETOMAR_CREACION:"Reanudación del expediente",MATERIALIZAR_VALORES:"Preparación de índices",ALMACENAR:"Guardado del documento",CERRAR_RESERVA:"Recuperación del archivo"};
        if (!Object.prototype.hasOwnProperty.call(phases,reference.fase)) { return null; }
        var known=Object.prototype.hasOwnProperty.call(diagnosticos,error.codigo), code=known?error.codigo:"RESPUESTA_INVALIDA";
        var cause=known?diagnosticos[code]:"No se pudo identificar la causa con la respuesta recibida.";
        if(known&&code==='RESPUESTA_INVALIDA'){cause='El servidor devolvió una respuesta no reconocida. No se pudo identificar la causa con esa respuesta.';}
        if(code === "TIEMPO_AGOTADO" && Number.isFinite(error.esperaSegundos) && error.esperaSegundos > 0 && error.esperaSegundos <= 3600){cause="El servidor no respondió dentro de los "+error.esperaSegundos+" segundos de espera de esta solicitud.";}
        var text=function(value,maximum){return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,maximum):'';};
        var relative=text(reference.rutaRelativa,1024);if(/^(?:[A-Za-z]:|[\\/])/.test(relative)){relative='';}
        var confirmed=error.lecturaPosterior===true;
        return {titulo:confirmed?"Operación confirmada; consulta pendiente":code==='TIEMPO_AGOTADO'?"Se agotó el tiempo de espera":code==='ERROR_RED'||code==='ERROR_TRANSPORTE'?"Se interrumpió la comunicación":"No se pudo completar la fase",
            causa:cause,codigo:code,httpStatus:Number.isInteger(error.httpStatus)&&error.httpStatus>=100&&error.httpStatus<=599?error.httpStatus:null,
            incidencias:(Array.isArray(error.incidencias)?error.incidencias:[]).slice(0,128).map(function(item){
                var knownIncident=item&&Object.prototype.hasOwnProperty.call(diagnosticos,item.Codigo);
                var field=item&&typeof item.Campo==='string'&&/^(?:(?:CAMPO_EXPEDIENTE:)?(?:CODIGO|NOMBRE|FECHA_INICIAL|FECHA_FINAL|RESPONSABLE)|INDICE_GABINETE:[A-Za-z0-9_]{1,64}|TIPOLOGIA:TIPO_DOCUMENTAL|reglas|seleccion|recepcion|creacion|almacenamiento|confirmacion)$/.test(item.Campo)?item.Campo:'seleccion';
                var projected=incidenciaDiagnostica(item);
                return {campo:projected.Campo||field,codigo:knownIncident?item.Codigo:'COMPROBACION_NO_COMPLETADA',mensaje:projected.Mensaje};
            }),fase:phases[reference.fase],tipo:reference.tipo,nombre:text(reference.nombre,255),rutaRelativa:relative,
            id:/^[1-9][0-9]{0,9}$/.test(reference.recursoId||reference.id||'')&&Number(reference.recursoId||reference.id)<=4294967295?reference.recursoId||reference.id:null,
            posicion:Number.isInteger(reference.posicion)&&reference.posicion>0&&Number.isInteger(reference.total)&&reference.posicion<=reference.total?reference.posicion:null,total:reference.total,
            certeza:confirmed?"La operación quedó confirmada. Falló la consulta posterior; el resultado confirmado se conserva.":error.resultadoIncierto?"Todavía no se sabe si esta operación terminó. El servidor puede seguir procesándola.":"Esta solicitud no obtuvo una confirmación válida. Revisa el estado registrado del recurso.",
            siguiente:"Pulsa «Consultar resultado» para actualizar este lote y revisar el recurso indicado. La consulta no repite la operación.",
            operacionId:/^[a-f0-9]{32}$/i.test(error.operacionId||'')?error.operacionId.toLowerCase():null,
            intentoId:/^[1-9][0-9]{0,9}$/.test(error.intentoId||'')&&Number(error.intentoId)<=4294967295?error.intentoId:null};
    }
    function incidenciaDiagnostica(v) {
        var known=v&&Object.prototype.hasOwnProperty.call(diagnosticos,v.Codigo),result={Codigo:known?v.Codigo:'COMPROBACION_NO_COMPLETADA',Mensaje:detalleIncidencia(v)};
        if(!known){return result;}
        var labels={'DOCUMENTO:IDENTIDAD':'Identidad documental','DOCUMENTO:NOMBRE_TECNICO':'Nombre técnico','DOCUMENTO:NOMBRE_LISTADO':'Nombre del listado documental','DOCUMENTO:FORMATO':'Formato del archivo','DOCUMENTO:CLASIFICACION':'Clasificación documental','DOCUMENTO:GABINETE':'Gabinete de destino','DOCUMENTO:INCORPORACION':'Relación con el expediente','TIPOLOGIA:TIPO_DOCUMENTAL':'Tipología documental'},field=v.Campo;
        if(Object.prototype.hasOwnProperty.call(labels,field)){result.Campo=field;result.Mensaje+=' Campo: '+labels[field]+'.';}
        else if(typeof field==='string'){
            var match=/^(ARCHIVO|INDICE_GABINETE):([1-9][0-9]{0,9})$/.exec(field);
            if(match&&Number(match[2])<=4294967295){result.Campo=field;result.Mensaje+=match[1]==='ARCHIVO'?' Archivo '+match[2]+'.':' Campo: Índice '+match[2]+'.';}
        }
        return result;
    }
    function normalizarDiagnosticos(data, request) {
        var id=function(v){return typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&Number(v)<=4294967295;};
        if(!data||typeof data.disponible!=='boolean'||!Array.isArray(data.elementos)||data.elementos.length>(request.tamanoPagina||20)||data.elementos.length>100){throw fallo('RESPUESTA_INVALIDA');}
        if(data.hastaId!==null&&data.hastaId!==undefined&&!id(data.hastaId)||data.siguienteCursor!==null&&data.siguienteCursor!==undefined&&!id(data.siguienteCursor)){throw fallo('RESPUESTA_INVALIDA');}
        if(!data.disponible&&data.elementos.length){throw fallo('RESPUESTA_INVALIDA');}
        var previous=Infinity;
        var rows=data.elementos.map(function(row){
            if(!row||!id(row.diagnosticoId)||!/^[a-f0-9]{32}$/.test(row.operacionId||'')||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(row.ocurridoUtc||'')||!Number.isFinite(Date.parse(row.ocurridoUtc))||!id(data.hastaId)||Number(row.diagnosticoId)>Number(data.hastaId)||Number(row.diagnosticoId)>=previous||request.antesDeId&&Number(row.diagnosticoId)>=Number(request.antesDeId)){throw fallo('RESPUESTA_INVALIDA');}
            previous=Number(row.diagnosticoId);
            var item={diagnosticoId:row.diagnosticoId,operacionId:row.operacionId,ocurridoUtc:row.ocurridoUtc,detalleLimitado:row.detalleLimitado===true};
            ['planId','loteId','raizId','archivoId','intentoId'].forEach(function(k){if(row[k]!==null&&row[k]!==undefined&&!id(row[k])){throw fallo('RESPUESTA_INVALIDA');}item[k]=row[k]||null;});
            if(request.loteId&&item.loteId!==request.loteId||request.planId&&item.planId!==request.planId||request.recursoId&&item[request.tipoRecurso==='ARCHIVO'?'archivoId':'raizId']!==request.recursoId||request.operacionId&&item.operacionId!==request.operacionId){throw fallo('RESPUESTA_INVALIDA');}
            item.codigo=row.codigo==='OK'&&row.clasificacion==='RESULTADO_OBSERVADO'?'OK':Object.prototype.hasOwnProperty.call(diagnosticos,row.codigo)?row.codigo:'ERROR_INTERNO';
            item.causa=item.codigo==='OK'?'La fase observada quedó confirmada. Consulta el estado actual del recurso.':diagnosticos[item.codigo]||'No se pudo identificar la causa exacta.';
            item.fase=['PREPARACION','CONFIRMACION','RECEPCION','CREACION','ALMACENAMIENTO','MATERIALIZAR_VALORES','CORREGIR_NOMBRE','RECUPERACION','DETENCION','REANUDACION','OPERATIVA'].indexOf(row.fase)!==-1?row.fase:'OPERATIVA';
            item.clasificacion=['RECHAZO_CONOCIDO','FALLO_TECNICO','ERROR_NO_CLASIFICADO','RESULTADO_OBSERVADO'].indexOf(row.clasificacion)!==-1?row.clasificacion:'ERROR_NO_CLASIFICADO';
            item.certezaObservada=['NO_INICIADO','PENDIENTE','INCIERTO','CONFIRMADO'].indexOf(row.certezaObservada)!==-1?row.certezaObservada:'INCIERTO';
            item.puntos=(Array.isArray(row.puntos)?row.puntos:[]).filter(function(p,i,all){return typeof p==='string'&&Object.prototype.hasOwnProperty.call(puntosDiagnostico,p)&&all.indexOf(p)===i;}).slice(0,4).map(function(p){return {codigo:p,descripcion:puntosDiagnostico[p]};});
            item.incidencias=(Array.isArray(row.incidencias)?row.incidencias:[]).slice(0,16).map(incidenciaDiagnostica);
            return item;
        });
        if(data.siguienteCursor&&(!rows.length||data.siguienteCursor!==rows[rows.length-1].diagnosticoId)){throw fallo('RESPUESTA_INVALIDA');}
        return {disponible:data.disponible,hastaId:data.hastaId||null,siguienteCursor:data.siguienteCursor||null,elementos:rows};
    }
    function sobre(raw) {
        var value = raw && Object.prototype.hasOwnProperty.call(raw, "d") ? raw.d : raw;
        return value && typeof value === "object" && !Array.isArray(value) && typeof value.ok === "boolean" &&
            typeof value.codigo === "string" && typeof value.mensaje === "string" && Array.isArray(value.incidencias) ? value : null;
    }
    function ruta(value) { return typeof value === "string" && /^\/(?!\/)/.test(value) && !/[?#\\\x00-\x20]/.test(value); }
    function rechazoTamanoAsmx(raw, status) {
        return status >= 500 && status < 600 && raw && !Array.isArray(raw) &&
            ["System.ArgumentException","System.InvalidOperationException"].indexOf(raw.ExceptionType) !== -1 &&
            typeof raw.Message === "string" && raw.Message.length <= 4096 && /\bmaxJsonLength\b/i.test(raw.Message) && /(?:length|longitud)[\s\S]{0,512}(?:exceed|supera|exced)/i.test(raw.Message);
    }
    function idRecuperacion(v) { return typeof v === "string" && /^[1-9][0-9]{0,9}$/.test(v) && Number(v) <= 4294967295; }
    function revisionRecuperacion(v) { return Number.isInteger(v) && v > 0 && v <= 4294967295; }
    function camposRecuperacion(v, names) { return v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).sort().join("|") === names.slice().sort().join("|"); }
    function solicitudRecuperacion(v) {
        if (!camposRecuperacion(v,["loteId","intentoId","revisionLoteEsperada","revisionArchivoEsperada"]) || !idRecuperacion(v.loteId) || !idRecuperacion(v.intentoId) || !revisionRecuperacion(v.revisionLoteEsperada) || !revisionRecuperacion(v.revisionArchivoEsperada)) { throw fallo("SOLICITUD_INVALIDA",0,false); }
        return {loteId:v.loteId,intentoId:v.intentoId,revisionLoteEsperada:v.revisionLoteEsperada,revisionArchivoEsperada:v.revisionArchivoEsperada};
    }
    function solicitudRevisionDocumento(v) {
        if (!camposRecuperacion(v,["loteId","intentoId","revisionEsperada"]) || !idRecuperacion(v.loteId) || !idRecuperacion(v.intentoId) || !revisionRecuperacion(v.revisionEsperada)) { throw fallo("SOLICITUD_INVALIDA",0,false); }
        return {loteId:v.loteId,intentoId:v.intentoId,revisionEsperada:v.revisionEsperada};
    }
    function solicitudContinuidad(op,v){
        var resultQuery=op==='ConsultarResultadoContinuidad',mutation=op==='ContinuarPendientesSeguros',fields=resultQuery?['loteId','claveOperacion']:['loteId','revisionEsperada','pagina','tamanoPagina'];
        if(!resultQuery&&v&&Object.prototype.hasOwnProperty.call(v,'archivoId'))fields.push('archivoId');
        if(mutation)fields=fields.concat(['observacion','claveOperacion']);
        if(!camposRecuperacion(v,fields)||!idRecuperacion(v.loteId)||(resultQuery||mutation)&&!(/^[a-f0-9]{32}$/.test(v.claveOperacion||''))){throw fallo('SOLICITUD_INVALIDA');}
        if(resultQuery)return {loteId:v.loteId,claveOperacion:v.claveOperacion};
        if(!revisionRecuperacion(v.revisionEsperada)||v.revisionEsperada>=4294967294||!Number.isInteger(v.pagina)||v.pagina<1||!Number.isInteger(v.tamanoPagina)||v.tamanoPagina<1||v.tamanoPagina>25||(v.pagina-1)*v.tamanoPagina>4294967295||v.archivoId!=null&&(!idRecuperacion(v.archivoId)||v.pagina!==1)||mutation&&(typeof v.observacion!=='string'||!v.observacion||v.observacion.length>8192)){throw fallo('SOLICITUD_INVALIDA');}
        var copy={loteId:v.loteId,revisionEsperada:v.revisionEsperada,pagina:v.pagina,tamanoPagina:v.tamanoPagina,archivoId:v.archivoId==null?null:v.archivoId};if(mutation){copy.observacion=v.observacion;copy.claveOperacion=v.claveOperacion;}return copy;
    }
    function solicitudCierreLote(op,r){
        var fields=op==='VerificarCerrarLote'?['loteId','revisionEsperada','claveOperacion']:['loteId','claveOperacion'];
        if(!camposRecuperacion(r,fields)||!idRecuperacion(r.loteId)||!/^[a-f0-9]{32}$/.test(r.claveOperacion||'')||op==='VerificarCerrarLote'&&(!revisionRecuperacion(r.revisionEsperada)||r.revisionEsperada>=4294967294)){throw fallo('SOLICITUD_INVALIDA');}
        return Object.assign({},r);
    }
    function respuestaCierreLote(op,d,r){
        var history=op==='ConsultarResultadoCierreLote',invalid=function(){return fallo('RESPUESTA_INVALIDA',200,!history);};
        if(history&&d===null){return null;}
        if(!camposRecuperacion(d,['loteId','claveOperacion','revisionLote','estado','cerrado','repeticion','archivosVerificados','totalArchivos','codigo','raizId','archivoId'])||d.loteId!==r.loteId||d.claveOperacion!==r.claveOperacion||!revisionRecuperacion(d.revisionLote)||typeof d.cerrado!=='boolean'||typeof d.repeticion!=='boolean'||typeof d.codigo!=='string'||!/^[A-Z][A-Z0-9_]{0,79}$/.test(d.codigo)||typeof d.estado!=='string'||!/^[A-Z_]{1,40}$/.test(d.estado)||!Number.isInteger(d.totalArchivos)||d.totalArchivos<1||!Number.isInteger(d.archivosVerificados)||d.archivosVerificados<0||d.archivosVerificados>d.totalArchivos||d.raizId!==null&&!idRecuperacion(d.raizId)||d.archivoId!==null&&!idRecuperacion(d.archivoId)){throw invalid();}
        if(d.cerrado){if(d.estado!=='COMPLETADO'||d.codigo!=='LOTE_CERRADO_VERIFICADO'||d.archivosVerificados!==d.totalArchivos||d.raizId!==null||d.archivoId!==null||history&&!d.repeticion||!history&&d.revisionLote!==r.revisionEsperada+1){throw invalid();}}
        else if(history||d.repeticion||d.estado==='COMPLETADO'||d.revisionLote!==r.revisionEsperada){throw invalid();}
        return d;
    }
    function solicitudRestauracion(op,r){
        var history=op==='ConsultarResultadoRestauracion',mutation=op==='RestaurarMetadatosDocumento',fields=history?['loteId','claveOperacion']:['loteId','intentoId','revisionEsperada'];
        if(mutation)fields=fields.concat(['claveOperacion','observacion']);
        if(!camposRecuperacion(r,fields)||!idRecuperacion(r.loteId)||!history&&(!idRecuperacion(r.intentoId)||!revisionRecuperacion(r.revisionEsperada)||r.revisionEsperada>=4294967294)||(history||mutation)&&!/^[a-f0-9]{32}$/.test(r.claveOperacion||'')||mutation&&(typeof r.observacion!=='string'||!r.observacion||r.observacion.length>8192)){throw fallo('SOLICITUD_INVALIDA');}
        return JSON.parse(JSON.stringify(r));
    }
    function respuestaRestauracion(op,d,r){
        var query=op==='ConsultarRestauracionDocumento',history=op==='ConsultarResultadoRestauracion',invalid=function(){return fallo('RESPUESTA_INVALIDA',200,!query&&!history);};
        if(history&&d===null)return null;
        if(query){
            if(!camposRecuperacion(d,['loteId','raizId','archivoId','intentoId','documentoId','inventarioId','revisionLote','revisionArchivo','puedeRestaurar','motivo','diferencias','observacion','caducaUtc'])||d.loteId!==r.loteId||d.intentoId!==r.intentoId||d.revisionLote!==r.revisionEsperada||!['raizId','archivoId','documentoId','inventarioId'].every(function(k){return idRecuperacion(d[k]);})||!revisionRecuperacion(d.revisionArchivo)||typeof d.puedeRestaurar!=='boolean'||d.puedeRestaurar!==(d.motivo===null)||d.motivo!==null&&(typeof d.motivo!=='string'||!/^[A-Z][A-Z0-9_]{0,79}$/.test(d.motivo))||!Array.isArray(d.diferencias)||d.diferencias.length>256){throw invalid();}
            var seen=new Set();d.diferencias.forEach(function(c){if(!camposRecuperacion(c,['clave','campo','actual','esperado'])||typeof c.clave!=='string'||!/^[a-z][a-z0-9_]{0,79}$/.test(c.clave)||seen.has(c.clave)||typeof c.campo!=='string'||!/^[A-Z][A-Z0-9_]*:[A-Z0-9_]{1,64}$/.test(c.campo)||[c.actual,c.esperado].some(function(v){return v!==null&&(typeof v!=='string'||v.length>4096);}))throw invalid();seen.add(c.clave);});
            if(d.puedeRestaurar){if(d.diferencias.length<1||d.diferencias.length>3||d.diferencias.some(function(c){return ['nombre','nombre_indice','segundo_nombre'].indexOf(c.clave)===-1||c.actual===c.esperado||typeof c.esperado!=='string'||!c.esperado;})||typeof d.observacion!=='string'||!d.observacion||d.observacion.length>8192||typeof d.caducaUtc!=='string'||!Number.isFinite(Date.parse(d.caducaUtc)))throw invalid();}
            else if(d.observacion!==null||d.caducaUtc!==null)throw invalid();
        }else if(!camposRecuperacion(d,['loteId','archivoId','intentoId','documentoId','inventarioId','revisionLote','revisionArchivo','claveOperacion','repeticion','verificado'])||d.loteId!==r.loteId||d.claveOperacion!==r.claveOperacion||!['archivoId','intentoId','documentoId','inventarioId'].every(function(k){return idRecuperacion(d[k]);})||!revisionRecuperacion(d.revisionLote)||!revisionRecuperacion(d.revisionArchivo)||typeof d.repeticion!=='boolean'||d.verificado!==true||history&&!d.repeticion||!history&&(d.intentoId!==r.intentoId||d.revisionLote<=r.revisionEsperada)){throw invalid();}
        return JSON.parse(JSON.stringify(d));
    }
    function respuestaContinuidad(op,d,r){
        var query=op==='ConsultarContinuidadSegura',history=op==='ConsultarResultadoContinuidad',invalid=function(){return fallo('RESPUESTA_INVALIDA',200,!query&&!history);};
        if(history&&d===null)return null;
        if(query){
            if(!d||['RECIBIENDO','LISTO','EN_CURSO','DETENIDO','PARCIAL','PENDIENTE_VERIFICACION','COMPLETADO','FALLIDO'].indexOf(d.estado)===-1||typeof d.caducaUtc!=='string'||d.puedeContinuar!==(d.motivo===null)){throw invalid();}
            if(!camposRecuperacion(d,['loteId','revisionLote','estado','detencionSolicitada','pagina','tamanoPagina','hayMas','puedeContinuar','motivo','excluidos','recursos','observacion','caducaUtc'])||d.loteId!==r.loteId||d.revisionLote!==r.revisionEsperada||d.pagina!==r.pagina||d.tamanoPagina!==r.tamanoPagina||typeof d.detencionSolicitada!=='boolean'||typeof d.hayMas!=='boolean'||typeof d.puedeContinuar!=='boolean'||typeof d.estado!=='string'||d.motivo!==null&&(typeof d.motivo!=='string'||!/^[A-Z][A-Z0-9_]{0,79}$/.test(d.motivo))||!Array.isArray(d.excluidos)||d.excluidos.length>32||d.excluidos.some(function(id){return !idRecuperacion(id);})||new Set(d.excluidos).size!==d.excluidos.length||!Array.isArray(d.recursos)||d.recursos.length>r.tamanoPagina||typeof d.observacion!=='string'||!d.observacion||d.observacion.length>8192||!Number.isFinite(Date.parse(d.caducaUtc))){throw invalid();}
            var seen=new Set();d.recursos.forEach(function(item){if(!camposRecuperacion(item,['archivoId','raizId','revisionArchivo','revisionRaiz','elegible','motivo'])||!idRecuperacion(item.archivoId)||!idRecuperacion(item.raizId)||!revisionRecuperacion(item.revisionArchivo)||!revisionRecuperacion(item.revisionRaiz)||typeof item.elegible!=='boolean'||item.elegible!==(item.motivo===null)||!item.elegible&&(typeof item.motivo!=='string'||!/^[A-Z][A-Z0-9_]{0,79}$/.test(item.motivo))||seen.has(item.archivoId)||r.archivoId!==null&&item.archivoId!==r.archivoId||item.elegible&&d.excluidos.indexOf(item.archivoId)!==-1){throw invalid();}seen.add(item.archivoId);});
            if(d.puedeContinuar&&(!d.detencionSolicitada||d.motivo!==null||['EN_CURSO','PARCIAL','PENDIENTE_VERIFICACION'].indexOf(d.estado)===-1||!d.recursos.some(function(x){return x.elegible;}))){throw invalid();}
        }else{
            if(!camposRecuperacion(d,['loteId','claveOperacion','revisionLote','estado','detencionSolicitada','repeticion'])||d.loteId!==r.loteId||d.claveOperacion!==r.claveOperacion||!revisionRecuperacion(d.revisionLote)||['EN_CURSO','PARCIAL','PENDIENTE_VERIFICACION'].indexOf(d.estado)===-1||d.detencionSolicitada!==false||typeof d.repeticion!=='boolean'||history&&!d.repeticion||!history&&d.revisionLote!==r.revisionEsperada+1){throw invalid();}
        }
        return JSON.parse(JSON.stringify(d));
    }
    function respuestaRevisionDocumento(d,r) {
        var invalid=function(){return fallo("RESPUESTA_INVALIDA",200,false);};
        var fields=["loteId","raizId","archivoId","intentoId","revisionLote","revisionRaiz","revisionArchivo","completa","coincide","codigo","capacidadMetadatos","motivoCapacidad","diferencias","observacion","caducaUtc"];
        if(!camposRecuperacion(d,fields)||d.loteId!==r.loteId||d.intentoId!==r.intentoId||!idRecuperacion(d.raizId)||!idRecuperacion(d.archivoId)||d.revisionLote!==r.revisionEsperada||!revisionRecuperacion(d.revisionRaiz)||!revisionRecuperacion(d.revisionArchivo)||typeof d.completa!=="boolean"||typeof d.coincide!=="boolean"||typeof d.capacidadMetadatos!=="boolean"||typeof d.codigo!=="string"||!/^[A-Z][A-Z0-9_]{0,79}$/.test(d.codigo)||typeof d.motivoCapacidad!=="string"||!/^[A-Z][A-Z0-9_]{0,79}$/.test(d.motivoCapacidad)||!Array.isArray(d.diferencias)||d.diferencias.length>256||typeof d.observacion!=="string"||d.observacion.length<1||d.observacion.length>8192||typeof d.caducaUtc!=="string"||!Number.isFinite(Date.parse(d.caducaUtc))){throw invalid();}
        if(!d.completa&&(d.coincide||d.capacidadMetadatos||d.diferencias.length)||d.coincide&&d.diferencias.length||d.completa&&!d.coincide&&!d.diferencias.length){throw invalid();}
        var seen=Object.create(null);
        d.diferencias.forEach(function(c){
            if(!camposRecuperacion(c,["clave","campo","actual","esperado"])||typeof c.clave!=="string"||!/^[a-z][a-z0-9_]{0,79}$/.test(c.clave)||seen[c.clave]||typeof c.campo!=="string"||!/^[A-Z][A-Z0-9_]*:[A-Z0-9_]{1,64}$/.test(c.campo)||[c.actual,c.esperado].some(function(v){return v!==null&&(typeof v!=="string"||v.length>4096);})){throw invalid();}
            seen[c.clave]=true;
        });
        return JSON.parse(JSON.stringify(d));
    }
    function respuestaRecuperacion(op, d, r) {
        var consulta=op==="ConsultarRecuperacionDocumentoV2", invalid=function(){return fallo("RESPUESTA_INVALIDA",200,!consulta);};
        if (!d || d.loteId!==r.loteId || d.intentoId!==r.intentoId) {throw invalid();}
        if (consulta) {
            var fields=["loteId","raizId","archivoId","intentoId","revisionLote","revisionArchivo","faseObservada","creacionConfirmada","cierreDisponible","motivo"], motives=["PREPARADO_CANDIDATO","INTENTO_CERRADO","EVIDENCIA_INSUFICIENTE","INVOCACION_AUTORIZADA_SIN_RETORNO","OPERACION_ACTIVA","REVISION_DESACTUALIZADA","CAPACIDAD_NO_DISPONIBLE"];
            var extended=Object.prototype.hasOwnProperty.call(d,'capacidadVersion')||Object.prototype.hasOwnProperty.call(d,'confirmacionDisponible');
            if(extended){fields=fields.concat(['capacidadVersion','confirmacionDisponible']);motives=motives.concat(['RETORNO_CANDIDATO','DOCUMENTO_YA_CONFIRMADO']);if(d.capacidadVersion!==1||typeof d.confirmacionDisponible!=='boolean'){throw invalid();}}
            if(!camposRecuperacion(d,fields)||!idRecuperacion(d.raizId)||!idRecuperacion(d.archivoId)||!revisionRecuperacion(d.revisionLote)||!revisionRecuperacion(d.revisionArchivo)||typeof d.creacionConfirmada!=="boolean"||typeof d.cierreDisponible!=="boolean"||motives.indexOf(d.motivo)===-1||["PREPARADO","AUTORIZADO","RETORNO_OBSERVADO","RESULTADO","DESCONOCIDA"].indexOf(d.faseObservada)===-1){throw invalid();}
            if(d.cierreDisponible && (d.faseObservada!=="PREPARADO"||!d.creacionConfirmada||d.motivo!=="PREPARADO_CANDIDATO"||d.revisionLote!==r.revisionLoteEsperada||d.revisionArchivo!==r.revisionArchivoEsperada)){throw invalid();}
            if(!d.cierreDisponible&&d.motivo==="PREPARADO_CANDIDATO"||d.motivo==="INTENTO_CERRADO"&&d.faseObservada!=="RESULTADO"||d.motivo==="INVOCACION_AUTORIZADA_SIN_RETORNO"&&d.faseObservada!=="AUTORIZADO"){throw invalid();}
            if(d.confirmacionDisponible===true&&(d.cierreDisponible||!d.creacionConfirmada||d.faseObservada!=='RETORNO_OBSERVADO'||d.motivo!=='RETORNO_CANDIDATO'||d.revisionLote!==r.revisionLoteEsperada||d.revisionArchivo!==r.revisionArchivoEsperada)){throw invalid();}
            if(d.motivo==='RETORNO_CANDIDATO'&&d.confirmacionDisponible!==true||d.motivo==='DOCUMENTO_YA_CONFIRMADO'&&(d.faseObservada!=='RESULTADO'||d.cierreDisponible||d.confirmacionDisponible)){throw invalid();}
            if(d.revisionLote<r.revisionLoteEsperada||d.revisionArchivo<r.revisionArchivoEsperada){throw invalid();}
        } else {
            var resultFields=["loteId","intentoId","fase","estado","codigo","resuelta","repeticion","cierreSinInvocacion","documentoConfirmado","expedienteId","relacionNivelId","gabineteId","documentoId","inventarioId"], positive=d.estado==="CONFIRMADO"&&d.codigo==="DOCUMENTO_CONFIRMADO", negative=d.estado==="RECHAZADO"&&d.codigo==="EJECUCION_CERRADA_SIN_INVOCACION";
            if(!camposRecuperacion(d,resultFields)||d.fase!=="ALMACENAR"||d.resuelta!==true||typeof d.repeticion!=="boolean"||!idRecuperacion(d.expedienteId)||!idRecuperacion(d.relacionNivelId)||!idRecuperacion(d.gabineteId)||!positive&&!negative||d.documentoConfirmado!==positive||d.cierreSinInvocacion!==negative){throw invalid();}
            if(positive? !idRecuperacion(d.documentoId)||!idRecuperacion(d.inventarioId): d.documentoId!==null||d.inventarioId!==null){throw invalid();}
        }
        return JSON.parse(JSON.stringify(d));
    }
    function crear(options) {
        var ultimaPersistencia = null;
        if (!options || !ruta(options.url) || !ruta(options.uploadUrl) || typeof options.token !== "string" || !options.token) { throw fallo("CONTEXTO_INVALIDO"); }
        var closed = false, pending = [], token = options.token;
        function send(url, body, multipart, mutation, progress, operation, phase) {
            var xhr, finished = false, cancel;
            var promise = new Promise(function (resolve, reject) {
                function finish(error, value) {
                    if (finished) { return; } finished = true;
                    pending = pending.filter(function (item) { return item !== cancel; });
                    if (xhr) { xhr.onload = xhr.onerror = xhr.ontimeout = xhr.onabort = null; if (xhr.upload) { xhr.upload.onprogress = null; } }
                    if (error) { reject(error); } else { resolve(value); }
                }
                cancel = function () { if (xhr && !finished) { try { xhr.abort(); } catch (_) {} } finish(fallo("SOLICITUD_CANCELADA", 0, mutation)); };
                if (closed) { finish(fallo("SESION_REQUERIDA", 401, false)); return; }
                pending.push(cancel);
                try {
                    xhr = options.xhrFactory ? options.xhrFactory() : new env.XMLHttpRequest();
                    xhr.open("POST", url, true);
                    // Recepcion y guardado esperan el acuse real del servidor.
                    // El cierre puede cancelar la espera, nunca revierte el efecto.
                    xhr.timeout = operation==='VerificarCerrarLote'?390000:multipart || operation === 'AvanzarLote' && phase === 'ALMACENAR' ? 0 : options.timeout || 30000;
                    xhr.setRequestHeader("X-Importacion-Carpetas-CSRF", token);
                    if (!multipart) { xhr.setRequestHeader("Content-Type", "application/json; charset=utf-8"); }
                    xhr.onload = function () {
                        // DIAG-IC-RESGUARDO-02: respuesta ilegible, timeout o corte de red no prueban fallo del negocio.
                        // Mantener incertidumbre y consulta de la misma referencia; nunca mostrar responseText ni reenviar.
                        var response = null, raw = null;
                        try { raw = JSON.parse(xhr.responseText); response = sobre(raw); } catch (_) {}
                        if (xhr.status === 401 || xhr.status === 403) { closed = true; token = ""; }
                        if (!response && (xhr.status === 401 || xhr.status === 403)) { finish(fallo(xhr.status === 401 ? "SESION_REQUERIDA" : "ACCESO_DENEGADO",xhr.status,false));return; }
                        if (!response) { finish(fallo(operation === "PrepararPlan" && (xhr.status === 413 || rechazoTamanoAsmx(raw,xhr.status)) ? "REVISION_TAMANO_EXCEDIDO" : "RESPUESTA_INVALIDA", xhr.status, mutation)); return; }
                        if (response.diagnostico && ["ACCESO_DENEGADO","SESION_REQUERIDA","SOLICITUD_NO_VERIFICADA"].indexOf(response.codigo) === -1 && /^[a-f0-9]{32}$/.test(response.diagnostico.operacionId || "") && ["REGISTRADO","NO_CONFIRMADO","NO_DISPONIBLE","NO_VINCULABLE"].indexOf(response.diagnostico.estadoPersistencia) !== -1) { ultimaPersistencia = {operacionId:response.diagnostico.operacionId,estadoPersistencia:response.diagnostico.estadoPersistencia}; }
                        if (!response.ok || xhr.status < 200 || xhr.status >= 300) {
                            var error = fallo(response.codigo, xhr.status, mutation && (xhr.status >= 500 || response.codigo === "RESULTADO_INCIERTO" || response.codigo === "OPERACION_EN_CURSO"));
                            error.incidencias = ["ACCESO_DENEGADO","SESION_REQUERIDA"].indexOf(response.codigo) === -1 ? response.incidencias.slice(0, 128).map(function (item) { return {Campo:item && item.Campo, Codigo:item && item.Codigo, Mensaje:detalleIncidencia({Codigo:item && item.Codigo,Mensaje:item && item.Mensaje})}; }) : [];
                            if (typeof response.operacionId === "string" && /^[a-f0-9]{32}$/i.test(response.operacionId)) { error.operacionId = response.operacionId.toLowerCase(); }
                            if (["ACCESO_DENEGADO","SESION_REQUERIDA"].indexOf(response.codigo) === -1 && response.datos && typeof response.datos.intentoId === "string" && /^[1-9][0-9]{0,9}$/.test(response.datos.intentoId) && Number(response.datos.intentoId) <= 4294967295) { error.intentoId = response.datos.intentoId; }
                            if(response.codigo==='ARCHIVO_NO_DISPONIBLE'){
                                var data=response.datos, validId=function(v){return typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&Number(v)<=4294967295;};
                                if(data && validId(data.loteId)&&validId(data.archivoId)&&validId(data.raizId)&&['CREAR_EXPEDIENTE','ALMACENAR'].indexOf(data.fase)!==-1&&['ORIGINAL_AUSENTE','ORIGINAL_ALTERADO','ORIGINAL_ILEGIBLE','ORIGINAL_NO_COMPROBADO'].indexOf(data.causa)!==-1&&data.certeza==='NO_INICIADO'){
                                    error.noDisponible={loteId:data.loteId,archivoId:data.archivoId,raizId:data.raizId,fase:data.fase,causa:data.causa,certeza:data.certeza};
                                } else {error=fallo('RESPUESTA_INVALIDA',xhr.status,mutation);}
                            }
                            finish(error); return;
                        }
                        if(operation==="RecuperarDocumentoV2"&&(!response.datos||response.codigo!==response.datos.codigo)){finish(fallo("RESPUESTA_INVALIDA",xhr.status,true));return;}
                        finish(null, response.datos);
                    };
                    xhr.onerror = function () { finish(fallo("ERROR_RED", xhr.status, mutation)); };
                    xhr.ontimeout = function () { var error=fallo("TIEMPO_AGOTADO", xhr.status, mutation); error.esperaSegundos=xhr.timeout/1000; finish(error); };
                    xhr.onabort = function () { finish(fallo("SOLICITUD_CANCELADA", xhr.status, mutation)); };
                    if (xhr.upload && progress) {
                        xhr.upload.onprogress = function (event) {
                            // Bytes de la peticion multipart; no equivalen a recepcion o incorporacion.
                            if (!finished && event.lengthComputable) { try { progress({enviados:event.loaded, total:event.total, fase:"TRANSFERENCIA"}); } catch (_) {} }
                        };
                    }
                    xhr.send(body);
                } catch (_) { finish(fallo("ERROR_TRANSPORTE", 0, mutation)); }
            });
            promise.cancelar = function () { if (cancel) { cancel(); } }; return promise;
        }
        function invocar(operation, request) {
            var recuperacion=["RecuperarDocumentoV2","ConsultarRecuperacionDocumentoV2"].indexOf(operation)!==-1;
            if(recuperacion){try{request=solicitudRecuperacion(request);}catch(e){return Promise.reject(e);}}
            var revisionDocumento=operation==="ConsultarRevisionDocumento";
            var cierreLote=['VerificarCerrarLote','ConsultarResultadoCierreLote'].indexOf(operation)!==-1;
            if(cierreLote){try{request=solicitudCierreLote(operation,request);}catch(e){return Promise.reject(e);}}
            var continuidad=['ConsultarContinuidadSegura','ContinuarPendientesSeguros','ConsultarResultadoContinuidad'].indexOf(operation)!==-1;
            var restauracion=['ConsultarRestauracionDocumento','RestaurarMetadatosDocumento','ConsultarResultadoRestauracion'].indexOf(operation)!==-1;
            if(restauracion){try{request=solicitudRestauracion(operation,request);}catch(e){return Promise.reject(e);}}
            if(continuidad){try{request=solicitudContinuidad(operation,request);}catch(e){return Promise.reject(e);}}
            if(revisionDocumento){try{request=solicitudRevisionDocumento(request);}catch(e){return Promise.reject(e);}}
            if (operations.indexOf(operation) === -1 && !revisionDocumento && !continuidad && !restauracion && !cierreLote || !request || typeof request !== "object" || Array.isArray(request)) { return Promise.reject(fallo("SOLICITUD_INVALIDA")); }
            var body;
            try { body = JSON.stringify({solicitud:request}); } catch (_) { return Promise.reject(fallo("SOLICITUD_INVALIDA")); }
            function contextoError(error) {
                error.operacion = operation; error.fase = ["ConsultarRecuperacionRecepcion","RecuperarRecepcion","ConsultarResultadoRecuperacionRecepcion"].indexOf(operation)!==-1 ? "RECEPCION" : request.fase || operation;
                if(operation === "PrepararPlan" && ["ACCESO_DENEGADO","SESION_REQUERIDA","SOLICITUD_NO_VERIFICADA"].indexOf(error.codigo) === -1 && Array.isArray(request.archivos)) { error.cantidadArchivos = request.archivos.length; }
                return error;
            }
            var limit=options.maximoJsonSolicitud;
            var segmented = ["IniciarPreparacionPlan","RegistrarPartePreparacion","ConsultarPreparacionPlan","ValidarPartePreparacion","SellarPreparacionPlan","ConsultarRevisionPlan"].indexOf(operation) !== -1;
            if (segmented) { limit = Math.min(65536,Number.isSafeInteger(limit) && limit > 0 ? limit : 65536); }
            if(!closed && (operation === "PrepararPlan" || segmented) && Number.isSafeInteger(limit) && limit > 0 && limit <= 262144 && body.length > limit) {
                var oversized=fallo("REVISION_TAMANO_EXCEDIDO",0,false);oversized.solicitudNoEnviada=true;oversized.caracteresSolicitud=body.length;oversized.limiteCaracteres=limit;
                return Promise.reject(contextoError(oversized));
            }
            var transport = send(options.url.replace(/\/$/, "") + "/" + operation, body, false, operation==='VerificarCerrarLote'||operation==='RestaurarMetadatosDocumento'||operation==='ContinuarPendientesSeguros'||["ReevaluarValoresArchivo", "RecuperarRecepcion", "RecuperarDocumentoV2", "CorregirIndicesArchivo", "CorregirNombreArchivo", "ConfirmarPlan", "PrepararPlan", "AvanzarLote", "SolicitarDetencion", "ReanudarLote", "ReconciliarRecurso", "CerrarReservaSinInicio", "IniciarPreparacionPlan", "RegistrarPartePreparacion", "ValidarPartePreparacion", "SellarPreparacionPlan"].indexOf(operation) !== -1,null,operation,request.fase);
            var result = transport.then(function(data){return cierreLote?respuestaCierreLote(operation,data,request):restauracion?respuestaRestauracion(operation,data,request):recuperacion?respuestaRecuperacion(operation,data,request):revisionDocumento?respuestaRevisionDocumento(data,request):continuidad?respuestaContinuidad(operation,data,request):data;}).catch(function (error) { throw contextoError(error); });
            result.cancelar = transport.cancelar; return result;
        }
        function recibir(request, file, progress) {
            if (!request || !/^[1-9][0-9]*$/.test(request.loteId) || !/^[1-9][0-9]*$/.test(request.archivoId) || !/^[A-Za-z0-9_-]{1,64}$/.test(request.claveIntento) || !file) { return Promise.reject(fallo("SOLICITUD_INVALIDA")); }
            var form;
            try {
                form = options.formDataFactory ? options.formDataFactory() : new env.FormData();
                form.append("loteId", request.loteId); form.append("archivoId", request.archivoId); form.append("claveIntento", request.claveIntento); form.append("file", file);
            } catch (_) { return Promise.reject(fallo("SOLICITUD_INVALIDA")); }
            return send(options.uploadUrl, form, true, true, progress);
        }
        function enviarCola(items, progress) {
            if (!Array.isArray(items)) { return Promise.reject(fallo("SOLICITUD_INVALIDA")); }
            // Una transferencia en vuelo. Un fallo detiene la cola, sin replay.
            var index = 0, cancelled = false, paused = false, current = null, received = [];
            function next() {
                if (cancelled) { throw fallo("SOLICITUD_CANCELADA", 0, false); }
                if (paused || index === items.length) { return received; }
                var item = items[index++]; current = recibir(item.solicitud, item.file, function (event) { if (progress) { progress(item, event); } });
                return current.then(function (result) {
                    if (!result || result.archivoId !== item.solicitud.archivoId || result.loteId !== item.solicitud.loteId || result.estadoRecepcion !== "RECIBIDO") { throw fallo("RESPUESTA_INVALIDA", 200, true); }
                    received.push(result); return next();
                });
            }
            var promise = Promise.resolve().then(next).catch(function (error) {
                error.fase = "RECEPCION";
                error.recepcionParcial = {total:items.length, confirmados:received.slice(), archivoActual:index > received.length ? items[index - 1].solicitud.archivoId : null, noIntentados:items.length - index, resultadoActual:error.resultadoIncierto ? "SIN_CONFIRMAR" : "RECHAZADO"};
                throw error;
            });
            promise.pausar = function () { paused = true; return promise; };
            promise.cancelar = function () { cancelled = true; if (current) { current.cancelar(); } }; return promise;
        }
        return {invocar:invocar, ultimoDiagnostico:function(){return ultimaPersistencia;}, recibir:recibir, enviarCola:enviarCola, detalleIncidencia:detalleIncidencia, describirError:describirError, detalleOperacion:detalleOperacion, cerrar:function () { closed = true; token = ""; pending.slice().forEach(function (cancel) { cancel(); }); }};
    }
    return {crear:crear, normalizarDiagnosticos:normalizarDiagnosticos, detalleIncidencia:detalleIncidencia, describirError:describirError, detalleOperacion:detalleOperacion, diagnosticos:diagnosticos};
}));
