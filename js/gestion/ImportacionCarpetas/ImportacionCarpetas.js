(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) { module.exports = factory({}); }
    else { root.ImportacionCarpetas = factory(root); }
}(typeof window !== "undefined" ? window : this, function (env) {
    "use strict";
    // Estado local de revisión. El servidor vuelve a autorizar y validar el plan.
    function fechaImportacionValida(value) {
        if(typeof value!=="string" || !/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(value)){return false;}
        var year=Number(value.slice(0,4)),month=Number(value.slice(5,7)),day=Number(value.slice(8,10));
        var days=[31,year%4===0&&(year%100!==0||year%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
        return month>=1 && month<=12 && day>=1 && day<=days[month-1];
    }
    function requiereFechaImportacion(profile) {
        return !!(profile && Array.isArray(profile.Reglas) && profile.Reglas.some(function(r){return r.FuenteTipo==="IMPORTACION" && r.DestinoTipo==="CAMPO_EXPEDIENTE" && r.DestinoRef==="FECHA_INICIAL";}));
    }
    function crear(inventory) {
        var version = null, date = null, epoch = 0, pending = null, prepared = null, disposed = false;
        function invalidar() { epoch += 1; pending = null; prepared = null; }
        var unsubscribe = inventory.alCambiar(invalidar);
        function vigente(ticket) { return !disposed && ticket === pending && ticket.epoch === epoch && ticket.revision === inventory.revision() && ticket.versionId === version; }
        return {
            seleccionarPerfil:function (versionId) {
                if (disposed) { throw new Error("IMPORTACION_CERRADA"); }
                if (typeof versionId !== "string" || !/^[1-9][0-9]*$/.test(versionId)) { throw new Error("VERSION_INVALIDA"); }
                if (version !== versionId) { version = versionId; date = null; invalidar(); }
            },
            limpiarPerfil:function () { version = null; date = null; invalidar(); },
            seleccionarFechaImportacion:function(value) {
                if(disposed){throw new Error("IMPORTACION_CERRADA");}
                if(value!=null && value!=="" && !fechaImportacionValida(value)){throw new Error("FECHA_IMPORTACION_INVALIDA");}
                value=value || null;if(date!==value){date=value;invalidar();}
            },
            iniciarPreparacion:function () {
                if (disposed || !version) { throw new Error("PERFIL_REQUERIDO"); }
                invalidar();
                var manifest=inventory.manifiesto();
                if(date!==null){manifest.raices=manifest.raices.map(function(r){var copy=Object.assign({},r);copy.fechaInicialImportacion=date;return copy;});}
                pending = {epoch:epoch, revision:inventory.revision(), versionId:version, fechaInicialImportacion:date, manifiesto:manifest};
                return pending;
            },
            registrarPreparacion:function (ticket, result) {
                if (!vigente(ticket)) { return false; }
                if (!result || typeof result.planId !== "string" || !/^[1-9][0-9]*$/.test(result.planId) ||
                    typeof result.revision !== "number" || result.revision < 1 || result.revision > 4294967295 || Math.floor(result.revision) !== result.revision ||
                    typeof result.planHash !== "string" || !/^[a-f0-9]{64}$/.test(result.planHash) || !result.resultado || result.resultado.PuedeConfirmar !== true) {
                    prepared = null; return false;
                }
                prepared = {planId:result.planId, revisionEsperada:result.revision, planHashEsperado:result.planHash}; return true;
            },
            referenciaConfirmacion:function () {
                if (!prepared || !vigente(pending)) { throw new Error("PREPARACION_REQUERIDA"); }
                return {planId:prepared.planId, revisionEsperada:prepared.revisionEsperada, planHashEsperado:prepared.planHashEsperado};
            },
            vigente:vigente,
            destruir:function () { disposed = true; invalidar(); unsubscribe(); }
        };
    }
    // Solo pistas de consulta: IDs canonicos. Nunca token, File, nombre/ruta,
    // snapshot, hash o clave de mutacion. El servidor siempre reautoriza.
    function crearReferencias(storage, scope) {
        var name = typeof scope === "string" && /^[a-f0-9]{32}$/.test(scope) ? "DOC111_REF_" + scope : null, available = !!storage && !!name;
        function id(value) { return typeof value === "string" && /^[1-9][0-9]{0,9}$/.test(value) && Number(value) <= 4294967295; }
        function read() {
            if (!available) { return {}; }
            try {
                var raw = storage.getItem(name); if (!raw) { return {}; }
                if (raw.length > 256) { throw new Error(); }
                var value = JSON.parse(raw);
                if (!value || value.v !== 1 || Object.keys(value).some(function (key) { return ["v", "loteId", "planId"].indexOf(key) === -1; }) || (value.loteId !== undefined && !id(value.loteId)) || (value.planId !== undefined && !id(value.planId))) { throw new Error(); }
                return value;
            } catch (_) { try { storage.removeItem(name); } catch (ignore) { available = false; } return {}; }
        }
        function write(value) {
            if (!available) { return false; }
            var copy = {v:1}; if (id(value.loteId)) { copy.loteId = value.loteId; } if (id(value.planId)) { copy.planId = value.planId; }
            try { storage.setItem(name, JSON.stringify(copy)); return true; } catch (_) { available = false; return false; }
        }
        return {leer:read, guardar:write, disponible:function () { return available; }};
    }
    function validarReseleccion(expected, file, capacidad) {
        if (!expected || !file || (expected.estadoRecepcion !== "PENDIENTE" && !(capacidad && capacidad.archivoId === expected.recursoId && capacidad.raizId === expected.raizId && capacidad.revisionArchivo === expected.revision && capacidad.estadoRecepcion === "RECHAZADO" && capacidad.estadoEfecto === "NO_INICIADO" && capacidad.acciones.indexOf("REENVIAR") !== -1 && expected.estadoRecepcion === "RECHAZADO")) || expected.estado !== "NO_INICIADO" || expected.tieneIntentoActivo ||
            typeof expected.recursoId !== "string" || !/^[1-9][0-9]*$/.test(expected.recursoId) || typeof expected.raizId !== "string" || !/^[1-9][0-9]*$/.test(expected.raizId) ||
            typeof file.name !== "string" || file.name !== expected.nombre || !Number.isSafeInteger(file.size) || file.size < 0 || String(file.size) !== expected.bytesPrevistos || !Number.isSafeInteger(file.lastModified) || file.lastModified < 0 || String(file.lastModified) !== expected.ultimaModificacionLocal) {
            throw new Error("RESELECCION_NO_COINCIDE");
        }
        return file;
    }
    function puedeCerrarReservaSinInicio(model, resource) {
        var state=model.estado, files=model.resultados, roots=model.raices;
        function id(value) { return typeof value==='string' && /^[1-9][0-9]{0,9}$/.test(value) && Number(value)<=4294967295; }
        // escritorVivo tambien incluye RESERVADO: no impide solicitar la comprobacion.
        // El servidor decide el cierre con el diario y las revisiones bajo el mutex del lote.
        var independent=state.procesamientoIndependiente===true;
        return state.loteId===model.loteId && (state.estado==='EN_CURSO'||independent&&['PARCIAL','PENDIENTE_VERIFICACION'].indexOf(state.estado)!==-1) && (state.hayIncertidumbre===false||independent) && Number.isInteger(state.revision) && state.revision>0 &&
            files && files.loteId===model.loteId && files.tipo==='ARCHIVOS' && files.revisionLectura===state.revision &&
            roots && roots.loteId===model.loteId && roots.tipo==='RAICES' && roots.revisionLectura===state.revision && Array.isArray(roots.elementos) &&
            Number.isInteger(resource.revision) && resource.revision>0 && resource.estado==='EN_CURSO' && resource.estadoRecepcion==='RECIBIDO' && resource.valoresEfectivosFijados===true && resource.tieneIntentoActivo===true && !resource.documentoId && id(resource.intentoActivoId) &&
            roots.elementos.some(function(r){return r.recursoId===resource.raizId && (r.estado==='EXPEDIENTE_CONFIRMADO'||independent&&['PARCIAL','INCIERTO'].indexOf(r.estado)!==-1) && !r.tieneIntentoActivo && id(r.expedienteId) && id(r.relacionNivelId);});
    }

    // DOC-136: las capacidades pertenecen a la lectura actual; no se guardan comandos.
    function referenciaRecepcionValida(v) { return typeof v === "string" && /^[1-9][0-9]{0,9}$/.test(v) && Number(v) <= 4294967295; }
    function revisionRecepcionValida(v) { return Number.isInteger(v) && v > 0 && v <= 4294967295; }
    function normalizarDecisionConfirmacion(value,planId) {
        if(!value || value.planId!==planId || !referenciaRecepcionValida(planId) || !referenciaRecepcionValida(value.nivelRef) || typeof value.confirmada!=="boolean" || value.confirmada&&!referenciaRecepcionValida(value.loteId) || !value.confirmada&&value.loteId!=null){throw new Error("RESPUESTA_INVALIDA");}
        var result={planId:planId,nivelRef:value.nivelRef,confirmada:value.confirmada,loteId:value.confirmada?value.loteId:null,accionDisponible:value.confirmada?"CONSULTAR_LOTE":"DIAGNOSTICO"};
        // Un servidor anterior sólo acredita el resultado positivo ya soportado.
        if(value.decisionVersion==null){return result;}
        if(value.decisionVersion!==1 || ["CONSULTAR_LOTE","DIAGNOSTICO","REINTENTAR_CONFIRMACION","PREPARAR_REVISION"].indexOf(value.accionDisponible)===-1 || value.confirmada!==(value.accionDisponible==="CONSULTAR_LOTE")){throw new Error("RESPUESTA_INVALIDA");}
        var reasons={CONSULTAR_LOTE:"LOTE_CONFIRMADO",DIAGNOSTICO:"CONFIRMACION_NO_CONCLUYENTE",REINTENTAR_CONFIRMACION:"MISMO_PLAN_REVISABLE",PREPARAR_REVISION:"PLAN_VENCIDO_SIN_LOTE"};
        if(value.motivoCodigo!==reasons[value.accionDisponible]){throw new Error("RESPUESTA_INVALIDA");}
        result.accionDisponible=value.accionDisponible;
        if(value.accionDisponible==="REINTENTAR_CONFIRMACION"){
            if(!revisionRecepcionValida(value.revisionEsperada) || value.revisionEsperada===4294967295 || typeof value.planHashEsperado!=="string" || !/^[a-f0-9]{64}$/.test(value.planHashEsperado)){throw new Error("RESPUESTA_INVALIDA");}
            result.revisionEsperada=value.revisionEsperada;result.planHashEsperado=value.planHashEsperado;
        }else if(value.revisionEsperada!=null || value.planHashEsperado!=null){throw new Error("RESPUESTA_INVALIDA");}
        return result;
    }
    function normalizarRecuperacionRecepcion(value, model, row) {
        var motives = {
            SIN_INTENTO_RECEPCION:"No hay un intento de recepción que recuperar.",
            COMPLETO_VERIFICABLE:"El PDF está completo. Puedes confirmar su recepción sin volver a enviarlo. Esto no almacena un documento.",
            CIERRE_SIN_EFECTOS_DISPONIBLE:"Puedes cerrar el intento sin efectos documentales. Se conserva la evidencia privada; el nuevo envío requiere otra decisión.",
            REENVIO_DISPONIBLE:"El intento terminó sin incorporación documental. Vincula el original y confirma el envío por separado.",
            RECEPCION_OCUPADA:"La recepción está ocupada. Actualiza el estado antes de continuar.",
            RECEPCION_YA_CONFIRMADA:"El PDF ya figura recibido. Consulta el estado documental sin volver a enviarlo.",
            LOTE_DETENIDO:"El lote permanece detenido. Reenviar requiere una reanudación explícita.",
            PROTOCOLO_NO_ACREDITADO:"Este intento histórico requiere revisión asistida. Revisa el diagnóstico del archivo y entrega a soporte el lote, el archivo y el intento. Actualizar esta revisión o reanudar el lote no resuelve la incertidumbre del intento.",
            RECUPERACION_SIN_PRUEBA_SUFICIENTE:"No hay evidencia suficiente para recuperar este intento. Revisa el diagnóstico y actualiza el estado."
        };
        if (!value || !model || !model.estado || !row || value.loteId !== model.loteId || value.archivoId !== row.recursoId ||
            !referenciaRecepcionValida(value.loteId) || !referenciaRecepcionValida(value.archivoId) || value.intentoId != null && !referenciaRecepcionValida(value.intentoId) ||
            !revisionRecepcionValida(value.revisionLote) || !revisionRecepcionValida(value.revisionArchivo) || value.revisionLote !== model.estado.revision || value.revisionArchivo !== row.revision ||
            value.estadoRecepcion !== row.estadoRecepcion || value.estadoEfecto !== row.estado || value.estadoEfecto !== "NO_INICIADO" ||
            row.documentoId || row.inventarioId || row.tieneIntentoActivo && value.intentoId !== row.intentoActivoId ||
            ["NO_COMPROBADO","AUSENTE","PARCIAL","COMPLETO_VERIFICADO","AMBIGUO","OCUPADO"].indexOf(value.clasificacion) === -1 ||
            !Object.prototype.hasOwnProperty.call(motives,value.motivoCodigo) || !Array.isArray(value.acciones) || value.acciones.length > 1 ||
            value.acciones.some(function(a){return ["VERIFICAR","CERRAR_SIN_EFECTOS","REENVIAR"].indexOf(a) === -1;}) || value.acciones.length && !referenciaRecepcionValida(value.intentoId)) { throw new Error("RESPUESTA_INVALIDA"); }
        var action=value.acciones[0], expected={VERIFICAR:"COMPLETO_VERIFICABLE",CERRAR_SIN_EFECTOS:"CIERRE_SIN_EFECTOS_DISPONIBLE",REENVIAR:"REENVIO_DISPONIBLE"};
        if (action && expected[action] !== value.motivoCodigo || action === "VERIFICAR" && value.clasificacion !== "COMPLETO_VERIFICADO" ||
            action === "CERRAR_SIN_EFECTOS" && ["AUSENTE","PARCIAL"].indexOf(value.clasificacion) === -1 ||
            action === "REENVIAR" && (value.estadoRecepcion !== "RECHAZADO" || row.tieneIntentoActivo || ["AUSENTE","PARCIAL"].indexOf(value.clasificacion) === -1)) { throw new Error("RESPUESTA_INVALIDA"); }
        return {loteId:value.loteId,archivoId:value.archivoId,raizId:row.raizId,intentoId:value.intentoId,revisionLote:value.revisionLote,revisionArchivo:value.revisionArchivo,
            estadoRecepcion:value.estadoRecepcion,estadoEfecto:value.estadoEfecto,clasificacion:value.clasificacion,acciones:value.acciones.slice(),motivoCodigo:value.motivoCodigo,mensaje:motives[value.motivoCodigo]};
    }
    function capacidadRecepcion(model,row) {
        var value=model&&model.recuperacionRecepcion&&row&&model.recuperacionRecepcion[row.recursoId];
        return value && model.estado && model.estado.recuperacionRecepcionVersion === 1 && value.loteId === model.loteId && value.archivoId === row.recursoId && value.raizId === row.raizId &&
            value.revisionLote === model.estado.revision && value.revisionArchivo === row.revision && value.estadoRecepcion === row.estadoRecepcion && value.estadoEfecto === row.estado &&
            (!row.tieneIntentoActivo || value.intentoId === row.intentoActivoId) ? value : null;
    }
    function reenvioRecepcionDisponible(model,row) {
        var value=capacidadRecepcion(model,row);
        return !!(value && value.acciones.indexOf("REENVIAR") !== -1 && !model.recepcionPendiente && !model.mutacionIncierta && !model.estado.detencionSolicitada && model.estado.estado !== "DETENIDO" &&
            row.estadoRecepcion === "RECHAZADO" && row.estado === "NO_INICIADO" && !row.tieneIntentoActivo && !row.documentoId && !row.inventarioId);
    }
    function validarResultadoRecepcion(value,ref,request) {
        var verify=value&&value.accion==="VERIFICAR",close=value&&value.accion==="CERRAR_SIN_EFECTOS";
        if (!value || !ref || value.loteId!==ref.loteId || value.archivoId!==ref.archivoId || value.claveOperacion!==ref.claveOperacion || !referenciaRecepcionValida(value.intentoId) ||
            !revisionRecepcionValida(value.revisionLote) || !revisionRecepcionValida(value.revisionArchivo) || value.estadoEfecto!=="NO_INICIADO" ||
            !(verify&&value.estado==="VERIFICADA"&&value.codigo==="ARCHIVO_RECIBIDO"&&value.estadoRecepcion==="RECIBIDO" || close&&value.estado==="CERRADA_SIN_EFECTOS"&&value.codigo==="RECEPCION_CERRADA_SIN_EFECTOS"&&value.estadoRecepcion==="RECHAZADO") ||
            request&&(value.intentoId!==request.intentoId || value.accion!==request.accion || value.revisionLote!==request.revisionLoteEsperada+1 || value.revisionArchivo!==request.revisionArchivoEsperada+1)) { throw new Error("RESPUESTA_INVALIDA"); }
        return {loteId:value.loteId,archivoId:value.archivoId,accion:value.accion,revisionLote:value.revisionLote,revisionArchivo:value.revisionArchivo};
    }
    function crearReferenciasRecuperacionRecepcion(storage,scope,namespace) {
        var prefix=namespace==="VALORES"?"DOC136_VALORES_":"DOC136_RECEPCION_",name=/^[a-f0-9]{32}$/.test(scope||"")?prefix+scope:null,memory=null;
        function valid(v){return !!v&&Object.keys(v).sort().join("|")==="archivoId|claveOperacion|loteId"&&referenciaRecepcionValida(v.loteId)&&referenciaRecepcionValida(v.archivoId)&&/^[a-f0-9]{32}$/.test(v.claveOperacion||"");}
        function leer(){if(!storage||!name){return memory;}try{var raw=storage.getItem(name);if(!raw){return memory;}var ref=raw.length<256&&JSON.parse(raw);if(!valid(ref)){throw new Error();}memory=ref;return Object.assign({},ref);}catch(_){try{storage.removeItem(name);}catch(ignore){}return memory;}}
        function guardar(ref){if(ref!==null&&!valid(ref)){throw new Error("SOLICITUD_INVALIDA");}memory=ref&&Object.assign({},ref);try{if(storage&&name){if(ref){storage.setItem(name,JSON.stringify(memory));}else{storage.removeItem(name);}return true;}}catch(_){}return false;}
        return {leer:leer,guardar:guardar};
    }
    function crearReferenciasRecuperacionDocumento(storage,scope){
        var name=/^[a-f0-9]{32}$/.test(scope||'')?'DOC136_DOCUMENTO_'+scope:null,memory=null;
        function valid(v){return v&&Object.keys(v).sort().join('|')==='archivoId|intentoId|loteId|revisionArchivo|revisionLote'&&referenciaRecepcionValida(v.loteId)&&referenciaRecepcionValida(v.archivoId)&&referenciaRecepcionValida(v.intentoId)&&revisionRecepcionValida(v.revisionLote)&&revisionRecepcionValida(v.revisionArchivo);}
        function leer(){if(!storage||!name){return memory;}try{var raw=storage.getItem(name);if(!raw){return memory;}var r=raw.length<320&&JSON.parse(raw);if(!valid(r)){throw new Error();}memory=r;return Object.assign({},r);}catch(_){try{storage.removeItem(name);}catch(ignore){}return memory;}}
        function guardar(r){if(r!==null&&!valid(r)){throw new Error('SOLICITUD_INVALIDA');}memory=r&&Object.assign({},r);try{if(storage&&name){if(r){storage.setItem(name,JSON.stringify(memory));}else{storage.removeItem(name);}return true;}}catch(_){}return false;}
        return {leer:leer,guardar:guardar};
    }
    function capacidadPreparado(model, resource) {
        var c=model&&model.recuperacionPreparado&&resource&&model.recuperacionPreparado[resource.recursoId];
        return c&&model.estado&&c.loteId===model.loteId&&c.archivoId===resource.recursoId&&c.raizId===resource.raizId&&c.intentoId===resource.intentoActivoId&&c.revisionLote===model.estado.revision&&c.revisionArchivo===resource.revision?c:null;
    }
    function capacidadContinuidad(model,resource){
        var c=model&&model.continuidadSegura,s=model&&model.estado;
        if(!c||!s||c.loteId!==model.loteId||c.revisionLote!==s.revision||!Number.isFinite(Date.parse(c.caducaUtc))||Date.parse(c.caducaUtc)<=Date.now()){return null;}
        var row=c.recursos.filter(function(r){return r.archivoId===resource.recursoId&&r.raizId===resource.raizId&&r.revisionArchivo===resource.revision;})[0];
        var root=model.raices&&model.raices.revisionLectura===s.revision&&model.raices.elementos.filter(function(r){return r.recursoId===resource.raizId;})[0];
        return row&&root&&root.revision===row.revisionRaiz&&row.elegible?row:null;
    }
    function normalizarRecuperacionCreacion(value,model,row) {
        var motives={CREACION_YA_CONFIRMADA:'La creación ya está confirmada. Actualiza el lote para consultar el mismo expediente.',CREACION_IDENTIDAD_OBSERVADA:'El intento conserva una identidad de expediente. Puedes verificar sus relaciones sin volver a crear el expediente.',CREACION_RESERVA_SIN_INICIO:'La reserva no registra inicio. Actualiza el estado del lote para comprobar si permite Retomar creación; la consulta no reclama ni crea un expediente.',CREACION_SIN_PRUEBA_SUFICIENTE:'La creación requiere revisión asistida: no hay evidencia suficiente para verificar su resultado. Conserva las referencias de lote, carpeta e intento. No repitas la creación.'};
        var pairs={CREACION_YA_CONFIRMADA:'CONSULTAR_LOTE',CREACION_IDENTIDAD_OBSERVADA:'VERIFICAR',CREACION_RESERVA_SIN_INICIO:'CONSULTAR_LOTE',CREACION_SIN_PRUEBA_SUFICIENTE:'ASISTIDA'};
        if(!value||!model||!model.estado||model.estado.recuperacionCreacionVersion!==1||!row||!model.raices||model.raices.revisionLectura!==model.estado.revision||value.loteId!==model.loteId||value.raizId!==row.recursoId||value.intentoId!==row.intentoActivoId||!referenciaRecepcionValida(value.loteId)||!referenciaRecepcionValida(value.raizId)||!referenciaRecepcionValida(value.intentoId)||!revisionRecepcionValida(value.revisionLote)||!revisionRecepcionValida(value.revisionRaiz)||value.revisionLote!==model.estado.revision||value.revisionRaiz!==row.revision||!Object.prototype.hasOwnProperty.call(pairs,value.motivoCodigo)||pairs[value.motivoCodigo]!==value.accionDisponible){throw new Error('RESPUESTA_INVALIDA');}
        var identity=value.motivoCodigo==='CREACION_YA_CONFIRMADA'||value.motivoCodigo==='CREACION_IDENTIDAD_OBSERVADA';
        if(identity?(!referenciaRecepcionValida(value.expedienteId)||!referenciaRecepcionValida(value.relacionNivelId)):(value.expedienteId!=null||value.relacionNivelId!=null)){throw new Error('RESPUESTA_INVALIDA');}
        return {loteId:value.loteId,raizId:value.raizId,intentoId:value.intentoId,revisionLote:value.revisionLote,revisionRaiz:value.revisionRaiz,accionDisponible:value.accionDisponible,motivoCodigo:value.motivoCodigo,mensaje:motives[value.motivoCodigo],expedienteId:value.expedienteId,relacionNivelId:value.relacionNivelId};
    }
    function capacidadCreacion(model,row) {
        if(!model||!row||!model.estado||model.estado.recuperacionCreacionVersion!==1||model.mutacionIncierta||!model.raices||model.raices.revisionLectura!==model.estado.revision){return null;}
        var c=model.recuperacionCreacion&&model.recuperacionCreacion[row.recursoId];
        return c&&c.loteId===model.loteId&&c.raizId===row.recursoId&&c.intentoId===row.intentoActivoId&&c.revisionLote===model.estado.revision&&c.revisionRaiz===row.revision?c:null;
    }
    function normalizarReevaluacionValores(v,model,row){
        var reasons={REEVALUACION_DISPONIBLE:'Puedes reevaluar los índices del perfil confirmado. Se conservarán el PDF y el expediente; esta acción no almacena el documento.',EVIDENCIA_INSUFICIENTE:'No se pudo acreditar la evidencia necesaria para reevaluar los índices.',LOTE_DETENIDO:'Reanuda el lote de forma explícita antes de reevaluar sus índices.',LOTE_NO_DISPONIBLE:'El estado del lote no admite reevaluación.',OPERACION_DOCUMENTAL_REGISTRADA:'Existe actividad documental. La reevaluación de este rechazo no está permitida.',EXPEDIENTE_NO_DISPONIBLE:'El expediente debe estar confirmado y sin una operación activa.',ORIGINAL_NO_COMPROBADO:'La recepción del PDF debe estar confirmada antes de reevaluar.',VALORES_YA_FIJADOS:'Los índices ya están fijados; consulta el estado del archivo sin recalcularlos.',RECHAZO_NO_REEVALUABLE:'Este rechazo no permite reevaluar índices.',REVISION_NO_DISPONIBLE:'Actualiza el estado del archivo antes de continuar.'};
        if(!v||!model||!model.estado||model.estado.reevaluacionValoresVersion!==1||!row||v.loteId!==model.loteId||v.archivoId!==row.recursoId||v.raizId!==row.raizId||!referenciaRecepcionValida(v.loteId)||!referenciaRecepcionValida(v.archivoId)||!referenciaRecepcionValida(v.raizId)||!revisionRecepcionValida(v.revisionLote)||!revisionRecepcionValida(v.revisionArchivo)||v.revisionLote!==model.estado.revision||v.revisionArchivo!==row.revision||typeof v.elegible!=='boolean'||!Object.prototype.hasOwnProperty.call(reasons,v.motivoCodigo)||v.elegible!==(v.motivoCodigo==='REEVALUACION_DISPONIBLE')){throw new Error('RESPUESTA_INVALIDA');}
        return {loteId:v.loteId,archivoId:v.archivoId,raizId:v.raizId,revisionLote:v.revisionLote,revisionArchivo:v.revisionArchivo,elegible:v.elegible,motivoCodigo:v.motivoCodigo,mensaje:reasons[v.motivoCodigo]};
    }
    function capacidadReevaluacionValores(model,row){var c=model&&row&&model.reevaluacionValores&&model.reevaluacionValores[row.recursoId];return c&&model.estado&&model.estado.reevaluacionValoresVersion===1&&!model.mutacionIncierta&&c.loteId===model.loteId&&c.archivoId===row.recursoId&&c.raizId===row.raizId&&c.revisionLote===model.estado.revision&&c.revisionArchivo===row.revision?c:null;}
    function validarResultadoReevaluacionValores(v,ref){if(!v||!ref||v.loteId!==ref.loteId||v.archivoId!==ref.archivoId||v.claveOperacion!==ref.claveOperacion||!revisionRecepcionValida(v.revisionLote)||!revisionRecepcionValida(v.revisionArchivo)||!(v.estado==='FIJADOS'&&v.codigo==='VALORES_FIJADOS'||v.estado==='RECHAZADO'&&v.codigo==='VALORES_INCOMPATIBLES')){throw new Error('RESPUESTA_INVALIDA');}return {loteId:v.loteId,archivoId:v.archivoId,claveOperacion:v.claveOperacion,revisionLote:v.revisionLote,revisionArchivo:v.revisionArchivo,estado:v.estado,codigo:v.codigo};}
    function mensajeResultadoValores(r){return r.estado==='FIJADOS'?'Índices fijados. El PDF y el expediente se conservan; almacenar el documento requiere otra acción.':'Los índices siguen siendo incompatibles. El PDF y el expediente se conservan. Revisa las dependencias antes de solicitar otra reevaluación.';}
    function accionesRecurso(model, resource, raiz) {
        if (!model || !model.estado || !resource || politicaControles(model).bloquearEdicion || model.mutacionIncierta) { return []; }
        var allowed = model.estado.accionesPermitidas || [], actions = [];
        if(!raiz&&model.estado.reevaluacionValoresVersion===1&&resource.estado==="RECHAZADO"&&resource.codigoResultado==="VALORES_INCOMPATIBLES"&&resource.estadoRecepcion==="RECIBIDO"&&!resource.tieneIntentoActivo&&!resource.documentoId){actions.push("CONSULTAR_REEVALUACION");}
        if(raiz&&model.estado.recuperacionCreacionVersion===1&&resource.tieneIntentoActivo===true&&["CREANDO","INCIERTO"].indexOf(resource.estado)!==-1&&referenciaRecepcionValida(resource.intentoActivoId)){actions.push("CONSULTAR_CREACION");}
        if (!raiz && model.estado.recuperacionRecepcionVersion === 1 && resource.estado === "NO_INICIADO" && ["RECIBIENDO","INCIERTO","RECHAZADO"].indexOf(resource.estadoRecepcion) !== -1 && !resource.documentoId && !resource.inventarioId) { actions.push("CONSULTAR_RECEPCION"); }
        if(!raiz && allowed.indexOf("CONSULTAR_RECUPERACION_DOCUMENTAL")!==-1 && resource.estado==="EN_CURSO" && resource.estadoRecepcion==="RECIBIDO" && resource.tieneIntentoActivo===true && typeof resource.intentoActivoId==="string" && /^[1-9][0-9]{0,9}$/.test(resource.intentoActivoId)){
            var candidate=capacidadPreparado(model,resource);if(candidate&&candidate.cierreDisponible&&candidate.creacionConfirmada){actions.push("CERRAR_PREPARADO");}if(candidate&&candidate.capacidadVersion===1&&candidate.confirmacionDisponible===true&&candidate.creacionConfirmada&&!candidate.cierreDisponible){actions.push("CONFIRMAR_RETORNO");}
            actions.push("CONSULTAR_PREPARADO");
        }
        var seleccion=model.continuidadPreparado;
        if(!raiz&&seleccion&&seleccion.loteId===model.loteId&&seleccion.archivoId===resource.recursoId&&resource.estado==="NO_INICIADO"&&!resource.tieneIntentoActivo){
            if(allowed.indexOf("REANUDAR_LOTE")!==-1&&model.estado.detencionSolicitada===true&&!model.estado.hayIncertidumbre&&!model.estado.hayIntentosActivos){actions.push("REANUDAR_SELECCION");}
            var padreSeleccion=model.raices&&model.raices.revisionLectura===model.estado.revision&&model.raices.elementos.filter(function(r){return r.recursoId===resource.raizId;})[0];
            var independienteSeleccion=model.estado.procesamientoIndependiente===true&&model.estado.escritorVivo===false&&!!capacidadContinuidad(model,resource);
            if(allowed.indexOf("SOLICITAR_AVANCE")!==-1&&model.estado.detencionSolicitada===false&&(!model.estado.hayIncertidumbre&&!model.estado.hayIntentosActivos||independienteSeleccion)&&resource.estadoRecepcion==="RECIBIDO"&&resource.valoresEfectivosFijados===true&&padreSeleccion&&!padreSeleccion.tieneIntentoActivo&&(padreSeleccion.estado==="EXPEDIENTE_CONFIRMADO"||model.estado.procesamientoIndependiente===true&&["PARCIAL","INCIERTO"].indexOf(padreSeleccion.estado)!==-1)){actions.push("GUARDAR_SELECCION");}
            return actions;
        }
        if ((raiz ? model.estado.recuperacionCreacionVersion!==1 || capacidadCreacion(model,resource)&&capacidadCreacion(model,resource).accionDisponible==="VERIFICAR" : resource.estadoRecepcion === "RECIBIDO") && allowed.indexOf("SOLICITAR_VERIFICACION") !== -1 && resource.estado === "INCIERTO" && /^[1-9][0-9]*$/.test(resource.intentoActivoId || "")) { actions.push("RECONCILIAR"); }
        if (raiz && allowed.indexOf("SOLICITAR_REANUDACION") !== -1 && model.estado.loteId === model.loteId && model.estado.estado === "EN_CURSO" && model.estado.hayIncertidumbre === false && model.estado.revision > 0 && model.raices && model.raices.loteId === model.loteId && model.raices.tipo === "RAICES" && model.raices.revisionLectura === model.estado.revision && resource.revision > 0 && resource.estado === "CREANDO" && resource.tieneIntentoActivo === true && resource.puedeRetomarCreacion === true && !resource.expedienteId && !resource.relacionNivelId && typeof resource.intentoActivoId === "string" && /^[1-9][0-9]{0,9}$/.test(resource.intentoActivoId) && Number(resource.intentoActivoId) <= 4294967295) { actions.push("RETOMAR_CREACION"); }
        if (!raiz && allowed.indexOf("SOLICITAR_CIERRE_SIN_INICIO") !== -1 && puedeCerrarReservaSinInicio(model, resource)) { actions.push("CERRAR_RESERVA"); }
        if (allowed.indexOf("SOLICITAR_AVANCE") === -1 || resource.tieneIntentoActivo) { return actions; }
        if(!raiz&&allowed.indexOf('CONSULTAR_CONTINUIDAD_SEGURA')!==-1&&model.estado.hayIncertidumbre===true&&!capacidadContinuidad(model,resource)){return actions;}
        if (raiz) {
            if (resource.estado === "PENDIENTE" && !resource.expedienteId && resource.recepcionListaParaCrear === true) { actions.push("CREAR_EXPEDIENTE"); }
        } else {
            var parent = model.raices && model.raices.elementos.filter(function (r) { return r.recursoId === resource.raizId; })[0];
            if (parent && (parent.estado === "EXPEDIENTE_CONFIRMADO" || model.estado.procesamientoIndependiente === true && ["PARCIAL","INCIERTO"].indexOf(parent.estado)!==-1) && !parent.tieneIntentoActivo && resource.estadoRecepcion === "RECIBIDO" && resource.estado === "NO_INICIADO") {
                actions.push(resource.valoresEfectivosFijados === true ? "ALMACENAR" : "MATERIALIZAR_VALORES");
            }
        }
        return actions;
    }
    function bloqueoFlujo(model) {
        if (!model || !model.estado) { return null; }
        var resources = (model.raices ? model.raices.elementos : []).map(function (r) { return {tipo:"RAICES", recurso:r, fase:"CREAR_EXPEDIENTE"}; }).concat((model.resultados ? model.resultados.elementos : []).map(function (f) { return {tipo:"ARCHIVOS", recurso:f, fase:["RECIBIENDO","INCIERTO"].indexOf(f.estadoRecepcion) !== -1 ? "RECEPCION" : "ALMACENAR"}; }));
        var active = resources.filter(function (item) { var r = item.recurso; return r.tieneIntentoActivo === true || ["CREANDO","EN_CURSO","INCIERTO"].indexOf(r.estado) !== -1 || ["RECIBIENDO","INCIERTO"].indexOf(r.estadoRecepcion) !== -1; });
        // Un intento documental activo es evidencia de la fase; un ID de expediente aislado no acredita su creación.
        active.sort(function(a,b){function priority(x){return x.tipo==="RAICES"&&(x.recurso.estado==="CREANDO"||x.recurso.tieneIntentoActivo)?0:x.tipo==="ARCHIVOS"&&x.recurso.tieneIntentoActivo?1:2;}return priority(a)-priority(b);});
        var last = model.ultimaOperacion && model.ultimaOperacion.loteId === model.loteId ? model.ultimaOperacion : null, needsRead = !!(last && model.mutacionIncierta && last.estado === "SIN_CONFIRMAR"), pending = last && (last.estado === "SOLICITANDO" || needsRead) && resources.filter(function (item) { return last.tipo === item.tipo && last.recursoId === item.recurso.recursoId; })[0], blocked = active.filter(function (item) { return last && last.tipo === item.tipo && last.recursoId === item.recurso.recursoId; })[0] || pending || active[0];
        if(model.estado.procesamientoIndependiente===true && model.estado.escritorVivo===false && !model.mutacionIncierta && !needsRead && (!last || last.estado!=='SOLICITANDO')){return null;}
        if (!blocked) { return model.estado.hayIntentosActivos || model.estado.hayIncertidumbre || needsRead ? {tipo:"LOTE", fase:needsRead ? last.fase : null, fueraDePagina:true, verificable:false, requiereConsulta:needsRead} : null; }
        blocked.recepcionConsultable = accionesRecurso(model,blocked.recurso,blocked.tipo === "RAICES").indexOf("CONSULTAR_RECEPCION") !== -1;
        blocked.creacionConsultable = blocked.tipo==="RAICES" && accionesRecurso(model,blocked.recurso,true).indexOf("CONSULTAR_CREACION")!==-1 && !capacidadCreacion(model,blocked.recurso);
        blocked.verificable = accionesRecurso(model, blocked.recurso, blocked.tipo === "RAICES").indexOf("RECONCILIAR") !== -1;
        blocked.retomable = accionesRecurso(model, blocked.recurso, blocked.tipo === "RAICES").indexOf("RETOMAR_CREACION") !== -1;
        blocked.recuperable = accionesRecurso(model, blocked.recurso, blocked.tipo === "RAICES").indexOf("CERRAR_RESERVA") !== -1;
        blocked.retornoConfirmable=accionesRecurso(model,blocked.recurso,blocked.tipo==="RAICES").indexOf("CONFIRMAR_RETORNO")!==-1;
        blocked.preparadoConsultable=accionesRecurso(model,blocked.recurso,blocked.tipo==="RAICES").indexOf("CONSULTAR_PREPARADO")!==-1;
        blocked.preparadoCerrable=accionesRecurso(model,blocked.recurso,blocked.tipo==="RAICES").indexOf("CERRAR_PREPARADO")!==-1;
        blocked.solicitando = !!pending && last.estado === "SOLICITANDO";
        blocked.requiereConsulta = needsRead && active.indexOf(blocked) === -1;
        return blocked;
    }
    // Consentimiento efimero en esta vista; nunca se persiste una cola ejecutable.
    function politicaControles(model) {
        model = model || {};
        var flow = model.coordinacion || {}, transicion = !!model.transicionPendiente;
        var activa = flow.activa === true, pausando = flow.estado === "pausing", decision = flow.estado === "awaiting-decision";
        var ocupado = !!model.busy || activa || flow.consultandoResultado === true;
        return {ejecutando:activa, aplicandoPausa:pausando, transicion:transicion,
            bloquearEdicion:ocupado || transicion || decision, resultadoIncierto:!!model.mutacionIncierta,
            puedePausar:activa && !pausando && !transicion, puedeCerrar:!transicion,
            puedeNavegar:!transicion && !pausando && (!ocupado || activa || decision),
            consultarConPausa:activa || decision};
    }
    function crearCoordinacion(options) {
        if (!options || typeof options.leer !== "function" || typeof options.ejecutar !== "function" || typeof options.vigente !== "function") { throw new Error("SOLICITUD_INVALIDA"); }
        var running = null, stopped = true, disposed = false, generation = 0, reads = 0, effects = 0, members = null, scope = null;
        var excluded = Object.create(null), decision = null, resolveDecision = null;
        var completed = Object.create(null), confirmedRows = Object.create(null), failed = Object.create(null), current = null, status = "paused", code = null, latest = null, acknowledged = false, consultingResult = false;
        var limits = {resources:10000,pages:400,reads:10000,effects:10000};
        function id(value) { return typeof value === "string" && /^[1-9][0-9]{0,9}$/.test(value) && Number(value) <= 4294967295; }
        function integer(value) { return Number.isInteger(value) && value >= 0; }
        function fault(value) { var error = new Error(value); error.codigo = value; return error; }
        function live(token) { return !disposed && token === generation && options.vigente(); }
        function summary() {
            var roots = latest ? latest.raices : [], files = latest ? latest.archivos : [];
            var rows=current&&current.tipo==='RAICES'?roots:files, position=current?rows.findIndex(function(row){return row.recursoId===current.row.recursoId;})+1:0;
            return {decision:decision,excluidos:Object.keys(excluded).length,pendientes:files.filter(function(f){return f.estado!=="COMPLETADO";}).length,activa:status === "running" || status === "pausing",consultandoResultado:consultingResult,estado:status,codigo:code,actual:current ? {tipo:current.tipo,id:current.row.recursoId,nombre:current.row.nombre,rutaRelativa:current.row.rutaRelativa,fase:current.fase,posicion:position,total:rows.length} : null,
                totalRaices:roots.length,totalArchivos:files.length,recibidos:files.filter(function (f) { return f.estadoRecepcion === "RECIBIDO"; }).length,
                expedientes:roots.filter(function (r) { return id(r.expedienteId) && id(r.relacionNivelId); }).length,
                guardados:files.filter(function (f) { return id(f.documentoId) && ["ALMACENADO","COMPLETADO"].indexOf(f.estado) !== -1; }).length,
                datos:files.filter(function (f) { return f.valoresEfectivosFijados === true; }).length,
                completo:!!latest && latest.estado.estado === "COMPLETADO",loteId:latest?latest.estado.loteId:null,revision:latest?latest.estado.revision:null,lecturas:reads,efectos:effects,enumeracionCompleta:!!latest};
        }
        function publish() { if (!disposed && options.vigente() && options.cambiar) { options.cambiar(summary(),latest); } }
        function consumeRead() { if (++reads > limits.reads) { throw fault("COORDINACION_LIMITE"); } }
        function validate(snapshot) {
            if(snapshot && snapshot.focalValidado===2 && snapshot.anterior===latest && latest){
                var s=snapshot.estado,p=latest.estado;
                if(!s || s.loteId!==p.loteId || s.nivelRef!==p.nivelRef || s.perfilId!==p.perfilId || s.versionId!==p.versionId || s.rutaCanonica!==p.rutaCanonica || s.totalRaices!==p.totalRaices || s.totalArchivos!==p.totalArchivos || !Number.isInteger(s.revision) || s.revision<p.revision || !Array.isArray(s.accionesPermitidas) || ['detencionSolicitada','hayIntentosActivos','hayIncertidumbre','escritorVivo','procesamientoIndependiente'].some(function(k){return typeof s[k]!=='boolean';})){throw fault('RESPUESTA_INVALIDA');}
                delete snapshot.anterior;return snapshot;
            }
            if (!snapshot || !snapshot.estado || !Array.isArray(snapshot.raices) || !Array.isArray(snapshot.archivos)) { throw fault("RESPUESTA_INVALIDA"); }
            var state = snapshot.estado, roots = Object.create(null), files = Object.create(null), identity = [];
            if (!id(state.loteId) || !id(state.nivelRef) || !Number.isInteger(state.revision) || state.revision <= 0 || !Array.isArray(state.accionesPermitidas) || !integer(state.totalRaices) || !integer(state.totalArchivos) || state.totalRaices + state.totalArchivos > limits.resources || snapshot.raices.length !== state.totalRaices || snapshot.archivos.length !== state.totalArchivos) { throw fault("RESPUESTA_INVALIDA"); }
            if(!id(state.perfilId)||!id(state.versionId)||typeof state.rutaCanonica!=='string'||['detencionSolicitada','hayIntentosActivos','hayIncertidumbre'].some(function(field){return typeof state[field]!=='boolean';})){throw fault('RESPUESTA_INVALIDA');}
            var observedScope = JSON.stringify([state.loteId,state.nivelRef,state.perfilId,state.versionId,state.rutaCanonica]);
            if (scope && scope !== observedScope) { throw fault("CONFLICTO_REVISION"); }
            snapshot.raices.forEach(function (r) { if (!r || !id(r.recursoId) || roots[r.recursoId] || !Number.isInteger(r.revision) || r.revision <= 0) { throw fault("RESPUESTA_INVALIDA"); } roots[r.recursoId] = r; identity.push("R:" + r.recursoId + ":" + r.idCliente); });
            snapshot.archivos.forEach(function (f) { if (!f || !id(f.recursoId) || files[f.recursoId] || !roots[f.raizId] || !Number.isInteger(f.revision) || f.revision <= 0) { throw fault("RESPUESTA_INVALIDA"); } files[f.recursoId] = f; identity.push("A:" + f.recursoId + ":" + f.raizId + ":" + f.idCliente); });
            Object.keys(confirmedRows).forEach(function(key){var known=confirmedRows[key],row=(known.tipo==='RAICES'?roots:files)[known.id];if(!row||Object.keys(known.valores).some(function(field){return row[field]!==known.valores[field];})){throw fault('RESULTADO_PENDIENTE_LECTURA');}});
            var signature = identity.sort().join("|"); if (members && members !== signature) { throw fault("CONFLICTO_REVISION"); } scope = observedScope; members = signature;
            return snapshot;
        }
        function read(token, affected) {
            if (!live(token)) { return Promise.resolve(null); }
            return options.leer(consumeRead,limits,affected,latest,{excluidos:Object.keys(excluded)}).then(function (snapshot) { if (!live(token)) { return null; } latest = validate(snapshot); publish(); return latest; });
        }
        function blocked(snapshot) {
            var state = snapshot.estado;
            if(state.procesamientoIndependiente===true){return state.detencionSolicitada || state.escritorVivo!==false || ['DETENIDO','FALLIDO'].indexOf(state.estado)!==-1;}
            return state.detencionSolicitada || state.hayIntentosActivos || state.hayIncertidumbre || ["DETENIDO","FALLIDO","PENDIENTE_VERIFICACION"].indexOf(state.estado) !== -1 || snapshot.raices.concat(snapshot.archivos).some(function (r) { return r.tieneIntentoActivo || ["CREANDO","EN_CURSO","INCIERTO"].indexOf(r.estado) !== -1 || ["RECIBIENDO","INCIERTO"].indexOf(r.estadoRecepcion) !== -1; });
        }
        function choose(snapshot) {
            var state = snapshot.estado, roots = snapshot.raices, files = snapshot.archivos, model = {loteId:state.loteId,estado:state,raices:{elementos:roots,revisionLectura:state.revision},continuidadSegura:snapshot.continuidadSegura}, rootMap = Object.create(null), result = null;
            roots.forEach(function (r) { rootMap[r.recursoId] = r; });
            function eligible(f) { return !excluded[f.recursoId] && ["BLOQUEADO","CANCELADA"].indexOf(rootMap[f.raizId].estado) === -1 && ["CANCELADO","RECHAZADO"].indexOf(f.estado) === -1 && ["CANCELADO","RECHAZADO"].indexOf(f.estadoRecepcion) === -1; }
            function confirmedParent(f){return id(rootMap[f.raizId].expedienteId)&&id(rootMap[f.raizId].relacionNivelId);}
            if (state.accionesPermitidas.indexOf("SOLICITAR_AVANCE") === -1) { return null; }
            if(state.procesamientoIndependiente===true){
                files.some(function(f){
                    if(!eligible(f)){return false;}
                    var parent=rootMap[f.raizId],actions=accionesRecurso(model,f,false),phase=null;
                    if(f.estadoRecepcion==='PENDIENTE'&&f.estado==='NO_INICIADO'&&!f.tieneIntentoActivo){phase='RECEPCION';}
                    else if(f.estadoRecepcion==='RECIBIDO'&&f.estado==='NO_INICIADO'&&!f.tieneIntentoActivo){
                        if(accionesRecurso(model,parent,true).indexOf('CREAR_EXPEDIENTE')!==-1){result={tipo:'RAICES',fase:'CREAR_EXPEDIENTE',row:parent};return true;}
                        if(actions.indexOf('MATERIALIZAR_VALORES')!==-1){phase='MATERIALIZAR_VALORES';}
                        else if(actions.indexOf('ALMACENAR')!==-1){phase='ALMACENAR';}
                    }
                    if(phase){result={tipo:'ARCHIVOS',fase:phase,row:f};return true;}return false;
                });
                if(result){result.key=result.tipo+':'+result.row.recursoId+':'+result.fase;}return result;
            }
            files.some(function (f) { if (eligible(f) && f.estadoRecepcion === "PENDIENTE" && f.estado === "NO_INICIADO" && !f.tieneIntentoActivo) { result = {tipo:"ARCHIVOS",fase:"RECEPCION",row:f}; return true; } return false; });
            if (!result) { roots.some(function (r) { if (accionesRecurso(model,r,true).indexOf("CREAR_EXPEDIENTE") !== -1) { result = {tipo:"RAICES",fase:"CREAR_EXPEDIENTE",row:r}; return true; } return false; }); }
            if (!result) { files.some(function (f) { if (!eligible(f)||!confirmedParent(f)) { return false; } var actions = accionesRecurso(model,f,false); if (actions.indexOf("MATERIALIZAR_VALORES") !== -1) { result = {tipo:"ARCHIVOS",fase:"MATERIALIZAR_VALORES",row:f}; return true; } return false; }); }
            if (!result) { files.some(function (f) { if (eligible(f)&&confirmedParent(f) && accionesRecurso(model,f,false).indexOf("ALMACENAR") !== -1) { result = {tipo:"ARCHIVOS",fase:"ALMACENAR",row:f}; return true; } return false; }); }
            if (result) { result.key = result.tipo + ":" + result.row.recursoId + ":" + result.fase; }
            return result;
        }
        function confirm(op,result,snapshot) {
            var receipt = op.fase === "RECEPCION";
            if (!result || result.loteId !== snapshot.estado.loteId || (receipt ? result.archivoId !== op.row.recursoId || result.estadoRecepcion !== "RECIBIDO" : result.fase !== op.fase || result.estado !== "CONFIRMADO" || (op.tipo === "RAICES" ? result.raizId : result.archivoId) !== op.row.recursoId)) { var error = fault("RESPUESTA_INVALIDA"); error.resultadoIncierto = true; throw error; }
            if (op.fase === "CREAR_EXPEDIENTE" && (!id(result.expedienteId) || !id(result.relacionNivelId)) || op.fase === "ALMACENAR" && (!id(result.documentoId) || !id(result.gabineteId))) { var incomplete = fault("RESPUESTA_INVALIDA"); incomplete.resultadoIncierto = true; throw incomplete; }
            var values={};if(receipt){values.estadoRecepcion='RECIBIDO';}else if(op.fase==='CREAR_EXPEDIENTE'){values.expedienteId=result.expedienteId;values.relacionNivelId=result.relacionNivelId;}else if(op.fase==='MATERIALIZAR_VALORES'){values.valoresEfectivosFijados=true;}else if(op.fase==='ALMACENAR'){values.documentoId=result.documentoId;values.gabineteId=result.gabineteId;}
            confirmedRows[op.key]={tipo:op.tipo,id:op.row.recursoId,valores:values};completed[op.key] = true; acknowledged = true; if (options.confirmar) { options.confirmar(op,result); }
        }
        function askUnavailable(token,snapshot,op,data){
            var file=snapshot.archivos.filter(function(f){return f.recursoId===data.archivoId;})[0];
            if(!file || file.raizId!==data.raizId || data.loteId!==snapshot.estado.loteId || data.certeza!=='NO_INICIADO' || data.fase!==op.fase){throw fault('RESPUESTA_INVALIDA');}
            decision={archivoId:file.recursoId,nombre:file.nombre,rutaRelativa:file.rutaRelativa,raizId:file.raizId,fase:op.fase,causa:data.causa,certeza:'NO_INICIADO',local:data.local===true};
            status='awaiting-decision';code='ARCHIVO_NO_DISPONIBLE';publish();
            return new Promise(function(resolve){resolveDecision=resolve;}).then(function(continueOthers){
                resolveDecision=null;decision=null;
                if(!live(token)||!continueOthers||stopped){stopped=true;status='paused';publish();return null;}
                excluded[file.recursoId]=true;status='running';current=null;publish();
                var refresh=data.local?Promise.resolve(snapshot):read(token,{tipo:'ARCHIVOS',fase:op.fase,row:file});
                return refresh.then(function(next){return next?cycle(token,next):null;});
            });
        }
        function cycle(token,snapshot) {
            if (!live(token) || stopped) { return; }
            if (snapshot.estado.estado === "COMPLETADO") { status = "complete"; current = null; publish(); return; }
            if (blocked(snapshot)) { status = "blocked"; code = snapshot.estado.hayIncertidumbre || snapshot.estado.estado==='PENDIENTE_VERIFICACION' ? 'RESULTADO_INCIERTO' : snapshot.estado.hayIntentosActivos ? 'OPERACION_EN_CURSO' : snapshot.estado.detencionSolicitada || snapshot.estado.estado==='DETENIDO' ? 'DETENCION_SOLICITADA' : snapshot.estado.estado==='FALLIDO' ? 'LOTE_TERMINAL' : 'OPERACION_EN_CURSO'; publish(); return; }
            current = choose(snapshot);
            if (!current) { status = "paused"; code = "SIN_AVANCE_DISPONIBLE"; publish(); return; }
            if (completed[current.key] || failed[current.key]) { status = "blocked"; code = "RESULTADO_PENDIENTE_LECTURA"; publish(); return; }
            if (effects >= limits.effects) { throw fault("COORDINACION_LIMITE"); }
            if (current.fase === "RECEPCION" && (!options.original || !options.original(current.row))) {
                if(snapshot.estado.procesamientoIndependiente===true){return askUnavailable(token,snapshot,current,{loteId:snapshot.estado.loteId,archivoId:current.row.recursoId,raizId:current.row.raizId,fase:'RECEPCION',causa:'ORIGINAL_LOCAL_NO_SELECCIONADO',certeza:'NO_INICIADO',local:true});}
                status = "needs-original"; code = "ORIGINAL_REQUERIDO"; publish(); return;
            }
            acknowledged = false; publish(); var op = current;
            return Promise.resolve().then(function () {
                if (!live(token) || stopped) { return null; } effects++;
                return options.ejecutar(op,snapshot).catch(function(error){
                    if(error && error.codigo==='ARCHIVO_NO_DISPONIBLE' && error.noDisponible && !acknowledged && snapshot.estado.procesamientoIndependiente===true){
                        return askUnavailable(token,snapshot,op,error.noDisponible).then(function(){return {decisionAtendida:true};});
                    }
                    throw error;
                }).then(function (result) {
                    if(result && result.decisionAtendida){return null;}
                    if (!live(token)) { return null; } confirm(op,result,snapshot);
                    return read(token,op).catch(function (error) { error.lecturaPosterior = true; error.fase = op.fase; throw error; });
                });
            }).then(function (next) {
                if (!live(token)) { return; } if (stopped) { status = "paused"; current = null; publish(); return; }
                if (!next) { return; } current = null;
                return (options.ceder ? options.ceder() : Promise.resolve()).then(function () { return cycle(token,next); });
            });
        }
        function start() {
            if (disposed || !options.vigente() || running) { return running || Promise.resolve(); }
            excluded=Object.create(null);decision=null;stopped = false; code = null; status = "running"; current = null; reads = effects = 0; var token = ++generation; publish();
            running = Promise.resolve().then(function () { return read(token); }).then(function (snapshot) { if (snapshot) { return cycle(token,snapshot); } }).catch(function (error) {
                if (!live(token)) { return; }
                if (current && !acknowledged) { failed[current.key] = true; }
                error.fase = current ? current.fase : error.fase; status = "blocked"; code = /^[A-Z][A-Z0-9_]{0,63}$/.test(error.codigo || "") ? error.codigo : "RESPUESTA_INVALIDA";
                consultingResult = !!error.resultadoIncierto && !error.lecturaPosterior;
                if (options.fallar) { options.fallar(error,current,acknowledged); }
                publish();
                // Una sola consulta del resultado incierto; nunca replay o polling.
                if (consultingResult) { return read(token).catch(function (readError) { if(live(token)&&options.falloConsulta){options.falloConsulta(readError);} }); }
            }).then(function () { consultingResult = false; if (live(token)) { if (status === "running" || status === "pausing") { status = "paused"; } publish(); } running = null; });
            return running;
        }
        return {iniciar:start,decidir:function(value){if(status!=='awaiting-decision'||!resolveDecision||['continuar','pausar'].indexOf(value)===-1){return false;}var resolve=resolveDecision;resolveDecision=null;if(value==='pausar'){stopped=true;}resolve(value==='continuar');return true;},pausar:function () { stopped = true; if(resolveDecision){var resolve=resolveDecision;resolveDecision=null;resolve(false);} if (running) { status = "pausing"; publish(); } return running || Promise.resolve(); },estado:summary,
            destruir:function () { disposed = true; stopped = true; generation++; current = null; if(resolveDecision){resolveDecision(false);resolveDecision=null;}decision=null; },limites:Object.freeze({resources:limits.resources,pages:limits.pages,reads:limits.reads,effects:limits.effects})};
    }

    function rotularAccesoMenu(button, text, icon) {
        var label = button.querySelector("[data-doc120-menu-label]");
        if (!label) {
            var glyph = button.ownerDocument.createElement("i");
            glyph.className = "fas " + icon + " doc120-menu-icon"; glyph.setAttribute("aria-hidden", "true");
            label = button.ownerDocument.createElement("span"); label.setAttribute("data-doc120-menu-label", "");
            button.textContent = ""; button.appendChild(glyph); button.appendChild(label);
        }
        label.textContent = text;
    }
    function asegurarMenu() {
        var doc = env.document, bar = doc && doc.querySelector("#menu_var .navbar-nav");
        if (!bar) { return null; }
        var existing = doc.getElementById("doc110-navigation");
        if (existing) { return existing.querySelector(".dropdown-menu"); }
        var item = doc.createElement("li"), toggle = doc.createElement("a"), options = doc.createElement("div");
        item.id = "doc110-navigation"; item.className = "nav-item dropdown active ml-2 mr-0 active_";
        toggle.id = "doc110-navigation-toggle"; toggle.href = "#"; toggle.className = "nav-link dropdown-toggle";
        rotularAccesoMenu(toggle, "Importación", "fa-file-import"); toggle.setAttribute("data-toggle", "dropdown"); toggle.setAttribute("aria-haspopup", "true"); toggle.setAttribute("aria-expanded", "false");
        options.className = "dropdown-menu"; options.setAttribute("aria-labelledby", toggle.id);
        item.appendChild(toggle); item.appendChild(options); bar.appendChild(item);
        if (!(env.jQuery && env.jQuery.fn && env.jQuery.fn.dropdown)) { toggle.addEventListener("click", function (event) { event.preventDefault(); var expanded = item.classList.toggle("show"); options.classList.toggle("show", expanded); toggle.setAttribute("aria-expanded", String(expanded)); }); }
        options.addEventListener("click", function (event) { if (event.target.closest("button")) { item.classList.remove("show"); options.classList.remove("show"); toggle.setAttribute("aria-expanded", "false"); toggle.focus(); } }, true);
        return options;
    }
    function montar(host, dependencies) {
        var incomingScope = host.getAttribute("data-recuperacion");
        if (host.doc111Instancia && host.doc111Scope === incomingScope) { host.doc111Instancia.sincronizar(); return host.doc111Instancia; }
        if (host.doc111Instancia) { host.doc111Instancia.destruir(); }
        if (host.doc111Scope && host.doc111Scope !== incomingScope) { delete host.doc111UltimoLote; delete host.doc111ConfirmacionPendiente; }
        host.doc111Scope = incomingScope;
        var deps = dependencies || env, active = null, opening = false, errorApertura = "", destroyed = false, verificationApi = null, storage = null;
        var segmentado = deps.PreparacionSegmentadaImportacion || env.PreparacionSegmentadaImportacion;
        var openButton = host.querySelector("[data-doc111-open]"), resumeButton = host.querySelector("[data-doc111-resume]"), status = host.querySelector("[data-doc111-status]");
        var verifyButton = host.querySelector("[data-doc111-verificar]"), manualButton = host.querySelector("[data-doc111-consultar]"), manualInput = host.querySelector("[data-doc111-lote]");
        var modern = host.getAttribute("data-navegacion") === "menu", queryOpen = null, navigation = null;
        if (modern) {
            navigation = asegurarMenu();
            if (navigation) {
                var section = host.ownerDocument.createElement("div"); section.setAttribute("data-doc119-operacion", "1");
                section.className = "doc119-operation-menu";
                [openButton, resumeButton, verifyButton].forEach(function (button) { if (button) { button.className = "dropdown-item"; section.appendChild(button); } });
                openButton.hidden = false; rotularAccesoMenu(openButton, "Importar carpetas…", "fa-folder-open");
                rotularAccesoMenu(resumeButton, resumeButton.textContent, "fa-history");
                if (verifyButton) { rotularAccesoMenu(verifyButton, verifyButton.textContent, "fa-check-circle"); }
                queryOpen = host.ownerDocument.createElement("button"); queryOpen.type = "button"; queryOpen.className = "dropdown-item"; rotularAccesoMenu(queryOpen, "Consultar importación…", "fa-search"); queryOpen.setAttribute("data-doc111-query-open", "");
                section.insertBefore(queryOpen, resumeButton); navigation.insertBefore(section, navigation.firstChild);
            }
        }
        try { storage = deps.sessionStorage; } catch (_) {}
        var references = crearReferencias(storage, host.getAttribute("data-recuperacion")), saved = references.leer();
        var continuityScope=host.getAttribute('data-recuperacion'),continuityKey=/^[a-f0-9]{32}$/.test(continuityScope||'')?'DOC133_CONT_'+continuityScope:null;
        if(host.doc133ContinuidadScope!==continuityScope){host.doc133ContinuidadPendiente=null;host.doc133ContinuidadScope=continuityScope;}
        function guardarReferenciaContinuidad(value){host.doc133ContinuidadPendiente=value;try{if(storage&&continuityKey){if(value){storage.setItem(continuityKey,JSON.stringify(value));}else{storage.removeItem(continuityKey);}}}catch(_){} }
        var restorationKey=continuityKey?'DOC133_RESTORE_'+continuityScope:null;
        var closureKey=continuityKey?'DOC133_CIERRE_'+continuityScope:null;
        if(host.doc133CierreScope!==continuityScope){host.doc133CierrePendiente=null;host.doc133CierreScope=continuityScope;}
        function guardarReferenciaCierre(value){host.doc133CierrePendiente=value;try{if(storage&&closureKey){if(value){storage.setItem(closureKey,JSON.stringify(value));}else{storage.removeItem(closureKey);}}}catch(_){} }
        try{if(storage&&closureKey){var closureRaw=storage.getItem(closureKey);if(closureRaw){var closureRef=closureRaw.length<256&&JSON.parse(closureRaw);if(closureRef&&Object.keys(closureRef).sort().join('|')==='claveOperacion|loteId'&&validId(closureRef.loteId)&&/^[a-f0-9]{32}$/.test(closureRef.claveOperacion||'')){host.doc133CierrePendiente=closureRef;}else{storage.removeItem(closureKey);}}}}catch(_){}
        if(host.doc133RestauracionScope!==continuityScope){host.doc133RestauracionPendiente=null;host.doc133RestauracionScope=continuityScope;}
        function guardarReferenciaRestauracion(value){host.doc133RestauracionPendiente=value;try{if(storage&&restorationKey){if(value){storage.setItem(restorationKey,JSON.stringify(value));}else{storage.removeItem(restorationKey);}}}catch(_){} }
        try{if(storage&&restorationKey){var restorationRaw=storage.getItem(restorationKey);if(restorationRaw){var restorationRef=restorationRaw.length<256&&JSON.parse(restorationRaw);if(restorationRef&&Object.keys(restorationRef).sort().join('|')==='claveOperacion|loteId'&&typeof restorationRef.loteId==='string'&&/^[1-9][0-9]{0,9}$/.test(restorationRef.loteId)&&Number(restorationRef.loteId)<=4294967295&&typeof restorationRef.claveOperacion==='string'&&/^[a-f0-9]{32}$/.test(restorationRef.claveOperacion)){host.doc133RestauracionPendiente=restorationRef;}else{storage.removeItem(restorationKey);}}}}catch(_){}
        try{if(storage&&continuityKey){var rawContinuity=storage.getItem(continuityKey);if(rawContinuity){var savedContinuity=rawContinuity.length<256&&JSON.parse(rawContinuity);if(savedContinuity&&Object.keys(savedContinuity).sort().join('|')==='claveOperacion|loteId'&&/^[1-9][0-9]{0,9}$/.test(savedContinuity.loteId)&&/^[a-f0-9]{32}$/.test(savedContinuity.claveOperacion)){host.doc133ContinuidadPendiente=savedContinuity;}else{storage.removeItem(continuityKey);}}}}catch(_){}
        var receiptReferences=crearReferenciasRecuperacionRecepcion(storage,continuityScope);
        var valuesReferences=crearReferenciasRecuperacionRecepcion(storage,continuityScope,"VALORES");
        var documentReferences=crearReferenciasRecuperacionDocumento(storage,continuityScope);
        var preparationReferences=segmentado?segmentado.referencias(storage,host.getAttribute("data-recuperacion")):null;
        if(preparationReferences){host.doc120PreparacionPendiente=preparationReferences.leer();}
        if (saved.loteId) { host.doc111UltimoLote = {loteId:saved.loteId}; }
        if (saved.planId) { host.doc111ConfirmacionPendiente = {planId:saved.planId}; }
        function save() { if(preparationReferences){preparationReferences.guardar(host.doc120PreparacionPendiente);} return references.guardar({loteId:host.doc111UltimoLote && host.doc111UltimoLote.loteId, planId:host.doc111ConfirmacionPendiente && host.doc111ConfirmacionPendiente.planId}); }
        function validId(id) { return typeof id === "string" && /^[1-9][0-9]*$/.test(id); }
        // Solo forma de los datos que consume la vista; reglas y elegibilidad son del servidor.
        function object(value) { return !!value && typeof value === "object" && !Array.isArray(value); }
        function optionalText(value) { return value == null || typeof value === "string"; }
        function revision(value) { return typeof value === "number" && Math.floor(value) === value && value > 0 && value <= 4294967295; }
        function profile(value) {
            if (!object(value) || !validId(value.PerfilId) || !validId(value.VersionId) || !object(value.Configuracion)) { return false; }
            var config = value.Configuracion;
            return (value.NumeroVersion == null || revision(value.NumeroVersion)) &&
                (config.GabineteId == null || revision(config.GabineteId)) &&
                ["NombreVisible", "ModoIntegridad", "AmbitoIntegridad", "FondoRef", "InstrumentoRef", "AreaRef", "SerieRef", "SubserieRef"].every(function (field) { return optionalText(config[field]); });
        }
        function profilePage(value) { return object(value) && revision(value.pagina) && typeof value.puedeHaberMas === "boolean" && Array.isArray(value.perfiles) && value.perfiles.every(profile); }
        function valueForView(value) {
            return object(value) && typeof value.DestinoRef === "string" && typeof value.Diferido === "boolean" && optionalText(value.Valor) &&
                (value.Diferido ? typeof value.PropiedadPendiente === "string" : optionalText(value.PropiedadPendiente));
        }
        function preparation(value, level) {
            if (!object(value) || !validId(value.planId) || !revision(value.revision) || typeof value.planHash !== "string" || !/^[a-f0-9]{64}$/.test(value.planHash) || value.nivelRef !== level || !object(value.resultado)) { return false; }
            var result = value.resultado;
            return typeof result.PuedeConfirmar === "boolean" && Array.isArray(result.UnidadesElegibles) && result.UnidadesElegibles.every(function (id) { return typeof id === "string"; }) &&
                Array.isArray(result.Incidencias) && result.Incidencias.every(function (item) { return object(item) && optionalText(item.RaizIdCliente) && optionalText(item.ArchivoIdCliente) && optionalText(item.Campo) && typeof item.Codigo === "string" && typeof item.Mensaje === "string"; }) &&
                Array.isArray(result.Elementos) && result.Elementos.every(function (item) { return object(item) && optionalText(item.RaizIdCliente) && optionalText(item.ArchivoIdCliente) && Array.isArray(item.Valores) && item.Valores.every(valueForView); });
        }
        function key() {
            var bytes = new Uint8Array(16); if (!deps.crypto || !deps.crypto.getRandomValues) { throw new Error("NAVEGADOR_NO_COMPATIBLE"); }
            deps.crypto.getRandomValues(bytes); return "web_" + Array.prototype.map.call(bytes, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
        }
        function sync() {
            if (destroyed) { return; }
            if (modern && queryOpen) { var currentMenu = asegurarMenu(); if (currentMenu && !currentMenu.contains(section)) { currentMenu.insertBefore(section, currentMenu.firstChild); navigation = currentMenu; } }
            openButton.disabled = opening || !!host.doc111ConfirmacionPendiente || !validId(host.getAttribute("data-nivel"));
            resumeButton.hidden = false; resumeButton.disabled = opening;
            if (host.doc111UltimoLote) { if (modern) { rotularAccesoMenu(resumeButton, "Consultar lote " + host.doc111UltimoLote.loteId, "fa-history"); } else { resumeButton.textContent = "Consultar lote " + host.doc111UltimoLote.loteId; } }
            if (verifyButton) { verifyButton.hidden = !host.doc111ConfirmacionPendiente; verifyButton.disabled = opening; }
            status.textContent = host.doc111ConfirmacionPendiente ? "La confirmación del plan " + host.doc111ConfirmacionPendiente.planId + " requiere verificar su resultado antes de iniciar otra preparación. " + errorApertura : (opening ? "Validando el destino de la importación…" : errorApertura);
            var storageWarning = !references.disponible() && (host.doc111UltimoLote || host.doc111ConfirmacionPendiente);
            if (storageWarning) { status.textContent += " El navegador no permite guardar esta referencia; anota el lote o plan antes de recargar."; }
            if (modern) {
                status.setAttribute("data-doc111-state", opening && !host.doc111ConfirmacionPendiente && !errorApertura && !storageWarning ? "loading" : "notice");
                status.hidden = !status.textContent;
                var menu = host.ownerDocument.getElementById("doc110-navigation");
                if (menu) { menu.setAttribute("aria-busy", opening ? "true" : "false"); }
                if (queryOpen) { queryOpen.disabled = opening; rotularAccesoMenu(queryOpen, host.doc111ConfirmacionPendiente ? "Consultar importación… · verificación pendiente" : "Consultar importación…", "fa-search"); }
            }
        }
        function message(error) {
            if(error && error.operacion === "ConsultarUltimoLote" && ["ACCESO_DENEGADO","SESION_REQUERIDA","SOLICITUD_NO_VERIFICADA"].indexOf(error.codigo)===-1){return "No se pudo buscar la última importación de tu cuenta. Usa Consultar importación para consultar una referencia conocida; no necesitas preparar otra importación.";}
            if(error && error.elementoMetadatos){return 'Los datos de «'+error.elementoMetadatos+'» no caben en una solicitud de revisión. Revisa su nombre y ruta. La preparación se detuvo antes de enviar metadatos o PDF; la selección y el perfil se conservan.';}
            if(error && error.codigo === "PREPARACION_PAUSADA"){return "Revisión en pausa. Continúa la preparación para revisar los metadatos pendientes; todavía no se enviaron PDF.";}
            if(active && active.model.progresoPreparacion && error && ['ACCESO_DENEGADO','SESION_REQUERIDA','SOLICITUD_NO_VERIFICADA'].indexOf(error.codigo)===-1){
                var progress=active.model.progresoPreparacion,steps={INICIO:'iniciar la revisión',REGISTRAR:'registrar el inventario',VALIDAR:'revisar los datos',SELLAR:'guardar la revisión completa',REVISION:'consultar los resultados'};
                var detail=active.api.describirError?active.api.describirError(error,{fase:'PREPARACION'}):'No se pudo completar esa operación.';
                var next=['PERFIL_CAMBIADO','PLAN_EXPIRADO','CONFIGURACION_INVALIDA','LIMITE_EXCEDIDO'].indexOf(error.codigo)!==-1?'Corrige la selección o el perfil y prepara una nueva revisión.':'Continuar revisión conserva esta misma preparación; no confirma la importación.';
                return 'La preparación se detuvo al '+(steps[progress.fase]||'revisar la selección')+'. '+(progress.archivosRevisados||0)+' de '+progress.totalArchivos+' archivos revisados. '+detail+' No se enviaron PDF ni se crearon expedientes. '+next;
            }
            if (active && active.api.describirError && !(error && error.message === "RESELECCION_NO_COINCIDE")) { return active.api.describirError(error, {fase:active.model.faseSolicitud,loteId:active.model.loteId}); }
            if (error && error.planPendiente) { return "No se pudo confirmar el resultado del plan " + error.planPendiente + ". Conserva esta referencia para su verificación. No se repetirá la confirmación automáticamente."; }
            if (error && error.resultadoIncierto) { return ["CREAR_EXPEDIENTE","RETOMAR_CREACION"].indexOf(error.fase) !== -1 ? "No se confirmó la creación del expediente. Conserva la referencia del lote y consulta su estado; no repitas la creación." : "No se pudo confirmar el resultado. Consulta el estado antes de repetir la operación."; }
            var texts = {SESION_REQUERIDA:"La sesión expiró. Recarga la página.", ACCESO_DENEGADO:"No tienes autorización vigente para esta operación.", CAPACIDAD_NO_DISPONIBLE:"La importación no está disponible con la configuración actual.", SOLICITUD_NO_VERIFICADA:"Recarga la página para renovar el contexto de la operación.", SELECCION_DIRECTORIOS_NO_DISPONIBLE:"Este navegador no permite seleccionar carpetas.", CONFLICTO_REVISION:"Los datos cambiaron. Consulta el estado o prepara una nueva revisión.", RESPUESTA_INVALIDA:"La respuesta del servidor no es válida. Revisa la selección o vuelve a preparar."};
            if (error && error.message === "RESELECCION_NO_COINCIDE") { return "El archivo no coincide con el nombre, tamaño y fecha del archivo pendiente seleccionado. El lote permanece sin cambios."; }
            return texts[error && (error.codigo || error.message)] || "No se pudo completar la solicitud. Revisa la selección y consulta el estado antes de repetir.";
        }
        function refresh(session) {
            session.model.puedeConsultarNombre=host.getAttribute('data-correccion-nombre')==='1';
            session.model.puedeConsultarIndices=host.getAttribute('data-correccion-indices')==='1';
            session.model.puedeConsultarDiagnostico=host.getAttribute('data-diagnostico-persistente')==='1';
            session.model.persistenciaDiagnostico=session.api.ultimoDiagnostico?session.api.ultimoDiagnostico():null;
            if(session.model.correccionNombre && session.model.correccionNombre.incierta){session.model.mutacionIncierta=true;}
            if(session.model.correccionIndices && session.model.correccionIndices.incierta){session.model.mutacionIncierta=true;}
            session.model.preparacionPendienteId=host.doc120PreparacionPendiente;
            session.model.reseleccionCarpetaDisponible=!!(segmentado && ["1","2"].indexOf(host.getAttribute("data-consulta-focal"))!==-1 && session.view && session.view.reselectorCarpeta && "webkitdirectory" in session.view.reselectorCarpeta);
            if (active !== session) { return; }
            var model = session.model; model.controles = politicaControles(model); model.manifiesto = model.consulta ? {raices:[], archivos:[]} : session.inventory.manifiesto();
            model.requiereFechaImportacion=requiereFechaImportacion(model.perfil);
            if(session.preparacionSegmentada&&(!session.ticketPreparacion||!session.operation.vigente(session.ticketPreparacion))){session.preparacionSegmentada.destruir();session.preparacionSegmentada=null;session.ticketPreparacion=null;model.progresoPreparacion=null;}
            model.puedeContinuarPreparacion=!!(!model.consulta&&session.preparacionSegmentada&&session.ticketPreparacion&&session.operation.vigente(session.ticketPreparacion)&&model.progresoPreparacion);
            model.describirIncidencia = session.api.detalleIncidencia;
            model.ultimoLoteId = host.doc111UltimoLote && host.doc111UltimoLote.loteId; model.planPendienteId = host.doc111ConfirmacionPendiente && host.doc111ConfirmacionPendiente.planId;
            model.paginaRaices = Math.min(model.paginaRaices, Math.max(1, Math.ceil(model.manifiesto.raices.length / 10)));
            model.paginaArchivos = Math.min(model.paginaArchivos, Math.max(1, Math.ceil(model.manifiesto.archivos.length / 20)));
            var files = model.resultados ? model.resultados.elementos : [];
            model.recepcionPendiente = receiptReferences.leer();
            if (model.recepcionPendiente && model.recepcionPendiente.loteId !== model.loteId) { model.recepcionPendiente = null; }
            if (model.recepcionPendiente) { model.mutacionIncierta = true; }
            model.capacidadRecepcion = function(row){return capacidadRecepcion(model,row);};
            model.documentoPendiente=documentReferences.leer();if(model.documentoPendiente&&model.documentoPendiente.loteId!==model.loteId){model.documentoPendiente=null;}if(model.documentoPendiente){model.mutacionIncierta=true;}
            model.capacidadCreacion = function(row){return capacidadCreacion(model,row);};
            model.capacidadReevaluacionValores = function(row){return capacidadReevaluacionValores(model,row);};
            model.reevaluacionPendiente=valuesReferences.leer();if(model.reevaluacionPendiente&&model.reevaluacionPendiente.loteId!==model.loteId){model.reevaluacionPendiente=null;}if(model.reevaluacionPendiente){model.mutacionIncierta=true;}
            model.reenvioRecepcionDisponible = function(row){return reenvioRecepcionDisponible(model,row);};
            model.accionesRecurso = function (resource, raiz) { return accionesRecurso(model, resource, raiz); };
            model.bloqueoFlujo = bloqueoFlujo(model);
            model.archivosParaEnviar = model.mutacionIncierta ? 0 : files.filter(function (f) { return (f.estadoRecepcion === "PENDIENTE" || reenvioRecepcionDisponible(model,f)) && f.estado === "NO_INICIADO" && !f.tieneIntentoActivo && (!session.origenesExcluidos[f.recursoId] && (session.reselected[f.recursoId] || (!model.consulta && session.inventory.obtenerFile(f.idCliente)))); }).length;
            model.puedeEnviar = model.archivosParaEnviar > 0;
            model.originalDisponible = function(row){return !session.origenesExcluidos[row.recursoId] && !!(session.reselected[row.recursoId] || (!model.consulta && session.loteOriginal===model.loteId && session.inventory.obtenerFile(row.idCliente)));};
            var pendingLocal=model.originalLocalPendiente, pendingRow=pendingLocal&&archivoConocido(session,pendingLocal.archivoId);
            if(pendingLocal&&(pendingLocal.loteId!==model.loteId||model.estado&&model.estado.estado==='COMPLETADO'||session.reselected[pendingLocal.archivoId]&&!session.origenesExcluidos[pendingLocal.archivoId]||pendingRow&&(pendingRow.estadoRecepcion!=='PENDIENTE'||model.originalDisponible(pendingRow)))){model.originalLocalPendiente=null;}
            session.view.render(model);
        }
        function run(session, work) {
            if (active !== session || session.model.busy || session.model.transicionPendiente) { return Promise.resolve(false); }
            session.model.busy = true; session.model.mensaje = ""; session.model.tipoMensaje = null; refresh(session);
            var succeeded = true;
            var operation = Promise.resolve().then(function () {
                if (active !== session || session.model.transicionPendiente) { succeeded = false; return; }
                return work();
            }).catch(function (error) {
                succeeded = false;
                if (active === session) { error = error && typeof error === "object" ? error : new Error("RESPUESTA_INVALIDA"); session.model.tipoMensaje = error.codigo==='PREPARACION_PAUSADA'?'AVISO':"ERROR"; session.model.mensaje = message(error); if (error.recepcionParcial && ["ACCESO_DENEGADO","SESION_REQUERIDA"].indexOf(error.codigo) === -1) { var partial = error.recepcionParcial; session.model.mensaje += " Cola de esta página: " + partial.confirmados.length + " de " + partial.total + " recepciones confirmadas, " + partial.noIntentados + " archivos sin intentar." + (partial.archivoActual ? " Archivo " + partial.archivoActual + (partial.resultadoActual === "SIN_CONFIRMAR" ? " sin recepción confirmada; consulta antes de reenviar." : " interrumpió la cola; revisa la incidencia.") : ""); } }
            }).then(function () { if (active === session) { session.model.busy = false; refresh(session); } return succeeded; });
            session.trabajoActual = operation;
            return operation.then(function (result) { if (session.trabajoActual === operation) { session.trabajoActual = null; } return result; });
        }
        function solicitudPagina(session, type, page) {
            var model = session.model, filters = (type === "RAICES" ? model.filtrosRaices : model.filtrosArchivos) || {};
            var request = {loteId:model.loteId, tipo:type, pagina:page || 1, tamanoPagina:model.tamanoResultados};
            (type === "RAICES" ? ["estado"] : ["raizId", "estado", "estadoRecepcion"]).forEach(function (key) {
                if (typeof filters[key] === "string" && filters[key].length) { request[key] = filters[key]; }
            });
            return request;
        }
        function buscarUltimo(session) {
            return session.api.invocar("ConsultarUltimoLote",{}).then(function(result){
                if(active!==session){return null;}
                if(!result || typeof result.encontrado!=="boolean" || result.encontrado && !validId(result.loteId) || !result.encontrado && result.loteId!=null){throw new Error("RESPUESTA_INVALIDA");}
                if(!result.encontrado){session.model.mensaje="No hay importaciones confirmadas de tu cuenta en esta empresa.";return null;}
                host.doc111UltimoLote={loteId:result.loteId};save();sync();return result.loteId;
            }).catch(function(error){error.operacion="ConsultarUltimoLote";throw error;});
        }
        function consultarDiagnosticos(session, value, next) {
            if(active!==session||host.getAttribute('data-diagnostico-persistente')!=='1'||!session.model.contexto||!validId(session.model.contexto.nivelRef)){return Promise.resolve();}
            var model=session.model,previous=model.historialDiagnostico,lot=model.loteId||null,plan=!lot&&model.plan&&model.plan.planId||null;
            var scope=value||null,request={nivelRef:model.contexto.nivelRef,tamanoPagina:20};
            if(lot){request.loteId=lot;}else if(plan){request.planId=plan;}
            if(scope){if(!lot||['ARCHIVO','RAIZ'].indexOf(scope.tipoRecurso)===-1||!validId(scope.recursoId)){return Promise.resolve();}request.tipoRecurso=scope.tipoRecurso;request.recursoId=scope.recursoId;}
            if(next&&previous&&previous.pagina){request.antesDeId=previous.pagina.siguienteCursor;request.hastaId=previous.pagina.hastaId;if(!request.antesDeId){return Promise.resolve();}}
            var ticket={loteId:lot,planId:plan,nivelRef:request.nivelRef,scope:scope,focus:!!scope,cargando:true,pagina:next&&previous?previous.pagina:null};model.historialDiagnostico=ticket;
            function current(){return active===session&&model.historialDiagnostico===ticket&&(model.loteId||null)===lot&&(!lot&&model.plan&&model.plan.planId||null)===plan&&model.contexto&&model.contexto.nivelRef===request.nivelRef;}
            refresh(session);
            return session.api.invocar('ConsultarDiagnosticosImportacion',request).then(function(result){
                if(!current()){return;}
                ticket.pagina=deps.ImportacionCarpetasApi.normalizarDiagnosticos(result,request);ticket.cargando=false;
            }).catch(function(error){if(current()){ticket.cargando=false;ticket.error=['ACCESO_DENEGADO','SESION_REQUERIDA','SOLICITUD_NO_VERIFICADA'].indexOf(error&&error.codigo)!==-1?'No tienes autorización vigente para consultar este historial.':'No se pudo consultar el diagnóstico. El resultado de la importación se conserva.';}}).then(function(){if(current()){refresh(session);}});
        }
        function consultar(session, page) {
            if (active !== session) { return Promise.resolve(); }
            session.model.recuperacionRecepcion = null;
            session.model.recuperacionCreacion = null;
            session.model.reevaluacionValores = null;
            session.model.revisionDocumento = null;
            session.model.restauracionDocumento = null;
            session.model.revisionDocumentoFoco = false;
            session.model.restauracionDocumentoFoco = false;
            session.model.revisionDocumentoBloqueada = false;
            session.model.restauracionPendiente = host.doc133RestauracionPendiente&&host.doc133RestauracionPendiente.loteId===session.model.loteId?host.doc133RestauracionPendiente:null;
            session.model.cierreLotePendiente=host.doc133CierrePendiente&&host.doc133CierrePendiente.loteId===session.model.loteId?host.doc133CierrePendiente:null;
            session.model.continuidadSegura = null;
            session.model.continuidadSeguraFoco = false;
            session.model.continuidadPendiente = host.doc133ContinuidadPendiente&&host.doc133ContinuidadPendiente.loteId===session.model.loteId?host.doc133ContinuidadPendiente:null;
            session.model.avisoArbol = null;
            session.model.ultimaConsulta = null;
            function consultaCompleta() { if(host.getAttribute("data-diagnostico-persistente")==="1"){consultarDiagnosticos(session,null,false);} invalidarCoordinacion(session); session.model.coordinacion = null; session.model.ultimaConsulta = Date.now(); session.model.consultasCompletadas = (session.model.consultasCompletadas || 0) + 1; }
            session.consultaArchivos = null; session.model.resultados = null; session.model.raices = null;
            return session.api.invocar("ConsultarLote", {loteId:session.model.loteId}).then(function (state) {
                if (active !== session) { return; }
                if (!state || state.loteId !== session.model.loteId || !validId(state.nivelRef) || !Array.isArray(state.accionesPermitidas) || (session.model.contexto && state.nivelRef !== session.model.contexto.nivelRef)) { throw new Error("RESPUESTA_INVALIDA"); }
                session.model.estado = state; session.model.contexto = {nivelRef:state.nivelRef, rutaCanonica:state.rutaCanonica};
                host.doc111UltimoLote = {loteId:state.loteId}; save();
                session.model.tamanoResultados = Math.min(25, state.maximoTamanoPagina || 1);
                var request = solicitudPagina(session, "ARCHIVOS", page);
                return session.api.invocar("ConsultarRecursosLote", request).then(function (result) {
                    if (active === session && result && result.loteId === session.model.loteId && Array.isArray(result.elementos)) { session.consultaArchivos = request; }
                    return result;
                });
            }).then(function (result) {
                if (active !== session || !result) { return; }
                if (result.loteId !== session.model.loteId || !Array.isArray(result.elementos)) { throw new Error("RESPUESTA_INVALIDA"); }
                session.model.resultados = result; session.model.raices = null;
                if (session.model.estado.accionesPermitidas.indexOf("CONSULTAR_RAICES") === -1) { session.model.mutacionIncierta = false; consultaCompleta(); return; }
                return session.api.invocar("ConsultarRecursosLote", solicitudPagina(session, "RAICES", session.model.paginaRaicesResultado)).then(function (roots) {
                    if (active !== session) { return; }
                    if (!roots || roots.loteId !== session.model.loteId || roots.tipo !== "RAICES" || !Array.isArray(roots.elementos)) { throw new Error("RESPUESTA_INVALIDA"); }
                    session.model.raices = roots; session.model.mutacionIncierta = false; consultaCompleta();
                    session.model.avisoArbol = null;
                    if (typeof deps.Doc111ActualizarRama === "function") {
                        var confirmedRoots = roots.elementos.filter(function (root) { return root && !root.tieneIntentoActivo && ["EXPEDIENTE_CONFIRMADO", "COMPLETADA", "PARCIAL"].indexOf(root.estado) !== -1 && validId(root.expedienteId) && validId(root.relacionNivelId) && typeof root.codigoExpediente === "string" && root.codigoExpediente.trim(); });
                        if (confirmedRoots.length) {
                            try { if (deps.Doc111ActualizarRama({nivelRef:session.model.contexto.nivelRef, referenciaContexto:session.scope}, confirmedRoots) !== true) { session.model.avisoArbol = "El expediente está confirmado, pero no se pudo mostrar en el árbol. Localiza el destino original y pulsa Actualizar estado; no repitas la importación."; } }
                            catch (_) { session.model.avisoArbol = "El expediente está confirmado, pero no se pudo mostrar en el árbol. Localiza el destino original y pulsa Actualizar estado; no repitas la importación."; }
                        }
                    }
                });
            }).then(function(){return consultarResultadoRecepcion(session);}).then(function(){return consultarResultadoValores(session);}).then(function(){return consultarResultadoDocumento(session);});
        }
        function consultarConfirmacionEnSesion(session,planId) {
            return session.api.invocar("ConsultarConfirmacionLote",{planId:planId}).then(function(value){
                if(active!==session){return;}
                var result=normalizarDecisionConfirmacion(value,planId),model=session.model;
                if(model.contexto && model.contexto.nivelRef!==result.nivelRef){throw new Error("RESPUESTA_INVALIDA");}
                model.decisionConfirmacion=result;
                if(result.confirmada){return aplicarConfirmacionConsultada(session,result);}
                host.doc111ConfirmacionPendiente={planId:planId};save();sync();
                model.mensaje=result.accionDisponible==="REINTENTAR_CONFIRMACION"?"El servidor permite confirmar otra vez la misma revisión. No prepares otro plan: la decisión requiere tu confirmación y no enviará PDF.":result.accionDisponible==="PREPARAR_REVISION"?"La revisión venció sin lote y requiere otra revisión. Conserva los datos anteriores; selecciona de nuevo los originales.":"Todavía no hay una decisión concluyente. Consulta de nuevo o solicita diagnóstico; esta consulta no autoriza preparar otro lote.";
            });
        }
        function aplicarConfirmacionConsultada(session,result) {
            var model=session.model;
            host.doc111UltimoLote={loteId:result.loteId};host.doc111ConfirmacionPendiente=null;host.doc120PreparacionPendiente=null;save();sync();
            model.decisionConfirmacion=null;model.confirmacionIncierta=false;model.planPendienteId=null;model.loteId=result.loteId;model.consulta=true;model.etapa=3;session.loteOriginal=null;
            return consultar(session,1).then(function(){if(active===session){model.mensaje="Lote "+result.loteId+" recuperado de la misma revisión. La consulta no envió archivos, creó expedientes ni almacenó documentos. Decide la continuidad desde sus acciones.";}});
        }
        function consultarResultadoRecepcion(session) {
            var model=session.model,ref=receiptReferences.leer();
            if(active!==session || !ref || ref.loteId!==model.loteId || !model.estado || model.estado.recuperacionRecepcionVersion!==1){return Promise.resolve();}
            model.recepcionPendiente=ref;
            return session.api.invocar("ConsultarResultadoRecuperacionRecepcion",ref).then(function(value){
                if(active!==session){return;}
                if(!value || value.loteId!==ref.loteId || value.archivoId!==ref.archivoId || value.claveOperacion!==ref.claveOperacion){throw new Error("RESPUESTA_INVALIDA");}
                if(value.estado==="SIN_RESULTADO_CONFIRMADO" && value.resultado==null){
                    model.mensaje="La recuperación del archivo "+ref.archivoId+" sigue sin resultado confirmado. Consulta de nuevo o solicita diagnóstico; no se repetirá ni se reenviará el PDF automáticamente.";return;
                }
                if(value.estado!=="REGISTRADO"){throw new Error("RESPUESTA_INVALIDA");}
                var result=validarResultadoRecepcion(value.resultado,ref),row=archivoConocido(session,ref.archivoId);
                if(result.revisionLote>model.estado.revision || row && result.revisionArchivo>row.revision){throw new Error("RESPUESTA_INVALIDA");}
                receiptReferences.guardar(null);model.recepcionPendiente=null;model.mutacionIncierta=!!valuesReferences.leer()||!!documentReferences.leer();
                model.mensaje=result.accion==="VERIFICAR"?"Recepción confirmada sin reenviar el PDF. El almacenamiento documental requiere su acción correspondiente.":"Intento cerrado sin efectos documentales. Se conserva la evidencia privada. Revisa la recepción para vincular el original y decidir un nuevo envío.";
            });
        }
        function consultarResultadoDocumento(session){
            var model=session.model,ref=documentReferences.leer();if(active!==session||!ref||ref.loteId!==model.loteId||!model.estado){return Promise.resolve();}model.documentoPendiente=ref;
            var request={loteId:ref.loteId,intentoId:ref.intentoId,revisionLoteEsperada:ref.revisionLote,revisionArchivoEsperada:ref.revisionArchivo};
            return session.api.invocar('ConsultarRecuperacionDocumentoV2',request).then(function(r){
                if(active!==session){return;}if(!r||r.archivoId!==ref.archivoId){throw new Error('RESPUESTA_INVALIDA');}
                if(r.motivo!=='DOCUMENTO_YA_CONFIRMADO'&&r.motivo!=='INTENTO_CERRADO'){model.mensaje='La recuperación documental no tiene un resultado confirmado. Conserva lote, archivo e intento y consulta de nuevo; no se repetirá automáticamente.';return;}
                documentReferences.guardar(null);model.documentoPendiente=null;model.mutacionIncierta=!!receiptReferences.leer()||!!valuesReferences.leer();
                if(model.ultimaOperacion&&model.ultimaOperacion.intentoId===ref.intentoId){model.ultimaOperacion.estado='CONFIRMADA';model.ultimaOperacion.codigo=r.motivo==='DOCUMENTO_YA_CONFIRMADO'?'DOCUMENTO_CONFIRMADO':'EJECUCION_CERRADA_SIN_INVOCACION';}
                model.mensaje=r.motivo==='DOCUMENTO_YA_CONFIRMADO'?'El diario confirma el documento existente. La consulta no volvió a escribir el PDF ni repitió la importación.':'El intento quedó cerrado sin invocar el guardado. El archivo no se declara almacenado.';
            });
        }
        function consultarResultadoValores(session){
            var model=session.model,ref=valuesReferences.leer();if(active!==session||!ref||ref.loteId!==model.loteId||!model.estado||model.estado.reevaluacionValoresVersion!==1){return Promise.resolve();}
            model.reevaluacionPendiente=ref;
            return session.api.invocar('ConsultarResultadoReevaluacionValoresArchivo',ref).then(function(v){
                if(active!==session){return;}if(!v||v.loteId!==ref.loteId||v.archivoId!==ref.archivoId||v.claveOperacion!==ref.claveOperacion){throw new Error('RESPUESTA_INVALIDA');}
                if(v.estado==='SIN_RESULTADO_CONFIRMADO'&&v.resultado==null){model.mensaje='La reevaluación del archivo '+ref.archivoId+' no tiene resultado confirmado. Consulta de nuevo o solicita diagnóstico; la operación no se repetirá automáticamente.';return;}
                if(v.estado!=='REGISTRADO'){throw new Error('RESPUESTA_INVALIDA');}
                var result=validarResultadoReevaluacionValores(v.resultado,ref),row=archivoConocido(session,ref.archivoId);if(result.revisionLote>model.estado.revision||row&&result.revisionArchivo>row.revision){throw new Error('RESPUESTA_INVALIDA');}
                valuesReferences.guardar(null);model.reevaluacionPendiente=null;model.mutacionIncierta=!!receiptReferences.leer()||!!documentReferences.leer();model.mensaje=mensajeResultadoValores(result);
            });
        }
        function consultarCapacidadRecepcion(session,row) {
            var model=session.model,lot=model.loteId;
            return session.api.invocar("ConsultarRecuperacionRecepcion",{loteId:lot,archivoId:row.recursoId}).then(function(value){
                if(active!==session || model.loteId!==lot){return;}
                var current=archivoConocido(session,row.recursoId),result=normalizarRecuperacionRecepcion(value,model,current);
                model.recuperacionRecepcion=model.recuperacionRecepcion||Object.create(null);model.recuperacionRecepcion[row.recursoId]=result;
                model.mensaje=result.mensaje;model.recepcionFoco=true;
            });
        }
        function originalCoordinado(session, model, file, roots) {
            if(session.origenesExcluidos && session.origenesExcluidos[file.recursoId]){return null;}
            var original = session.reselected[file.recursoId];
            if (original) { return validarReseleccion(file, original); }
            if (model.consulta || session.loteOriginal !== model.loteId) { return null; }
            original = session.inventory.obtenerFile(file.idCliente);
            if (!original) { return null; }
            var item = session.inventory.manifiesto().archivos.filter(function (entry) { return entry.idCliente === file.idCliente; })[0], parent = roots.filter(function (r) { return r.recursoId === file.raizId; })[0];
            if (!item || !parent || item.raizIdCliente !== parent.idCliente || item.rutaRelativa !== file.rutaRelativa) { throw new Error("CONTENIDO_DISTINTO"); }
            return validarReseleccion(file,original);
        }
        function proyectarCoordinacion(session, model, snapshot) {
            var state = snapshot.estado, size = Math.min(25,state.maximoTamanoPagina || 1);
            function project(type, rows, filters, page) {
                var selected = rows.filter(function (row) { return Object.keys(filters || {}).every(function (key) { return !filters[key] || row[key] === filters[key]; }); });
                return {loteId:state.loteId,tipo:type,pagina:page,tamanoPagina:size,revisionLectura:state.revision,totalOriginal:rows.length,totalFiltrado:selected.length,puedeHaberMas:page*size<selected.length,elementos:selected.slice((page-1)*size,page*size)};
            }
            model.estado = state; model.tamanoResultados = size; model.expedientesConfirmados = snapshot.raices.filter(function(r){return validId(r.expedienteId)&&validId(r.relacionNivelId);});
            model.resultados = project("ARCHIVOS",snapshot.archivos,model.filtrosArchivos,model.resultados ? model.resultados.pagina : 1);
            model.raices = project("RAICES",snapshot.raices,model.filtrosRaices,model.paginaRaicesResultado || 1);
            session.consultaArchivos = solicitudPagina(session,"ARCHIVOS",model.resultados.pagina);
            model.avisoArbol = null;
            if (typeof deps.Doc111ActualizarRama === "function") {
                var confirmed = snapshot.raices.filter(function (r) { return !r.tieneIntentoActivo && validId(r.expedienteId) && validId(r.relacionNivelId) && typeof r.codigoExpediente === "string" && ["EXPEDIENTE_CONFIRMADO","COMPLETADA","PARCIAL"].indexOf(r.estado) !== -1; });
                if (confirmed.length) { try { if (deps.Doc111ActualizarRama({nivelRef:model.contexto.nivelRef,referenciaContexto:session.scope},confirmed) !== true) { model.avisoArbol = "El expediente está confirmado, pero no se pudo mostrar en el árbol. Consulta el destino original sin repetir la importación."; } } catch (_) { model.avisoArbol = "El expediente está confirmado, pero no se pudo mostrar en el árbol. Consulta el destino original sin repetir la importación."; } }
            }
            model.ultimaConsulta = Date.now(); model.consultasCompletadas = (model.consultasCompletadas || 0) + 1;
        }
        function coordinacion(session) {
            if (session.coordinator) { return session.coordinator; }
            var model = session.model, lot = model.loteId, level = model.contexto && model.contexto.nivelRef;
            function live() { return active === session && session.model === model && model.loteId === lot && (!level || model.contexto && model.contexto.nivelRef === level) && !destroyed; }
            function fail(code) { var error = new Error(code); error.codigo = code; return error; }
            function renderAvance(immediate){
                var frame=deps.requestAnimationFrame||env.requestAnimationFrame,cancel=deps.cancelAnimationFrame||env.cancelAnimationFrame;
                if(immediate===true||!model.coordinacion||!model.coordinacion.activa||!frame){if(session.coordinacionFrame!=null&&cancel){cancel.call(env,session.coordinacionFrame);}session.coordinacionFrame=null;refresh(session);return;}
                if(session.coordinacionFrame==null){session.coordinacionFrame=frame.call(env,function(){session.coordinacionFrame=null;if(live()){refresh(session);}});}
            }

            function readAll(consume,limits) {
                function read(operation,request) { if (!live()) { return Promise.reject(fail("SOLICITUD_CANCELADA")); } consume(); return session.api.invocar(operation,request); }
                var snapshot;
                return read("ConsultarLote",{loteId:lot}).then(function (state) {
                    if (!live() || !state || state.loteId !== lot || !validId(state.nivelRef) || level && state.nivelRef !== level || !revision(state.revision) || !Array.isArray(state.accionesPermitidas) || state.accionesPermitidas.indexOf("CONSULTAR_RAICES") === -1 || !Number.isInteger(state.maximoTamanoPagina) || state.maximoTamanoPagina<1 || !Number.isInteger(state.totalRaices) || !Number.isInteger(state.totalArchivos) || state.totalRaices+state.totalArchivos>limits.resources) { throw fail("RESPUESTA_INVALIDA"); }
                    snapshot = {estado:state,raices:[],archivos:[]};
                    function pages(type,expected,target,page) {
                        if (page>limits.pages) { throw fail("COORDINACION_LIMITE"); }
                        var size=Math.min(25,state.maximoTamanoPagina);
                        return read("ConsultarRecursosLote",{loteId:lot,tipo:type,pagina:page,tamanoPagina:size}).then(function (result) {
                            if (!live() || !result || result.loteId!==lot || result.tipo!==type || result.pagina!==page || result.tamanoPagina!==size || result.revisionLectura!==state.revision || result.totalOriginal!==expected || result.totalFiltrado!==expected || !Array.isArray(result.elementos) || result.elementos.length!==Math.min(size,Math.max(0,expected-(page-1)*size)) || result.puedeHaberMas!==((page-1)*size+result.elementos.length<expected)) { throw fail("CONFLICTO_REVISION"); }
                            Array.prototype.push.apply(target,result.elementos);
                            return result.puedeHaberMas ? pages(type,expected,target,page+1) : null;
                        });
                    }
                    return pages("RAICES",state.totalRaices,snapshot.raices,1).then(function () { return pages("ARCHIVOS",state.totalArchivos,snapshot.archivos,1); });
                }).then(function () { return read("ConsultarLote",{loteId:lot}); }).then(function (last) {
                    var first=snapshot.estado;
                    if (!live() || !last || last.loteId!==lot || last.nivelRef!==first.nivelRef || last.revision!==first.revision || last.versionId!==first.versionId || last.perfilId!==first.perfilId || last.estado!==first.estado || last.totalRaices!==first.totalRaices || last.totalArchivos!==first.totalArchivos || last.detencionSolicitada!==first.detencionSolicitada || last.hayIntentosActivos!==first.hayIntentosActivos || last.hayIncertidumbre!==first.hayIncertidumbre) { throw fail("CONFLICTO_REVISION"); }
                    return snapshot;
                });
            }
            function readFocal(consume,limits,op,previous) {
                if(!segmentado || ["1","2"].indexOf(host.getAttribute("data-consulta-focal"))===-1 || !op || !previous){return readAll(consume,limits);}
                if(!live()){return Promise.reject(fail("SOLICITUD_CANCELADA"));}consume();
                var version=host.getAttribute("data-consulta-focal")==="2"?2:1;
                return session.api.invocar("ConsultarRecursoLote",{loteId:lot,tipo:op.tipo,recursoId:op.row.recursoId,versionLectura:version}).then(function(value){
                    if(!live() || !value || value.tipo!==op.tipo || !value.recurso || value.recurso.recursoId!==op.row.recursoId || !value.estado || value.estado.loteId!==lot || value.estado.revision<previous.estado.revision || version===1&&!/^[a-f0-9]{64}$/.test(value.huellaRecursos||"")){throw fail("RESPUESTA_INVALIDA");}
                    var next={estado:value.estado,raices:previous.raices.slice(),archivos:previous.archivos.slice(),progreso:value.progreso};
                    function replace(rows,row,file){
                        if(!row || !validId(row.recursoId) || !Number.isInteger(row.revision) || row.revision<=0 || row.revision>4294967295 || typeof row.tieneIntentoActivo!=='boolean' || file&&typeof row.valoresEfectivosFijados!=='boolean'){throw fail('RESPUESTA_INVALIDA');}
                        var index=rows.findIndex(function(old){return old.recursoId===row.recursoId;});if(index<0 || row.idCliente!==rows[index].idCliente || row.revision<rows[index].revision || file&&row.raizId!==rows[index].raizId){throw fail("CONFLICTO_REVISION");}rows[index]=row;
                    }
                    if(op.tipo==='RAICES'){if(value.padre){throw fail('RESPUESTA_INVALIDA');}replace(next.raices,value.recurso,false);}
                    else{if(!value.padre || value.padre.recursoId!==value.recurso.raizId){throw fail('RESPUESTA_INVALIDA');}replace(next.archivos,value.recurso,true);replace(next.raices,value.padre,false);}
                    if(version===2){
                        if(value.versionLectura!==2 || value.huellaRecursos!=null || value.progreso!=null){throw fail('RESPUESTA_INVALIDA');}
                        var observed=value.recurso,known=previous[op.tipo==='RAICES'?'raices':'archivos'].filter(function(r){return r.recursoId===op.row.recursoId;})[0];
                        ['expedienteId','relacionNivelId','documentoId','inventarioId','gabineteId'].forEach(function(k){if(known[k]!=null && observed[k]!==known[k]){throw fail('RESULTADO_PENDIENTE_LECTURA');}});
                        if(known.valoresEfectivosFijados===true && observed.valoresEfectivosFijados!==true){throw fail('RESULTADO_PENDIENTE_LECTURA');}
                        next.focalValidado=2;next.anterior=previous;return next;
                    }
                    return segmentado.huellaRecursos(next,deps.crypto || env.crypto).then(function(hash){
                        if(!live()){throw fail('SOLICITUD_CANCELADA');}if(hash!==value.huellaRecursos){throw fail('CONFLICTO_REVISION');}
                        var progress=value.progreso;
                        if(!progress || ['recibidos','expedientes','datos','guardados','pendientesRecepcion','incidencias'].some(function(key){return !Number.isInteger(progress[key])||progress[key]<0||progress[key]>(key==='expedientes'?next.raices.length:next.archivos.length);}) || !/^(0|[1-9][0-9]*)$/.test(progress.bytesRecibidos||'')){throw fail('RESPUESTA_INVALIDA');}
                        return next;
                    });
                });
            }
            function acreditarSiguientePendiente(snapshot,consume,selection){
                var state=snapshot.estado;delete snapshot.continuidadSegura;
                if(state.procesamientoIndependiente!==true||state.escritorVivo!==false||state.detencionSolicitada||!state.hayIncertidumbre||state.accionesPermitidas.indexOf('SOLICITAR_AVANCE')===-1||state.accionesPermitidas.indexOf('CONSULTAR_CONTINUIDAD_SEGURA')===-1){return Promise.resolve(snapshot);}
                var parents=Object.create(null),excluded=Object.create(null);snapshot.raices.forEach(function(r){parents[r.recursoId]=r;});
                ((selection&&selection.excluidos)||[]).forEach(function(id){excluded[id]=true;});
                var candidates=snapshot.archivos.filter(function(f){var r=parents[f.raizId];return !excluded[f.recursoId]&&f.estado==='NO_INICIADO'&&f.estadoRecepcion==='RECIBIDO'&&!f.tieneIntentoActivo&&r&&!r.tieneIntentoActivo&&validId(r.expedienteId)&&validId(r.relacionNivelId)&&['EXPEDIENTE_CONFIRMADO','PARCIAL','INCIERTO'].indexOf(r.estado)!==-1;});
                function next(index){
                    if(!live()){return Promise.reject(fail('SOLICITUD_CANCELADA'));}if(index>=candidates.length){return Promise.resolve(snapshot);}
                    var row=candidates[index],parent=parents[row.raizId];consume();
                    return session.api.invocar('ConsultarContinuidadSegura',{loteId:lot,revisionEsperada:state.revision,pagina:1,tamanoPagina:25,archivoId:row.recursoId}).then(function(cap){
                        if(!live()){throw fail('SOLICITUD_CANCELADA');}
                        if(!cap||cap.loteId!==lot||cap.revisionLote!==state.revision||cap.estado!==state.estado||cap.detencionSolicitada!==state.detencionSolicitada||cap.pagina!==1||cap.tamanoPagina!==25||cap.hayMas||!Array.isArray(cap.recursos)||cap.recursos.length>1||!Number.isFinite(Date.parse(cap.caducaUtc))||Date.parse(cap.caducaUtc)<=Date.now()){throw fail('CONFLICTO_REVISION');}
                        if(!cap.recursos.length){return snapshot;}
                        var certified=cap.recursos[0];if(certified.archivoId!==row.recursoId||certified.raizId!==row.raizId||certified.revisionArchivo!==row.revision||certified.revisionRaiz!==parent.revision){throw fail('CONFLICTO_REVISION');}
                        if(certified.elegible){snapshot.continuidadSegura=cap;return snapshot;}return next(index+1);
                    });
                }
                return next(0);
            }
            session.coordinator = crearCoordinacion({vigente:live,leer:function(consume,limits,op,previous,selection){return readFocal(consume,limits,op,previous).then(function(snapshot){return acreditarSiguientePendiente(snapshot,consume,selection);});},
                original:function (row) { return originalCoordinado(session,model,row,session.lecturaCoordinada.raices); },
                ceder:function () { return new Promise(function (resolve) { (deps.setTimeout || env.setTimeout)(resolve,0); }); },
                cambiar:function (value,snapshot) {
                    if (!live()) { return; } model.coordinacion=value; model.busy=value.activa || value.consultandoResultado;
                    if(!model.mutacionIncierta&&value.estado==='running'&&!value.actual){model.tipoMensaje=null;model.mensaje='Consultando el lote '+lot+' para continuar. Todavía no se ha iniciado la siguiente operación.';}
                    if(!model.mutacionIncierta&&value.estado==='pausing'){model.tipoMensaje=null;model.mensaje='Pausa solicitada. Se espera la respuesta de la operación actual; no se iniciará la siguiente.';}
                    if(value.decision && value.decision.certeza==='NO_INICIADO'){
                        model.originalLocalPendiente=value.decision.local?Object.assign({loteId:lot},value.decision):null;
                        model.mutacionIncierta=false;model.detalleErrorOperacion=null;
                        if(model.ultimaOperacion){model.ultimaOperacion.estado='NO_INICIADO';}
                    }
                    if (snapshot) { session.lecturaCoordinada=snapshot; model.contexto={nivelRef:snapshot.estado.nivelRef,rutaCanonica:snapshot.estado.rutaCanonica}; host.doc111UltimoLote={loteId:lot}; save(); proyectarCoordinacion(session,model,snapshot); }
                    if(snapshot && value.estado==='blocked' && model.detalleErrorOperacion && model.ultimaOperacion && model.ultimaOperacion.fase==='ALMACENAR'){
                        var observed=snapshot.archivos.filter(function(row){return row.recursoId===model.ultimaOperacion.recursoId;})[0];
                        var stored=observed && !observed.tieneIntentoActivo && validId(observed.documentoId) && ['ALMACENADO','COMPLETADO'].indexOf(observed.estado)!==-1?observed:null;
                        if(stored){model.detalleErrorOperacion.titulo='Documento guardado; importación en pausa';model.detalleErrorOperacion.certeza='La consulta confirmó que este documento quedó guardado. Su resultado se conserva.';model.detalleErrorOperacion.siguiente='Pulsa «Consultar resultado» para actualizar las acciones disponibles y continuar con los demás archivos. Este documento no debe guardarse de nuevo.';model.mensaje='La consulta confirmó el guardado de «'+stored.nombre+'». La importación permanece en pausa en el mismo lote; consulta el resultado para continuar con los demás archivos.';model.tipoMensaje='AVISO';}
                        else if(observed && observed.tieneIntentoActivo){model.detalleErrorOperacion.estadoConsultado='Intento activo; guardado todavía sin confirmar';if(validId(observed.intentoActivoId)){model.detalleErrorOperacion.intentoId=observed.intentoActivoId;}}
                    }
                    if (value.estado==='needs-original') { model.mensaje="Falta el original del archivo pendiente. Vincúlalo y pulsa Continuar importación; los resultados confirmados se conservan."; model.tipoMensaje="AVISO"; }
                    if (value.estado==='paused' && value.excluidos) {model.tipoMensaje='AVISO';model.mensaje=value.guardados+' de '+value.totalArchivos+' documentos guardados. '+value.pendientes+' pendientes; '+value.excluidos+' apartados solo durante esta ejecución. Puedes revisar y continuar el mismo lote.';}
                    else if (value.estado==='paused' && !model.mutacionIncierta) { model.mensaje=value.enumeracionCompleta&&value.pendientes===0&&value.guardados===value.totalArchivos?'Documentos guardados. El cierre del lote sigue pendiente de verificación.':"Importación en pausa. La siguiente operación requiere Continuar importación."; }
                    if (value.completo) { model.mensaje="Importación completada. Revisa los expedientes y documentos confirmados o cierra el asistente."; model.tipoMensaje="EXITO"; }
                    renderAvance(value.estado==='pausing'||value.estado==='running'&&!value.actual);
                },
                ejecutar:function (op,snapshot) {
                    model.faseSolicitud=op.fase; model.tipoMensaje=null;model.transferencia=null;
                    model.detalleErrorOperacion=null;
                    model.ultimaOperacion={loteId:lot,tipo:op.tipo,recursoId:op.row.recursoId,nombre:op.row.nombre,rutaRelativa:op.row.rutaRelativa,fase:op.fase,estado:"SOLICITANDO"};
                    model.mensaje={RECEPCION:"Enviando PDF",CREAR_EXPEDIENTE:"Creando expediente",MATERIALIZAR_VALORES:"Preparando datos",ALMACENAR:"Guardando documento"}[op.fase]+": "+op.row.nombre+". Espera la confirmación de esta fase."; renderAvance();
                    if(op.fase==='RECEPCION'){
                        var original=originalCoordinado(session,model,op.row,snapshot.raices);
                        if(!original){return Promise.reject(fail('ORIGINAL_REQUERIDO'));}
                        return session.api.enviarCola([{file:original,solicitud:{loteId:lot,archivoId:op.row.recursoId,claveIntento:key()}}],function(item,progress){if(live()){model.transferencia={enviados:progress.enviados,total:progress.total};if(progress.total>0&&progress.enviados>=progress.total){model.mensaje='Archivo enviado: '+op.row.nombre+'. Esperando confirmación del servidor; todavía no se confirma su recepción.';}renderAvance();}}).then(function(receipts){return receipts[0];});
                    }
                    return session.api.invocar('AvanzarLote',{loteId:lot,recursoId:op.row.recursoId,fase:op.fase,revisionEsperada:op.row.revision,claveOperacion:key()});
                },
                confirmar:function(op,result){if(!live()){return;}model.mutacionIncierta=false;model.ultimaOperacion.estado='CONFIRMADA';model.ultimaOperacion.resultadoConfirmado={};['intentoId','expedienteId','relacionNivelId','documentoId','inventarioId','gabineteId'].forEach(function(field){if(validId(String(result[field]))){model.ultimaOperacion.resultadoConfirmado[field]=String(result[field]);}});},
                fallar:function(error,op,confirmed){
                    if(!live()){return;}model.mutacionIncierta=!!op;model.tipoMensaje='ERROR';
                    if(op&&model.ultimaOperacion){model.ultimaOperacion.estado=confirmed?'CONFIRMADA':'SIN_CONFIRMAR';model.ultimaOperacion.codigo=/^[A-Z][A-Z0-9_]{0,63}$/.test(error.codigo||'')?error.codigo:'RESPUESTA_NO_CONFIRMADA';model.ultimaOperacion.intentoId=error.intentoId||op.row.intentoActivoId||null;}
                    model.detalleErrorOperacion=session.api.detalleOperacion?session.api.detalleOperacion(error,session.coordinator.estado().actual):null;
                    model.mensaje=message(error);
                    if(model.detalleErrorOperacion){var detail=model.detalleErrorOperacion;model.mensaje+=' '+(op.tipo==='RAICES'?'Carpeta':'Archivo')+': «'+detail.nombre+'»'+(detail.posicion?' ('+detail.posicion+' de '+detail.total+')':'')+'. Referencia '+detail.id+'.';}
                    renderAvance();
                },
                falloConsulta:function(error){
                    if(!live()){return;}
                    if(['ACCESO_DENEGADO','SESION_REQUERIDA','SOLICITUD_NO_VERIFICADA'].indexOf(error.codigo)!==-1){model.detalleErrorOperacion=null;model.mensaje=message(error);}
                    else if(model.detalleErrorOperacion){model.detalleErrorOperacion.consultaPosterior='La consulta posterior también falló. '+session.api.describirError(error,{fase:'CONSULTA'});}
                    renderAvance();
                }
            });
            session.coordinator.consultarInventario=function(){var count=0;return readAll(function(){if(++count>session.coordinator.limites.reads){throw fail('COORDINACION_LIMITE');}},session.coordinator.limites).then(function(snapshot){if(!live()){throw fail('SOLICITUD_CANCELADA');}session.lecturaCoordinada=snapshot;return snapshot;});};
            return session.coordinator;
        }
        function invalidarCoordinacion(session) {if(session.coordinacionFrame!=null){var cancel=deps.cancelAnimationFrame||env.cancelAnimationFrame;if(cancel){cancel.call(env,session.coordinacionFrame);}session.coordinacionFrame=null;} if(session.coordinator){session.coordinator.destruir();session.coordinator=null;}session.lecturaCoordinada=null;session.model.busy=false;if(session.model.coordinacion){session.model.coordinacion.activa=false;session.model.coordinacion.estado='paused';session.model.coordinacion.actual=null;session.model.coordinacion.enumeracionCompleta=false;} }
        function archivoConocido(session, resourceId) {
            var model=session.model, snapshot=session.lecturaCoordinada;
            var rows=snapshot&&snapshot.estado.loteId===model.loteId?snapshot.archivos:model.resultados&&model.resultados.elementos||[];
            return rows.filter(function(row){return row.recursoId===resourceId;})[0];
        }
        function iniciarCoordinacion(session) { if(active!==session||!session.model.loteId||session.model.confirmacionIncierta||session.model.transicionPendiente){return Promise.resolve();}return coordinacion(session).iniciar(); }

        function transicionar(session, name, value, finish) {
            if (active !== session || session.model.transicionPendiente) { return Promise.resolve(false); }
            var model = session.model, intent = {accion:name}; model.transicionPendiente = intent;
            refresh(session);
            var waits = [];
            if (session.coordinator) { waits.push(session.coordinator.pausar()); }
            if (session.preparacionSegmentada) { waits.push(session.preparacionSegmentada.pausar()); }
            if (session.envioActual && session.envioActual.pausar) { waits.push(session.envioActual.pausar()); }
            if (session.trabajoActual) { waits.push(session.trabajoActual); }
            // run/coordinator preserve the public failure and uncertainty. A
            // rejected request is settled too; it must not strand the intent.
            return Promise.all(waits.map(function (wait) { return Promise.resolve(wait).then(function () {}, function () {}); })).then(function () {
                if (active !== session || session.model !== model || model.transicionPendiente !== intent) { return false; }
                model.transicionPendiente = null; refresh(session);
                return finish ? finish() : action(session, name, value);
            });
        }

        function cerrar(force) {
            var session = active;
            if (!force && session) {
                if (session.solicitudCierre || session.model.transicionPendiente) { return Promise.resolve(false); }
                var current=session.model,preparation=session.importacionGuardada?session.importacionGuardada.model:current,info=null,inventory=session.inventory.manifiesto();
                if(session.confirming||preparation.confirmacionIncierta){info={tipo:'CONFIRMACION',planId:session.confirming&&session.confirming.planId||host.doc111ConfirmacionPendiente&&host.doc111ConfirmacionPendiente.planId,activa:!!session.trabajoActual};}
                else if(current.loteId&&(!current.estado||current.estado.estado!=='COMPLETADO')){info={tipo:'LOTE',loteId:current.loteId,activa:politicaControles(current).ejecutando||!!session.trabajoActual};}
                else if(preparation.loteId&&(!preparation.estado||preparation.estado.estado!=='COMPLETADO')){info={tipo:'LOTE',loteId:preparation.loteId,vistaGuardada:preparation!==current,activa:politicaControles(current).ejecutando||!!session.trabajoActual};}
                else if(!preparation.loteId&&inventory.archivos.length){info={tipo:'PREPARACION',archivos:inventory.archivos.length,vistaGuardada:preparation!==current,preparacionId:preparation.progresoPreparacion&&preparation.progresoPreparacion.preparacionId,planId:preparation.plan&&preparation.plan.planId,activa:current===preparation&&!!session.trabajoActual};}
                if(info&&info.tipo==='LOTE'&&preparation!==current){
                    if(!preparation.loteId&&inventory.archivos.length){info.archivosRevisionGuardada=inventory.archivos.length;}
                    else if(preparation.loteId&&preparation.loteId!==info.loteId&&(!preparation.estado||preparation.estado.estado!=='COMPLETADO')){info.loteGuardado=preparation.loteId;}
                }
                if (info) {
                    var request = session.view.confirmarCierre(info);
                    session.solicitudCierre = request;
                    return request.then(function (accepted) {
                        if (active !== session || session.solicitudCierre !== request) { return false; }
                        session.solicitudCierre = null;
                        return accepted ? aplicarCierre(session) : false;
                    });
                }
                return aplicarCierre(session);
            }
            return cerrarAhora(force);
        }
        function aplicarCierre(session) {
            if (active === session) {
                var policy = politicaControles(session.model), state = session.coordinator && session.coordinator.estado();
                if (!policy.puedeCerrar) { return Promise.resolve(false); }
                if (session.trabajoActual || policy.ejecutando || state && state.estado === "awaiting-decision") {
                    return transicionar(session, "cerrar", null, function () { return cerrarAhora(false); });
                }
            }
            return active === session ? cerrarAhora(false) : false;
        }
        function cerrarAhora(force) {
            var session = active; if (!session) { return; }
            if (session.confirming) { host.doc111ConfirmacionPendiente = session.confirming; }
            if (!force && session.model.mutacionIncierta && session.model.loteId) {
                errorApertura = "El lote " + session.model.loteId + " conserva un resultado pendiente de comprobar. Usa Consultar importación antes de continuar; cerrar no confirma ni revierte la operación.";
            }
            if(session.preparacionSegmentada){session.preparacionSegmentada.destruir();}
            invalidarCoordinacion(session); save(); active = null; opening = false; session.api.cerrar(); session.picker.destruir(); session.unsubscribe(); session.operation.destruir(); session.view.destruir();
            session.urls.forEach(function (url) { deps.URL.revokeObjectURL(url); }); session.timers.forEach(function (id) { deps.clearTimeout(id); }); sync();
            if (!force && session.returnFocus && session.returnFocus.isConnected && typeof session.returnFocus.focus === "function") { session.returnFocus.focus(); }
        }
        function consultarNombre(session, archivoId, clave) {
            var model=session.model,lot=model.loteId,previous=model.correccionNombre;
            return session.api.invocar('ConsultarCorreccionNombre',{loteId:lot,archivoId:archivoId,claveOperacion:clave || null}).then(function(data){
                if(active!==session || session.model!==model || model.loteId!==lot){return;}
                if(!data || data.loteId!==lot || data.archivoId!==archivoId || typeof data.nombreOriginal!=='string' || typeof data.nombreEfectivo!=='string' || !revision(data.revisionArchivo) || !revision(data.revisionLote) || !Number.isInteger(data.versionCorreccion) || data.versionCorreccion<0 || data.versionCorreccion>4294967293 || typeof data.elegible!=='boolean'){throw new Error('RESPUESTA_INVALIDA');}
                var uncertain=!!(previous && previous.archivoId===archivoId && previous.incierta), result=data.resultadoOperacion;
                if(result && (!clave || result.claveOperacion!==clave || typeof result.nombre!=='string' || !revision(result.revisionArchivo) || !revision(result.revisionLote) || !revision(result.versionCorreccion))){throw new Error('RESPUESTA_INVALIDA');}
                if(uncertain && result && previous.solicitud){
                    var expectedNombre=previous.solicitud;
                    if(result.nombre!==expectedNombre.nombrePropuesto || result.versionCorreccion!==expectedNombre.versionCorreccionEsperada+1 || result.revisionArchivo!==expectedNombre.revisionArchivoEsperada+1 || result.revisionLote!==expectedNombre.revisionLoteEsperada+1){throw new Error('RESPUESTA_INVALIDA');}
                }
                if(uncertain && result){uncertain=false;model.mutacionIncierta=false;}
                model.correccionNombre={loteId:lot,archivoId:archivoId,datos:data,nombre:data.nombreEfectivo,motivo:'',incierta:uncertain,solicitud:uncertain && previous.solicitud || null,puedeReenviar:uncertain && !result,focus:true};
                model.mensaje=uncertain?'No hay una confirmación de esta clave. Consulta de nuevo o reenvía explícitamente la misma corrección; no se enviará automáticamente.':result?'Corrección confirmada. El archivo conserva su contenido y su lote.':'Nombre consultado. Corregir no almacena ni reanuda la importación.';
            });
        }
        function enviarCorreccionNombre(session, request) {
            var model=session.model,entry=model.correccionNombre,lot=model.loteId;
            entry.solicitud=Object.assign({},request);entry.incierta=true;entry.puedeReenviar=false;model.mutacionIncierta=true;
            return session.api.invocar('CorregirNombreArchivo',request).then(function(result){
                if(active!==session || session.model!==model || model.loteId!==lot || model.correccionNombre!==entry){return;}
                if(!result || result.claveOperacion!==request.claveOperacion || result.nombre!==request.nombrePropuesto || result.versionCorreccion!==request.versionCorreccionEsperada+1 || result.revisionArchivo!==request.revisionArchivoEsperada+1 || result.revisionLote!==request.revisionLoteEsperada+1){var bad=new Error('RESPUESTA_INVALIDA');bad.resultadoIncierto=true;throw bad;}
                entry.incierta=false;entry.confirmada=true;model.mutacionIncierta=false;
                return consultar(session,model.resultados ? model.resultados.pagina : 1).then(function(){return consultarNombre(session,request.archivoId,request.claveOperacion);});
            }).catch(function(error){
                if(active===session && session.model===model && model.correccionNombre===entry){
                    entry.incierta=!entry.confirmada && !!error.resultadoIncierto;model.mutacionIncierta=entry.incierta;
                    if(entry.confirmada){entry.datos.elegible=false;entry.error='La corrección quedó confirmada; falta actualizar su estado. Usa Consultar resultado de corrección.';entry.focus=true;throw error;}
                    entry.error=entry.incierta?'El servidor no confirmó esta corrección. Consulta su resultado antes de continuar.':message(error);entry.focus=true;
                }
                throw error;
            });
        }
        function validarResultadoIndices(result,request) {
            return request && result && result.claveOperacion===request.claveOperacion && result.archivoId===request.archivoId && result.versionIndices===request.versionIndicesEsperada+1 && result.versionNombre===request.versionNombreEsperada+(request.nombrePropuesto===null?0:1) && result.revisionArchivo===request.revisionArchivoEsperada+1 && result.revisionLote===request.revisionLoteEsperada+1;
        }
        function consultarIndices(session,archivoId,clave) {
            var model=session.model,lot=model.loteId,previous=model.correccionIndices;
            return session.api.invocar('ConsultarCorreccionIndices',{loteId:lot,archivoId:archivoId,claveOperacion:clave||null}).then(function(data){
                if(active!==session || session.model!==model || model.loteId!==lot || model.correccionIndices!==previous){return;}
                var refs=Object.create(null),version=function(v){return Number.isInteger(v)&&v>=0&&v<=4294967293;};
                if(!data || data.loteId!==lot || data.archivoId!==archivoId || typeof data.nombreOriginal!=='string' || typeof data.nombreEfectivo!=='string' || !revision(data.revisionArchivo) || !revision(data.revisionLote) || !version(data.versionIndices) || !version(data.versionNombre) || typeof data.elegible!=='boolean' || !Array.isArray(data.campos) || data.campos.length>128 || data.campos.some(function(f){if(!f || !validId(f.destinoRef) || !/^[a-f0-9]{64}$/.test(f.capacidadHash||'') || refs[f.destinoRef] || typeof f.etiqueta!=='string' || f.tipo!=='TEXTO' || !Number.isInteger(f.longitudMaxima) || f.longitudMaxima<1 || f.longitudMaxima>4096 || typeof f.obligatorio!=='boolean' || typeof f.valorHistorico!=='string' || typeof f.valorEfectivo!=='string'){return true;}refs[f.destinoRef]=true;return false;})){throw new Error('RESPUESTA_INVALIDA');}
                var uncertain=!!(previous&&previous.archivoId===archivoId&&previous.incierta),result=data.resultadoOperacion;
                if(result && (!clave || result.claveOperacion!==clave || result.archivoId!==archivoId || !revision(result.versionIndices) || !version(result.versionNombre) || !revision(result.revisionArchivo) || !revision(result.revisionLote) || uncertain&&!validarResultadoIndices(result,previous.solicitud))){throw new Error('RESPUESTA_INVALIDA');}
                if(uncertain&&result){uncertain=false;model.mutacionIncierta=false;}
                var values=Object.create(null);data.campos.forEach(function(f){values[f.destinoRef]=f.valorEfectivo;});
                model.correccionIndices={loteId:lot,archivoId:archivoId,datos:data,valores:uncertain?previous.valores:values,nombre:uncertain?previous.nombre:'',motivo:uncertain?previous.motivo:'',incierta:uncertain,solicitud:uncertain?previous.solicitud:null,puedeReenviar:uncertain&&!result,focus:true};
                model.mensaje=uncertain?'La corrección sigue sin confirmarse. Consulta nuevamente o reenvía explícitamente la misma solicitud.':result?'Corrección de índices confirmada. El archivo conserva su contenido; el guardado requiere una acción posterior.':'Índices consultados. Revisa los valores propuestos antes de confirmar.';
            });
        }
        function enviarCorreccionIndices(session,request) {
            var model=session.model,entry=model.correccionIndices,lot=model.loteId;
            entry.solicitud=JSON.parse(JSON.stringify(request));entry.incierta=true;entry.puedeReenviar=false;entry.error=null;entry.errores=[];model.mutacionIncierta=true;
            return session.api.invocar('CorregirIndicesArchivo',request).then(function(result){
                if(active!==session || session.model!==model || model.loteId!==lot || model.correccionIndices!==entry){return;}
                if(!validarResultadoIndices(result,request)){var bad=new Error('RESPUESTA_INVALIDA');bad.resultadoIncierto=true;throw bad;}
                entry.incierta=false;entry.confirmada=true;model.mutacionIncierta=false;
                return consultar(session,model.resultados?model.resultados.pagina:1).then(function(){return consultarIndices(session,request.archivoId,request.claveOperacion);});
            }).catch(function(error){
                if(active===session && session.model===model && model.correccionIndices===entry){
                    entry.incierta=!entry.confirmada&&!!error.resultadoIncierto;model.mutacionIncierta=entry.incierta;entry.focus=true;
                    entry.error=entry.confirmada?'La corrección quedó confirmada; consulta su resultado para actualizar la vista.':entry.incierta?'El servidor no confirmó esta corrección. Consulta su resultado antes de continuar.':message(error);
                    entry.errores=(Array.isArray(error.incidencias)?error.incidencias:[]).slice(0,128).map(function(e){return {campo:e.Campo,texto:session.api.detalleIncidencia(e)};});
                    if(!entry.errores.length&&error.codigo==='NOMBRE_ARCHIVO_INVALIDO'){entry.errores=[{campo:'NOMBRE',texto:session.api.detalleIncidencia({Campo:'NOMBRE',Codigo:error.codigo})}];}
                    if(entry.confirmada){entry.datos.elegible=false;}
                }
                throw error;
            });
        }
        function action(session, name, value) {
            var model = session.model;
            model.faseSolicitud = "CONSULTAR";
            if(name==='continuar-demas'||name==='pausar-revisar'){
                if(session.coordinator){session.coordinator.decidir(name==='continuar-demas'?'continuar':'pausar');}return;
            }
            if (name === "cerrar") { return cerrar(); }
            if (active !== session) { return; }
            if(name==='verificar-cerrar-lote'){
                if(model.busy||model.transicionPendiente||model.mutacionIncierta||host.doc133CierrePendiente||!model.estado||model.estado.accionesPermitidas.indexOf('VERIFICAR_CERRAR_LOTE')===-1||model.coordinacion&&model.coordinacion.activa){return;}
                if(!deps.confirm('Se verificarán el expediente y los '+model.estado.totalArchivos+' documentos del lote '+model.loteId+', incluidos sus PDF. Si todo concuerda se cerrará el lote y se registrará la resolución de sus marcadores históricos. Puede tardar varios minutos. ¿Verificar y cerrar lote?')){return;}
                if(!env.crypto||typeof env.crypto.getRandomValues!=='function'){return;}var closureNonce=new Uint8Array(16);env.crypto.getRandomValues(closureNonce);var closureOperation=Array.prototype.map.call(closureNonce,function(n){return ('0'+n.toString(16)).slice(-2);}).join('');
                var closureRequest={loteId:model.loteId,revisionEsperada:model.estado.revision,claveOperacion:closureOperation},closureConfirmedByServer=false;
                guardarReferenciaCierre({loteId:model.loteId,claveOperacion:closureOperation});model.cierreLotePendiente=host.doc133CierrePendiente;invalidarCoordinacion(session);model.cierreLoteEnCurso=true;model.cierreLoteResultado=null;
                run(session,function(){model.mensaje='Verificando expediente, documentos y PDF antes de cerrar el lote. Espera la confirmación del servidor.';refresh(session);return session.api.invocar('VerificarCerrarLote',closureRequest).then(function(result){
                    if(active!==session){return;}closureConfirmedByServer=result.cerrado;model.cierreLoteEnCurso=false;model.cierreLoteResultado=result;
                    return consultar(session,1).then(function(){if(active!==session){return;}if(result.cerrado&&(!model.estado||model.estado.estado!=='COMPLETADO'||model.estado.revision<result.revisionLote)){var conflict=new Error('RESPUESTA_INVALIDA');conflict.resultadoIncierto=true;throw conflict;}
                        guardarReferenciaCierre(null);model.cierreLotePendiente=null;model.mutacionIncierta=false;model.tipoMensaje=result.cerrado?'EXITO':'AVISO';
                        model.mensaje=result.cerrado?'Lote verificado y cerrado por el servidor. Se conserva la auditoría y los documentos existentes.':'El lote conserva su estado: '+result.codigo+(result.raizId?' · carpeta '+result.raizId:'')+(result.archivoId?' · archivo '+result.archivoId:'')+'. Documentos verificados: '+result.archivosVerificados+' de '+result.totalArchivos+'. Revisa el recurso indicado antes de solicitar otra verificación.';
                        if(!result.cerrado&&result.codigo==='CIERRE_TIEMPO_AGOTADO'){model.mensaje='La verificación alcanzó el tiempo máximo después de comprobar '+result.archivosVerificados+' de '+result.totalArchivos+' documentos. El lote conserva su estado. Última referencia en revisión: '+(result.raizId?'carpeta '+result.raizId:'lote '+result.loteId)+(result.archivoId?' · archivo '+result.archivoId:'')+'. Código: CIERRE_TIEMPO_AGOTADO.';}
                    });
                }).catch(function(error){if(active===session){model.cierreLoteEnCurso=false;model.mutacionIncierta=closureConfirmedByServer||!!error.resultadoIncierto;if(!model.mutacionIncierta){guardarReferenciaCierre(null);model.cierreLotePendiente=null;}}throw error;});});return;
            }
            if(name==='consultar-resultado-cierre-lote'){
                var pendingClosure=host.doc133CierrePendiente;if(model.busy||!pendingClosure||pendingClosure.loteId!==model.loteId){return;}
                run(session,function(){return session.api.invocar('ConsultarResultadoCierreLote',pendingClosure).then(function(result){if(active!==session){return;}return consultar(session,1).then(function(){if(active!==session){return;}if(result&&(!model.estado||model.estado.estado!=='COMPLETADO'||model.estado.revision<result.revisionLote)){throw new Error('RESPUESTA_INVALIDA');}guardarReferenciaCierre(null);model.cierreLotePendiente=null;model.mutacionIncierta=false;model.mensaje=result?'Cierre confirmado por su auditoría. Se consultó el resultado sin repetir la operación.':'No existe un cierre confirmado con esa referencia. Se consultó el estado actual; no se volvió a ejecutar el cierre.';});});});return;
            }
            if(name==='historial-diagnostico'){return consultarDiagnosticos(session,value,false);}
            if(name==='historial-siguiente'){return consultarDiagnosticos(session,model.historialDiagnostico&&model.historialDiagnostico.scope,true);}
            if(name==='recuperar-originales'){
                var missing=session.coordinator&&session.coordinator.estado().decision;
                if(!missing||missing.local!==true||missing.causa!=='ORIGINAL_LOCAL_NO_SELECCIONADO'||model.mutacionIncierta||['CARPETA','ARCHIVO'].indexOf(value)===-1||value==='CARPETA'&&!model.reseleccionCarpetaDisponible){return false;}
                return transicionar(session,value==='CARPETA'?'vincular-carpeta':'reseleccionar',value==='CARPETA'?missing.raizId:missing.archivoId);
            }
            var policy = politicaControles(model);
            if (policy.transicion) { return false; }
            if (name === "pausar-preparacion") { if(session.preparacionSegmentada){session.preparacionSegmentada.pausar();} return; }
            if (name === "pausar-importacion") { if(session.coordinator){return session.coordinator.pausar();}return; }
            if (session.coordinator && (policy.ejecutando || session.coordinator.estado().estado==='awaiting-decision')) {
                if (policy.puedeNavegar && ["abrir-consulta","consultar","consultar-referencia","consultar-ultimo","volver-importacion","verificar-referencia","exportar","pagina-resultados","pagina-raices-resultado","filtrar-resultados","limpiar-resultados","filtrar-raices","limpiar-raices","ver-expedientes"].indexOf(name)!==-1) { return transicionar(session,name,value); }
                return false;
            }
            if (model.busy) { return false; }
            if(name==='revisar-continuidad'||name==='pagina-continuidad'){
                if(!model.estado||model.estado.accionesPermitidas.indexOf('CONSULTAR_CONTINUIDAD_SEGURA')===-1||model.mutacionIncierta){return;}
                var previousQuery=model.consultaContinuidad;
                var cq={loteId:model.loteId,revisionEsperada:model.estado.revision,pagina:name==='pagina-continuidad'?value:1,tamanoPagina:25,archivoId:name==='pagina-continuidad'&&previousQuery?previousQuery.archivoId:typeof value==='string'?value:null};
                if(cq.archivoId!==null){cq.pagina=1;}
                run(session,function(){return session.api.invocar('ConsultarContinuidadSegura',cq).then(function(r){if(active===session){model.consultaContinuidad=cq;model.continuidadSegura=r;model.continuidadSeguraFoco=true;model.mensaje=r.puedeContinuar?'Hay pendientes candidatos. Al confirmar, el servidor comprobará la exclusión de los intentos inciertos.':'Capacidad de los pendientes consultada.';}});});return;
            }
            if(name==='continuar-pendientes-seguros'){
                var cap=model.continuidadSegura,cquery=model.consultaContinuidad;
                if(!cap||!cquery||!cap.puedeContinuar||model.mutacionIncierta||cap.revisionLote!==model.estado.revision||Date.parse(cap.caducaUtc)<=Date.now()){return;}
                if(!deps.confirm('Se comprobará que los intentos inciertos estén aislados y se levantará sólo la pausa. Los documentos existentes y sus incidencias se conservarán. No se guardarán archivos automáticamente. ¿Levantar la pausa para los pendientes seguros?')){return;}
                if(!env.crypto||typeof env.crypto.getRandomValues!=='function'){model.mensaje='No se pudo preparar la referencia de la operación.';refresh(session);return;}
                var nonce=new Uint8Array(16);env.crypto.getRandomValues(nonce);var continuityOperationKey=Array.prototype.map.call(nonce,function(x){return ('0'+x.toString(16)).slice(-2);}).join('');
                var continuationRequest=Object.assign({},cquery,{observacion:cap.observacion,claveOperacion:continuityOperationKey});guardarReferenciaContinuidad({loteId:model.loteId,claveOperacion:continuityOperationKey});model.continuidadPendiente=host.doc133ContinuidadPendiente;
                invalidarCoordinacion(session);model.faseSolicitud='CONTINUAR_PENDIENTES_SEGUROS';
                run(session,function(){return session.api.invocar('ContinuarPendientesSeguros',continuationRequest).then(function(){
                    if(active!==session){return;}return consultar(session,model.resultados?model.resultados.pagina:1).then(function(){
                        var query=Object.assign({},cquery,{revisionEsperada:model.estado.revision});return session.api.invocar('ConsultarContinuidadSegura',query).then(function(r){if(active===session){guardarReferenciaContinuidad(null);model.continuidadPendiente=null;model.continuidadSegura=r;model.continuidadSeguraFoco=true;model.consultaContinuidad=query;model.mensaje='Pausa levantada. Las incidencias se conservan; decide qué pendiente procesar.';}});
                    });
                }).catch(function(error){if(active===session){model.mutacionIncierta=true;model.continuidadSegura=null;}throw error;});});return;
            }
            if(name==='consultar-resultado-continuidad'){
                var pending=host.doc133ContinuidadPendiente;
                if(!pending||pending.loteId!==model.loteId){return;}
                run(session,function(){return session.api.invocar('ConsultarResultadoContinuidad',pending).then(function(result){
                    if(result){return consultar(session,1).then(function(){guardarReferenciaContinuidad(null);model.continuidadPendiente=null;model.mensaje='Resultado de continuidad recuperado. El estado actual del lote fue consultado; no se repitió la operación.';});}
                    model.mensaje='No se encontró un control confirmado con esa referencia. Actualiza el estado antes de preparar otra decisión.';
                });});return;
            }
            if(name==='ver-indices'){
                var selectedIndices=archivoConocido(session,value),transfer=model.correccionNombre;
                if(!model.puedeConsultarIndices || !selectedIndices || selectedIndices.estadoRecepcion!=='RECIBIDO' || model.mutacionIncierta || model.correccionIndices){return;}
                if(transfer && (transfer.nombre!==transfer.datos.nombreEfectivo || transfer.motivo.trim()) && !deps.confirm('Se trasladará tu propuesta de nombre al editor de índices del mismo archivo. Podrás confirmar los dos cambios juntos. ¿Continuar?')){return;}
                if(transfer&&transfer.archivoId!==value){model.mensaje='Cierra la revisión del nombre antes de elegir otro archivo.';refresh(session);return;}
                model.correccionNombre=null;
                run(session,function(){return consultarIndices(session,value,null).then(function(){var entry=model.correccionIndices;if(entry&&transfer){entry.nombre=transfer.nombre!==transfer.datos.nombreEfectivo?transfer.nombre:'';entry.motivo=transfer.motivo;}});});return;
            }
            if(name==='copiar-nombre-indices'){
                var copyIndices=model.correccionIndices;if(copyIndices&&!model.busy&&!copyIndices.incierta&&copyIndices.datos.elegible){copyIndices.nombre=copyIndices.datos.nombreEfectivo;copyIndices.error=null;copyIndices.errores=[];copyIndices.focus='nombre';refresh(session);}return;
            }
            if(name==='editar-indice'||name==='nombre-indices'||name==='motivo-indices'){
                var editIndices=model.correccionIndices;
                if(editIndices&&editIndices.datos.elegible&&!editIndices.incierta){
                    if(name==='editar-indice'&&value&&Object.prototype.hasOwnProperty.call(editIndices.valores,value.referencia)){editIndices.valores[value.referencia]=String(value.valor);}
                    else if(name==='nombre-indices'){editIndices.nombre=String(value);}else if(name==='motivo-indices'){editIndices.motivo=String(value);}
                    editIndices.error=null;editIndices.errores=[];
                }return;
            }
            if(name==='cancelar-indices'){
                if(model.correccionIndices&&!model.correccionIndices.incierta){model.correccionIndices=null;refresh(session);}return;
            }
            if(name==='consultar-indices'){
                var queryIndices=model.correccionIndices;if(!queryIndices){return;}
                run(session,function(){return consultarIndices(session,queryIndices.archivoId,queryIndices.solicitud&&queryIndices.solicitud.claveOperacion);});return;
            }
            if(name==='guardar-indices'||name==='reenviar-indices'){
                var correctionIndices=model.correccionIndices;if(!correctionIndices||correctionIndices.loteId!==model.loteId){return;}
                var requestIndices;
                if(name==='reenviar-indices'){
                    if(!correctionIndices.incierta||!correctionIndices.puedeReenviar||!correctionIndices.solicitud){return;}
                    requestIndices=JSON.parse(JSON.stringify(correctionIndices.solicitud));
                }else{
                    if(correctionIndices.incierta||!correctionIndices.datos.elegible){return;}
                    var changes=correctionIndices.datos.campos.filter(function(f){return correctionIndices.valores[f.destinoRef]!==f.valorEfectivo;}).map(function(f){return {destinoRef:f.destinoRef,capacidadEsperada:f.capacidadHash,valorAnteriorEsperado:f.valorEfectivo,valorPropuesto:correctionIndices.valores[f.destinoRef]};});
                    if(!changes.length||!correctionIndices.motivo.trim()||correctionIndices.motivo.length>500||/[\u0000-\u001f\u007f]/.test(correctionIndices.motivo)){
                        correctionIndices.error='Propón al menos un cambio de índice e indica un motivo de hasta 500 caracteres en una sola línea.';correctionIndices.focus=true;refresh(session);return;
                    }
                    requestIndices={loteId:model.loteId,archivoId:correctionIndices.archivoId,revisionArchivoEsperada:correctionIndices.datos.revisionArchivo,revisionLoteEsperada:correctionIndices.datos.revisionLote,versionIndicesEsperada:correctionIndices.datos.versionIndices,versionNombreEsperada:correctionIndices.datos.versionNombre,claveOperacion:key().slice(4),motivo:correctionIndices.motivo,cambios:changes,nombrePropuesto:correctionIndices.nombre===''?null:correctionIndices.nombre};
                }
                if(!deps.confirm('Confirma los valores propuestos'+(requestIndices.nombrePropuesto!==null?' y el nombre PDF indicado':'')+'. Se conservarán el original y los valores históricos. Esta acción no inicia el guardado. ¿Confirmar?')){return;}
                model.faseSolicitud='CORREGIR_INDICES';run(session,function(){return enviarCorreccionIndices(session,requestIndices);});return;
            }
            if(model.correccionIndices && ['fase','enviar','continuar-importacion','reanudar-importacion','ver-nombre'].indexOf(name)!==-1){model.mensaje='Confirma o cierra la revisión de índices antes de continuar.';refresh(session);return;}
            if(name==='ver-nombre'){
                var chosenNombre=archivoConocido(session,value);
                if(!chosenNombre || chosenNombre.estadoRecepcion!=='RECIBIDO' || model.correccionNombre && model.correccionNombre.incierta){return;}
                run(session,function(){return consultarNombre(session,value,null);});return;
            }
            if(name==='editar-nombre'||name==='motivo-nombre'){
                var editNombre=model.correccionNombre;
                if(editNombre && editNombre.datos.elegible && !editNombre.incierta){editNombre[name==='editar-nombre'?'nombre':'motivo']=String(value);editNombre.error=null;}return;
            }
            if(name==='cancelar-nombre'){
                if(model.correccionNombre && !model.correccionNombre.incierta){model.correccionNombre=null;refresh(session);}return;
            }
            if(name==='consultar-nombre'){
                var queryNombre=model.correccionNombre;if(!queryNombre){return;}
                run(session,function(){return consultarNombre(session,queryNombre.archivoId,queryNombre.solicitud && queryNombre.solicitud.claveOperacion);});return;
            }
            if(name==='guardar-nombre'||name==='reenviar-nombre'){
                var correction=model.correccionNombre;if(!correction || correction.loteId!==model.loteId){return;}
                var requestNombre;
                if(name==='reenviar-nombre'){
                    if(!correction.incierta || !correction.puedeReenviar || !correction.solicitud){return;}
                    requestNombre=Object.assign({},correction.solicitud);
                }else{
                    if(correction.incierta || !correction.datos.elegible){return;}
                    if(!correction.nombre || correction.nombre.length>160 || !/\.pdf$/i.test(correction.nombre) || /[\\/<>:"|?*'\u0000-\u001f]/.test(correction.nombre) || !correction.motivo.trim() || correction.motivo.length>500 || /[\u0000-\u001f\u007f]/.test(correction.motivo)){correction.error='Escribe un nombre PDF válido sin comillas ni rutas y un motivo de hasta 500 caracteres en una sola línea.';correction.focus=true;refresh(session);return;}
                    requestNombre={loteId:model.loteId,archivoId:correction.archivoId,revisionArchivoEsperada:correction.datos.revisionArchivo,revisionLoteEsperada:correction.datos.revisionLote,versionCorreccionEsperada:correction.datos.versionCorreccion,claveOperacion:key().slice(4),nombrePropuesto:correction.nombre,motivo:correction.motivo};
                }
                if(!deps.confirm(name==='reenviar-nombre'?'Se reenviará exactamente la misma corrección con su clave. Si ya quedó guardada, se devolverá ese resultado. No se almacenará el PDF ni se reanudará el lote. ¿Continuar?':'Se corregirá el nombre de almacenamiento de este mismo archivo. Se conservan el PDF, la tipología y los índices del plan. El lote no se reanudará ni se guardará el documento por esta acción. ¿Confirmar la corrección?')){return;}
                model.faseSolicitud='CORREGIR_NOMBRE';run(session,function(){return enviarCorreccionNombre(session,requestNombre);});return;
            }
            if(model.correccionNombre && ['fase','enviar','continuar-importacion','reanudar-importacion'].indexOf(name)!==-1){
                var draftNombre=model.correccionNombre;
                if(draftNombre.incierta || draftNombre.nombre!==draftNombre.datos.nombreEfectivo || draftNombre.motivo.trim()){model.mensaje='Confirma o cancela los cambios del nombre antes de continuar el guardado.';refresh(session);return;}
                model.correccionNombre=null;
            }
            if (name === "abrir-consulta") { return policy.puedeNavegar; }
            if(name==="consultar-confirmacion"){
                var queriedPlan=model.decisionConfirmacion&&model.decisionConfirmacion.planId||host.doc111ConfirmacionPendiente&&host.doc111ConfirmacionPendiente.planId;
                if(referenciaRecepcionValida(queriedPlan)){run(session,function(){return consultarConfirmacionEnSesion(session,queriedPlan);});}return;
            }
            if(name==="reintentar-confirmacion"){
                var decision=model.decisionConfirmacion;
                if(!decision || decision.accionDisponible!=="REINTENTAR_CONFIRMACION" || !host.doc111ConfirmacionPendiente || host.doc111ConfirmacionPendiente.planId!==decision.planId){return;}
                if(!deps.confirm("Se confirmará la misma revisión "+decision.planId+". El servidor conservará el lote existente si otra solicitud ya lo creó. No se enviarán PDF ni se iniciarán las demás fases. ¿Confirmar esta misma revisión?")){return;}
                var retryRequest={planId:decision.planId,revisionEsperada:decision.revisionEsperada,planHashEsperado:decision.planHashEsperado,claveConfirmacion:key()};
                model.decisionConfirmacion=null;model.confirmacionIncierta=true;model.faseSolicitud="ConfirmarPlan";
                run(session,function(){return session.api.invocar("ConfirmarPlan",retryRequest).then(function(value){
                    if(active!==session){return;}
                    if(!value || value.planId!==retryRequest.planId || value.nivelRef!==decision.nivelRef || !referenciaRecepcionValida(value.loteId)){throw new Error("RESPUESTA_INVALIDA");}
                    return aplicarConfirmacionConsultada(session,{loteId:value.loteId});
                });});return;
            }
            if(name==="nueva-revision-confirmacion"){
                var expired=model.decisionConfirmacion;
                if(!expired || expired.accionDisponible!=="PREPARAR_REVISION" || !deps.confirm("El servidor comprobó que la revisión venció sin lote. Se abrirá una selección nueva; no se borran sus datos ni se envían archivos. ¿Preparar otra revisión?")){return;}
                host.doc111ConfirmacionPendiente=null;host.doc120PreparacionPendiente=null;save();sync();var newLevel=expired.nivelRef;
                cerrar(true);abrir(null,newLevel);return;
            }
            if(name === 'consultar-preparacion'){
                if(!segmentado || !validId(host.doc120PreparacionPendiente)){return;}
                run(session,function(){return session.api.invocar('ConsultarPreparacionPlan',{preparacionId:host.doc120PreparacionPendiente,tipo:'RESUMEN',pagina:1}).then(function(value){
                    if(!value || value.preparacionId!==host.doc120PreparacionPendiente || !Number.isInteger(value.partesValidadas)){throw new Error('RESPUESTA_INVALIDA');}
                    if(value.fechaInicialImportacion!=null && !fechaImportacionValida(value.fechaInicialImportacion)){throw new Error('RESPUESTA_INVALIDA');}
                    model.fechaImportacionConsultada=value.fechaInicialImportacion || null;
                    model.fechaImportacionSinPersistir=value.fechaInicialImportacion==null && value.partesRecibidas===0;
                    if(value.estado==='SELLADA' && !validId(value.planId)){throw new Error('RESPUESTA_INVALIDA');}
                    if(validId(value.planId)){return consultarConfirmacionEnSesion(session,value.planId);}
                    var sameWindow=model.puedeContinuarPreparacion===true && model.progresoPreparacion && model.progresoPreparacion.preparacionId===value.preparacionId;
                    model.mensaje=value.estado==='EXPIRADA'||value.estado==='INVALIDADA'?'Esta revisión ya no está vigente. Selecciona la carpeta y prepara una nueva revisión. Los metadatos anteriores se conservan; esta consulta no envía PDF.':'Revisión consultada: '+value.archivosRevisados+' de '+value.totalArchivos+' archivos revisados. '+(sameWindow?'Esta ventana conserva el inventario local. Puedes continuar explícitamente su revisión; la consulta no avanza ni envía PDF.':'Esta ventana no conserva el inventario local de esa preparación. Selecciona los originales y prepara otra revisión; la consulta conserva los metadatos anteriores y no envía PDF.');
                });});return;
            }
            if(name==='vincular-carpeta'){
                var snapshot=session.lecturaCoordinada,knownRoot=model.raices&&model.raices.elementos.some(function(row){return row.recursoId===value;})||snapshot&&snapshot.estado.loteId===model.loteId&&snapshot.raices.some(function(row){return row.recursoId===value;});
                if(!model.reseleccionCarpetaDisponible || model.mutacionIncierta || !validId(value) || !knownRoot){return;}
                session.expectedRootId=value;session.view.reselectorCarpeta.setAttribute('webkitdirectory','');session.view.reselectorCarpeta.setAttribute('multiple','');session.view.reselectorCarpeta.value='';session.view.reselectorCarpeta.click();return;
            }
            if(name==='cerrar-restauracion'){model.restauracionDocumento=null;model.restauracionDocumentoFoco=false;model.revisionDocumentoFoco=!!model.revisionDocumento;refresh(session);return;}
            if(name==='revisar-restauracion'){
                var reviewForRestore=model.revisionDocumento;
                if(!reviewForRestore||!model.estado||model.mutacionIncierta||model.revisionDocumentoBloqueada||!reviewForRestore.completa||!reviewForRestore.capacidadMetadatos||reviewForRestore.coincide||reviewForRestore.revisionLote!==model.estado.revision){return;}
                run(session,function(){return session.api.invocar('ConsultarRestauracionDocumento',{loteId:model.loteId,intentoId:reviewForRestore.intentoId,revisionEsperada:model.estado.revision}).then(function(result){
                    if(active!==session){return;}if(result.archivoId!==reviewForRestore.archivoId||result.raizId!==reviewForRestore.raizId||result.revisionArchivo!==reviewForRestore.revisionArchivo){throw new Error('RESPUESTA_INVALIDA');}
                    model.restauracionDocumento=result;model.restauracionDocumentoFoco=true;model.mensaje=result.puedeRestaurar?'El original y las diferencias están acreditados. Revisa los valores antes de confirmar.':'El documento no cumple las condiciones de restauración. No se modificaron sus metadatos.';
                }).catch(function(error){
                    if(active===session&&error&&(error.codigo==='CONFLICTO_REVISION'||/^(RETORNO_|RESTAURACION_)/.test(error.codigo||''))){model.revisionDocumentoBloqueada=true;model.restauracionDocumento=null;model.revisionDocumentoFoco=true;}
                    throw error;
                });});return;
            }
            if(name==='restaurar-documento'){
                var restore=model.restauracionDocumento;
                if(!restore||!restore.puedeRestaurar||!model.estado||model.mutacionIncierta||restore.loteId!==model.loteId||restore.revisionLote!==model.estado.revision||Date.parse(restore.caducaUtc)<=Date.now()){return;}
                if(!deps.confirm('Se restaurarán únicamente los textos mostrados y se verificará el documento existente '+restore.documentoId+'. Se conservarán el PDF y sus referencias. No se volverá a guardar el archivo ni se reanudará el lote. ¿Restaurar y verificar?')){return;}
                if(!env.crypto||typeof env.crypto.getRandomValues!=='function'){return;}var restoreNonce=new Uint8Array(16);env.crypto.getRandomValues(restoreNonce);var restoreKey=Array.prototype.map.call(restoreNonce,function(n){return ('0'+n.toString(16)).slice(-2);}).join('');
                var restoreRequest={loteId:model.loteId,intentoId:restore.intentoId,revisionEsperada:restore.revisionLote,observacion:restore.observacion,claveOperacion:restoreKey};guardarReferenciaRestauracion({loteId:model.loteId,claveOperacion:restoreKey});model.restauracionPendiente=host.doc133RestauracionPendiente;invalidarCoordinacion(session);model.faseSolicitud='RESTAURAR_DOCUMENTO';
                run(session,function(){return session.api.invocar('RestaurarMetadatosDocumento',restoreRequest).then(function(result){
                    if(active!==session){return;}if(result.archivoId!==restore.archivoId||result.documentoId!==restore.documentoId||result.inventarioId!==restore.inventarioId||result.revisionArchivo!==restore.revisionArchivo+1){var contradictory=new Error('RESPUESTA_INVALIDA');contradictory.resultadoIncierto=true;throw contradictory;}
                    return consultar(session,1).then(function(){if(active!==session){return;}if(!model.estado||model.estado.revision<result.revisionLote){throw new Error('RESPUESTA_INVALIDA');}guardarReferenciaRestauracion(null);model.restauracionPendiente=null;model.mensaje='Metadatos restaurados y documento verificado. Se conservan el PDF, sus referencias y las demás incidencias del lote.';});
                }).catch(function(error){if(active===session){model.mutacionIncierta=true;model.restauracionDocumento=null;}throw error;});});return;
            }
            if(name==='consultar-resultado-restauracion'){
                var restorePending=host.doc133RestauracionPendiente;if(!restorePending||restorePending.loteId!==model.loteId){return;}
                run(session,function(){return session.api.invocar('ConsultarResultadoRestauracion',restorePending).then(function(result){if(active!==session){return;}if(!result){model.mensaje='No hay una restauración confirmada con esa referencia. Actualiza el estado antes de preparar otra decisión.';return;}
                    return consultar(session,1).then(function(){if(active===session){guardarReferenciaRestauracion(null);model.restauracionPendiente=null;model.mensaje='Resultado de restauración recuperado. Se consultó el estado actual sin repetir la reparación.';}});
                });});return;
            }
            if(name==="cerrar-revision-documento"){model.revisionDocumento=null;model.restauracionDocumento=null;model.revisionDocumentoFoco=false;model.restauracionDocumentoFoco=false;refresh(session);return;}
            if(name==="revisar-documento"){
                var reviewRow=model.resultados&&value&&model.resultados.elementos.filter(function(r){return r.recursoId===value;})[0];
                if(!reviewRow||!model.estado||model.estado.accionesPermitidas.indexOf("CONSULTAR_REVISION_DOCUMENTAL")===-1||reviewRow.estado!=="INCIERTO"||!validId(reviewRow.intentoActivoId)){return;}
                model.revisionDocumento=null;model.restauracionDocumento=null;model.revisionDocumentoFoco=false;model.restauracionDocumentoFoco=false;model.revisionDocumentoBloqueada=false;model.faseSolicitud="CONSULTA";
                run(session,function(){return session.api.invocar("ConsultarRevisionDocumento",{loteId:model.loteId,intentoId:reviewRow.intentoActivoId,revisionEsperada:model.estado.revision}).then(function(result){
                    if(active!==session){return;}
                    if(result.archivoId!==reviewRow.recursoId||result.raizId!==reviewRow.raizId||result.revisionArchivo!==reviewRow.revision){throw new Error("RESPUESTA_INVALIDA");}
                    model.revisionDocumento=result;model.revisionDocumentoFoco=true;model.mensaje="Revisión del documento consultada.";
                });});return;
            }
            if(name==="consultar-resultado-recepcion"){
                if(model.estado && model.estado.recuperacionRecepcionVersion===1 && model.recepcionPendiente){run(session,function(){return consultar(session,model.resultados&&model.resultados.pagina||1);});}return;
            }
            if(name==='resultado-reevaluacion-valores'){if(model.estado&&model.estado.reevaluacionValoresVersion===1&&valuesReferences.leer()){run(session,function(){return consultar(session,model.resultados&&model.resultados.pagina||1);});}return;}
            if(name==='consultar-reevaluacion-valores'||name==='reevaluar-valores'){
                var valuesRow=value&&value.tipo==='ARCHIVOS'&&archivoConocido(session,value.id);if(!valuesRow||!model.estado||model.estado.reevaluacionValoresVersion!==1){return;}
                model.faseSolicitud='MATERIALIZAR_VALORES';
                if(name==='consultar-reevaluacion-valores'){
                    if(accionesRecurso(model,valuesRow,false).indexOf('CONSULTAR_REEVALUACION')===-1){return;}
                    run(session,function(){return session.api.invocar('ConsultarReevaluacionValoresArchivo',{loteId:model.loteId,archivoId:valuesRow.recursoId}).then(function(v){if(active!==session){return;}var c=normalizarReevaluacionValores(v,model,archivoConocido(session,valuesRow.recursoId));model.reevaluacionValores=model.reevaluacionValores||Object.create(null);model.reevaluacionValores[valuesRow.recursoId]=c;model.mensaje=c.mensaje;model.valoresFoco=true;});});return;
                }
                var valuesCap=capacidadReevaluacionValores(model,valuesRow);if(model.mutacionIncierta||valuesReferences.leer()||receiptReferences.leer()||!valuesCap||!valuesCap.elegible){return;}
                if(!deps.confirm('Se resolverán otra vez los índices pendientes del perfil confirmado. Se conservan el PDF y el expediente. Esta acción no almacena el documento. ¿Reevaluar índices?')){return;}
                var valuesRequest={loteId:model.loteId,archivoId:valuesRow.recursoId,revisionLoteEsperada:valuesCap.revisionLote,revisionArchivoEsperada:valuesCap.revisionArchivo,claveOperacion:key().slice(4)},valuesRef={loteId:model.loteId,archivoId:valuesRow.recursoId,claveOperacion:valuesRequest.claveOperacion};
                if(!valuesReferences.guardar(valuesRef)){valuesReferences.guardar(null);model.mensaje='El navegador no puede conservar la referencia. Habilita el almacenamiento de sesión antes de reevaluar.';refresh(session);return;}
                model.reevaluacionPendiente=valuesRef;model.reevaluacionValores=null;invalidarCoordinacion(session);
                run(session,function(){return session.api.invocar('ReevaluarValoresArchivo',valuesRequest).then(function(v){if(active!==session){return;}var r=validarResultadoReevaluacionValores(v,valuesRef);valuesReferences.guardar(null);model.reevaluacionPendiente=null;model.mutacionIncierta=false;return consultar(session,model.resultados&&model.resultados.pagina||1).then(function(){if(active===session){model.mensaje=mensajeResultadoValores(r);}});}).catch(function(error){if(valuesReferences.leer()){model.mutacionIncierta=true;model.mensaje='Reevaluación sin confirmar. Consulta su resultado antes de repetir.';}throw error;});});return;
            }
            if(name==="consultar-recuperacion-creacion"){
                var creationRow=value&&value.tipo==="RAICES"&&model.raices&&model.raices.elementos.filter(function(r){return r.recursoId===value.id;})[0];
                if(!creationRow||accionesRecurso(model,creationRow,true).indexOf("CONSULTAR_CREACION")===-1){return;}
                model.faseSolicitud="CONSULTAR_CREACION";
                run(session,function(){return session.api.invocar("ConsultarRecuperacionCreacion",{loteId:model.loteId,raizId:creationRow.recursoId,intentoId:creationRow.intentoActivoId}).then(function(raw){
                    if(active!==session){return;}
                    var result=normalizarRecuperacionCreacion(raw,model,creationRow);model.recuperacionCreacion=model.recuperacionCreacion||Object.create(null);model.recuperacionCreacion[creationRow.recursoId]=result;model.mensaje=result.mensaje;model.creacionFoco=true;
                });});return;
            }
            if(name==="consultar-recuperacion-recepcion" || name==="verificar-recepcion" || name==="cerrar-recepcion"){
                var receiptRow=value&&value.tipo==="ARCHIVOS"&&archivoConocido(session,value.id);
                if(!receiptRow || !model.estado || model.estado.recuperacionRecepcionVersion!==1 || receiptRow.estado!=="NO_INICIADO" || receiptRow.documentoId || receiptRow.inventarioId){return;}
                model.faseSolicitud="RECEPCION";
                if(name==="consultar-recuperacion-recepcion"){run(session,function(){return consultarCapacidadRecepcion(session,receiptRow);});return;}
                var receiptCap=capacidadRecepcion(model,receiptRow),receiptAction=name==="verificar-recepcion"?"VERIFICAR":"CERRAR_SIN_EFECTOS";
                if(model.mutacionIncierta || receiptReferences.leer() || !receiptCap || receiptCap.acciones.indexOf(receiptAction)===-1){return;}
                if(!deps.confirm(receiptAction==="VERIFICAR"?"Se comprobará el PDF existente para confirmar su recepción sin reenviarlo. Esto no guarda un documento. ¿Verificar recepción?":"Se cerrará este intento únicamente si el servidor acredita que no tiene efectos documentales. Se conserva la evidencia privada y la pausa del lote. No se enviará ni almacenará el archivo. ¿Cerrar intento sin efectos?")){return;}
                var receiptRequest={loteId:model.loteId,archivoId:receiptRow.recursoId,intentoId:receiptCap.intentoId,revisionLoteEsperada:receiptCap.revisionLote,revisionArchivoEsperada:receiptCap.revisionArchivo,claveOperacion:key().slice(4),accion:receiptAction};
                var receiptRef={loteId:receiptRequest.loteId,archivoId:receiptRequest.archivoId,claveOperacion:receiptRequest.claveOperacion};
                // Persistir sólo referencias antes de solicitar. Una recarga consulta, nunca reproduce.
                if(!receiptReferences.guardar(receiptRef)){receiptReferences.guardar(null);model.mensaje="El navegador no puede conservar la referencia de recuperación. Habilita el almacenamiento de la sesión antes de continuar.";refresh(session);return;}
                model.recuperacionRecepcion=null;invalidarCoordinacion(session);model.coordinacion=null;
                run(session,function(){return session.api.invocar("RecuperarRecepcion",receiptRequest).then(function(value){
                    if(active!==session){return;}
                    var result=validarResultadoRecepcion(value,receiptRef,receiptRequest);
                    receiptReferences.guardar(null);model.recepcionPendiente=null;model.mutacionIncierta=!!valuesReferences.leer()||!!documentReferences.leer();
                    return consultar(session,model.resultados&&model.resultados.pagina||1).then(function(){
                        if(active!==session){return;}
                        model.mensaje=result.accion==="VERIFICAR"?"Recepción confirmada sin reenviar el PDF. Todavía no implica almacenamiento documental.":"Intento cerrado sin efectos documentales. No se ha reenviado el PDF. Vincula el original y decide el nuevo envío por separado.";
                        var current=archivoConocido(session,result.archivoId);
                        if(result.accion==="CERRAR_SIN_EFECTOS" && current && current.estadoRecepcion==="RECHAZADO" && current.estado==="NO_INICIADO"){return consultarCapacidadRecepcion(session,current);}
                    });
                }).catch(function(error){if(receiptReferences.leer()){model.mutacionIncierta=true;model.mensaje="Recuperación sin confirmar. Consulta su resultado antes de volver a actuar.";}throw error;});});return;
            }
            if(name==='resultado-recuperacion-documento'){if(documentReferences.leer()){run(session,function(){return consultar(session,model.resultados&&model.resultados.pagina||1);});}return;}
            if(name==="consultar-cierre-preparado"||name==="cerrar-preparado"||name==="confirmar-retorno"){
                var preparedRow=model.resultados&&value&&model.resultados.elementos.filter(function(r){return r.recursoId===value.id;})[0];
                if(!preparedRow||value.tipo!=="ARCHIVOS"||!model.estado){return;}
                var preparedLast=model.ultimaOperacion,knownAttempt=preparedRow.intentoActivoId||preparedLast&&preparedLast.loteId===model.loteId&&preparedLast.recursoId===preparedRow.recursoId&&["CERRAR_PREPARADO","CONFIRMAR_RETORNO"].indexOf(preparedLast.fase)!==-1&&preparedLast.intentoId;
                if(!validId(knownAttempt)){return;}
                var preparedActions=accionesRecurso(model,preparedRow,false),closingPrepared=name==="cerrar-preparado",confirmingReturn=name==="confirmar-retorno",mutatingPrepared=closingPrepared||confirmingReturn;
                if(mutatingPrepared?preparedActions.indexOf(confirmingReturn?"CONFIRMAR_RETORNO":"CERRAR_PREPARADO")===-1:preparedActions.indexOf("CONSULTAR_PREPARADO")===-1&&!(preparedLast&&["CERRAR_PREPARADO","CONFIRMAR_RETORNO"].indexOf(preparedLast.fase)!==-1&&preparedLast.intentoId===knownAttempt)){return;}
                if(confirmingReturn&&!deps.confirm("Se comprobarán las relaciones del documento observado para confirmar el resultado existente. No se volverá a escribir el PDF. ¿Confirmar el documento observado?")){return;}
                if(closingPrepared&&!deps.confirm("El servidor comprobará que este intento no llegó a invocar el guardado. Sólo con evidencia suficiente lo cerrará. Se conservarán el original, los documentos existentes y la pausa del lote. No se reanudará ni se guardará automáticamente. ¿Cerrar este intento sin guardado?")){return;}
                var preparedRequest={loteId:model.loteId,intentoId:knownAttempt,revisionLoteEsperada:model.estado.revision,revisionArchivoEsperada:preparedRow.revision};
                if(confirmingReturn){var documentRef={loteId:model.loteId,archivoId:preparedRow.recursoId,intentoId:knownAttempt,revisionLote:model.estado.revision,revisionArchivo:preparedRow.revision};if(documentReferences.leer()||receiptReferences.leer()||valuesReferences.leer()){model.mensaje='Consulta primero el resultado de la operación pendiente.';refresh(session);return;}if(!documentReferences.guardar(documentRef)){documentReferences.guardar(null);model.mensaje='Conserva primero las referencias de recuperación en la sesión del navegador.';refresh(session);return;}model.documentoPendiente=documentRef;}
                if(mutatingPrepared){invalidarCoordinacion(session);model.coordinacion=null;model.ultimaOperacion={loteId:model.loteId,tipo:"ARCHIVOS",recursoId:preparedRow.recursoId,intentoId:knownAttempt,fase:confirmingReturn?"CONFIRMAR_RETORNO":"CERRAR_PREPARADO",estado:"SOLICITANDO"};}
                model.faseSolicitud="RECUPERACION";
                run(session,function(){return session.api.invocar(mutatingPrepared?"RecuperarDocumentoV2":"ConsultarRecuperacionDocumentoV2",preparedRequest).then(function(result){
                    if(active!==session){return;}
                    if(!mutatingPrepared){
                        if(result.archivoId!==preparedRow.recursoId||result.raizId!==preparedRow.raizId){throw new Error("RESPUESTA_INVALIDA");}
                        model.recuperacionPreparado=model.recuperacionPreparado||Object.create(null);model.recuperacionPreparado[preparedRow.recursoId]=result;
                        model.mensaje=result.confirmacionDisponible===true?"Hay un retorno observado. Puedes solicitar confirmar el documento existente sin repetir el guardado.":result.cierreDisponible?"El intento es candidato a cierre sin invocación. El servidor comprobará el original y la exclusión al confirmar.":result.motivo==="INVOCACION_AUTORIZADA_SIN_RETORNO"?"El guardado fue autorizado pero no hay retorno verificable. Se conserva el bloqueo; consulta el diagnóstico.":"No hay evidencia suficiente para recuperar este intento. Consulta su estado y diagnóstico.";
                        if(result.motivo==='DOCUMENTO_YA_CONFIRMADO'){model.continuidadPreparado=null;if(model.ultimaOperacion&&model.ultimaOperacion.intentoId===knownAttempt){model.ultimaOperacion.estado='CONFIRMADA';model.ultimaOperacion.codigo='DOCUMENTO_CONFIRMADO';}return consultar(session,model.resultados.pagina);}
                        if(result.motivo==="INTENTO_CERRADO"){
                            model.continuidadPreparado={loteId:model.loteId,archivoId:preparedRow.recursoId,raizId:preparedRow.raizId};
                            if(model.ultimaOperacion&&model.ultimaOperacion.intentoId===knownAttempt){model.ultimaOperacion.estado="CONFIRMADA";model.ultimaOperacion.codigo="EJECUCION_CERRADA_SIN_INVOCACION";}
                            return consultar(session,model.resultados.pagina);
                        }
                        return;
                    }
                    if(result.documentoConfirmado===true){
                        if(result.cierreSinInvocacion||result.codigo!=='DOCUMENTO_CONFIRMADO'||!validId(result.documentoId)||!validId(result.inventarioId)){var badReturn=new Error('RESPUESTA_INVALIDA');badReturn.resultadoIncierto=true;throw badReturn;}
                        model.mutacionIncierta=false;model.continuidadPreparado=null;model.recuperacionPreparado=null;model.ultimaOperacion.estado='CONFIRMADA';model.ultimaOperacion.codigo=result.codigo;
                        return consultar(session,model.resultados.pagina).then(function(){if(active===session){documentReferences.guardar(null);model.documentoPendiente=null;model.mensaje='Documento '+result.documentoId+' confirmado con inventario '+result.inventarioId+'. Se verificó el resultado existente sin volver a escribir el PDF.';}});
                    }
                    if(!result.cierreSinInvocacion||result.documentoConfirmado||result.documentoId!==null||result.inventarioId!==null){var incompatible=new Error("RESPUESTA_INVALIDA");incompatible.resultadoIncierto=true;throw incompatible;}
                    model.ultimaOperacion.estado="CONFIRMADA";model.ultimaOperacion.codigo=result.codigo;
                    model.continuidadPreparado={loteId:model.loteId,archivoId:preparedRow.recursoId,raizId:preparedRow.raizId};
                    if(confirmingReturn){documentReferences.guardar(null);model.documentoPendiente=null;model.mutacionIncierta=false;}
                    model.recuperacionPreparado=null;model.mensaje="Intento cerrado sin invocar el guardado. El archivo no se ha almacenado. La pausa y los documentos existentes se conservan; decide por separado la continuidad de este archivo.";
                    return consultar(session,model.resultados.pagina);
                }).catch(function(error){if(mutatingPrepared){model.mutacionIncierta=true;if(model.ultimaOperacion.estado!=="CONFIRMADA"){model.ultimaOperacion.estado="SIN_CONFIRMAR";}else{error.lecturaPosterior=true;}}throw error;});});return;
            }
            if(name==="guardar-seleccion"){
                var selectedRow=model.resultados&&value&&model.resultados.elementos.filter(function(r){return r.recursoId===value.id;})[0];
                if(!selectedRow||accionesRecurso(model,selectedRow,false).indexOf("GUARDAR_SELECCION")===-1){return;}
                if(!deps.confirm("Se solicitará guardar únicamente el archivo "+selectedRow.recursoId+". No se iniciará la importación de otros archivos. ¿Guardar este archivo?")){return;}
                model.continuidadPreparado=null;
                action(session,"fase",{tipo:"ARCHIVOS",id:selectedRow.recursoId,fase:"ALMACENAR"});return;
            }
            if(name==="reanudar-seleccion"){
                var resumeRow=model.resultados&&value&&model.resultados.elementos.filter(function(r){return r.recursoId===value.id;})[0];
                if(!resumeRow||accionesRecurso(model,resumeRow,false).indexOf("REANUDAR_SELECCION")===-1){return;}
                if(!deps.confirm("Se levantará la pausa del lote sin iniciar la coordinación de archivos. Después decidirás si guardar únicamente este archivo. ¿Reanudar el lote sin procesar archivos?")){return;}
            }
            if (name === "continuar-importacion") { iniciarCoordinacion(session);return; }
            if (name === 'reanudar-importacion'||name==='reanudar-seleccion') {
                var previous=model.estado;
                if(!previous || previous.loteId!==model.loteId || previous.estado!=='DETENIDO' || previous.detencionSolicitada!==true || previous.hayIntentosActivos!==false || previous.hayIncertidumbre!==false || previous.accionesPermitidas.indexOf('REANUDAR_LOTE')===-1 || model.mutacionIncierta){return;}
                invalidarCoordinacion(session);model.detalleErrorOperacion=null;model.faseSolicitud='REANUDAR_LOTE';
                var acknowledged=false,lot=model.loteId,revision=previous.revision;
                run(session,function(){return session.api.invocar('ReanudarLote',{loteId:lot,revisionEsperada:revision}).then(function(result){
                    if(active!==session){return;}
                    if(!result || result.loteId!==lot || result.revision!==revision+1 || result.detencionSolicitada!==false || ['RECIBIENDO','LISTO','EN_CURSO','PARCIAL','COMPLETADO','FALLIDO'].indexOf(result.estado)===-1){var invalid=new Error('RESPUESTA_INVALIDA');invalid.codigo='RESPUESTA_INVALIDA';invalid.resultadoIncierto=true;throw invalid;}
                    acknowledged=true;return consultar(session,1).then(function(){
                        if(active!==session){return;}
                        if(!model.estado || model.estado.loteId!==lot || model.estado.revision<result.revision){var stale=new Error('RESPUESTA_INVALIDA');stale.codigo='RESPUESTA_INVALIDA';stale.resultadoIncierto=true;throw stale;}
                    });
                }).catch(function(error){error.fase='REANUDAR_LOTE';if(active===session){model.mutacionIncierta=true;}if(acknowledged){error.lecturaPosterior=true;}throw error;});}).then(function(ok){
                    if(name!=='reanudar-seleccion'&&ok && active===session && model.loteId===lot && model.estado && model.estado.detencionSolicitada===false && model.estado.hayIntentosActivos===false && model.estado.hayIncertidumbre===false && model.estado.accionesPermitidas.indexOf('SOLICITAR_AVANCE')!==-1){return iniciarCoordinacion(session);}
                });return;
            }
            if (name === "ver-expedientes") { if(typeof deps.Doc120MostrarExpediente==='function'&&value){var known=(model.expedientesConfirmados||model.raices&&model.raices.elementos||[]).filter(function(r){return r.recursoId===value;})[0];if(known&&validId(known.expedienteId)&&validId(known.relacionNivelId)){if(deps.Doc120MostrarExpediente(known,model.contexto)===true){cerrar();}else{model.mensaje="El expediente está confirmado, pero su nodo no está visible o es ambiguo. Abre el destino original en la estructura y consulta de nuevo; no repitas la importación.";model.tipoMensaje="AVISO";refresh(session);}}}return; }
            if (name === "volver-importacion") {
                if (!session.importacionGuardada) { return; }
                invalidarCoordinacion(session); var saved = session.importacionGuardada; session.importacionGuardada = null; session.model = saved.model; session.reselected = saved.reselected; session.origenesExcluidos = saved.origenesExcluidos || Object.create(null); session.consultaArchivos = saved.consultaArchivos; session.expected = null;
                if (session.model.loteId) { run(session, function () { return consultar(session, session.model.resultados ? session.model.resultados.pagina : 1); }); }
                else { refresh(session); }
                return;
            }
            if (name === "consultar-referencia" || name === "consultar-ultimo") {
                var reference = name === "consultar-ultimo" ? model.ultimoLoteId : String(value || "").trim();
                if(name === "consultar-ultimo" && !validId(reference)){
                    var found=null;run(session,function(){return buscarUltimo(session).then(function(id){found=id;});}).then(function(ok){if(ok && active===session && found){action(session,"consultar-referencia",found);}});return;
                }
                if (!validId(reference)) { model.mensaje = "Escribe una referencia de lote válida."; refresh(session); return; }
                invalidarCoordinacion(session);
                if (!model.consulta) {
                    session.importacionGuardada = {model:model, reselected:session.reselected, origenesExcluidos:session.origenesExcluidos, consultaArchivos:session.consultaArchivos};
                    session.model = modeloInicial({loteId:reference}); session.model.consulta = true; session.model.puedeVolverImportacion = true; model = session.model;
                }
                model.correccionNombre=null; model.correccionIndices=null; model.referencia = reference; model.loteId = reference; model.contexto = null; model.estado = null; model.resultados = null; model.raices = null; model.expedientesConfirmados = null; model.coordinacion = null; model.originalLocalPendiente=null; model.filtrosArchivos = {}; model.filtrosRaices = {}; model.paginaRaicesResultado = 1; model.etapa = 3; model.mutacionIncierta = false; model.ultimaOperacion = null; session.reselected = Object.create(null); session.origenesExcluidos = Object.create(null);
                run(session, function () { return consultar(session, 1); }); return;
            }
            if (name === "verificar-referencia") { cerrar(true); verify(); return; }
            if (name === "etapa" && !model.confirmacionIncierta) { model.etapa = value; refresh(session); return; }
            if (name === "perfil") {
                if (!validId(value)) { session.operation.limpiarPerfil(); model.perfil = null; }
                else { session.operation.seleccionarPerfil(value); model.perfil = model.perfiles.filter(function (p) { return p.VersionId === value; })[0]; }
                model.fechaInicialImportacion=null;model.fechaImportacionPersistida=null;model.fechaImportacionError=null;
                model.plan = null; model.confirmable = false; refresh(session); return;
            }
            if(name==="fecha-importacion" && !model.loteId && requiereFechaImportacion(model.perfil)){
                if(value && !fechaImportacionValida(value)){model.fechaImportacionError="Elige una fecha inicial válida.";refresh(session);return;}
                session.operation.seleccionarFechaImportacion(value);model.fechaInicialImportacion=value || null;model.fechaImportacionPersistida=null;model.fechaImportacionError=null;
                model.plan=null;model.confirmable=false;model.etapa=1;refresh(session);return;
            }
            if (name === "agregar") { session.picker.abrir(); return; }
            if (name === "reseleccionar") {
                session.expected = archivoConocido(session,value);
                if (!session.expected || (session.expected.estadoRecepcion !== "PENDIENTE" && !reenvioRecepcionDisponible(model,session.expected)) || session.expected.estado !== "NO_INICIADO" || session.expected.tieneIntentoActivo) { return; }
                session.view.reselector.value = ""; session.view.reselector.click(); return;
            }
            if (name === "quitar-raiz" || name === "quitar-archivo") { session.inventory[name === "quitar-raiz" ? "quitarRaiz" : "quitarArchivo"](value); return; }
            var pagers = {"pagina-raices":"paginaRaices", "pagina-archivos":"paginaArchivos", "pagina-incidencias":"paginaIncidencias", "pagina-valores":"paginaValores", "pagina-raices-revision":"paginaRaicesRevision"};
            if (pagers[name]) { model[pagers[name]] = value; refresh(session); return; }
            if (name === "mas-perfiles") {
                run(session, function () { return session.api.invocar("ListarPerfilesImportacion", {nivelRef:model.contexto.nivelRef, pagina:model.paginaPerfiles + 1, tamanoPagina:50}).then(function (page) {
                    if (active !== session) { return; }
                    if (!profilePage(page) || page.pagina !== model.paginaPerfiles + 1) { throw new Error("RESPUESTA_INVALIDA"); }
                    model.paginaPerfiles = page.pagina; model.masPerfiles = page.puedeHaberMas;
                    page.perfiles.forEach(function (p) { if (!model.perfiles.some(function (old) { return old.VersionId === p.VersionId; })) { model.perfiles.push(p); } });
                }); }); return;
            }
            if (name === "preparar" || name === "continuar-preparacion") {
                if(requiereFechaImportacion(model.perfil) && !fechaImportacionValida(model.fechaInicialImportacion)){model.fechaImportacionError="Elige la fecha inicial de los expedientes antes de revisar.";refresh(session);return false;}
                var resumablePreparation=!!(session.preparacionSegmentada&&session.ticketPreparacion&&session.operation.vigente(session.ticketPreparacion));
                if(name==='continuar-preparacion'&&!resumablePreparation){return false;}
                if(name==='preparar'&&resumablePreparation){name='continuar-preparacion';}
                model.faseSolicitud = "PrepararPlan";
                run(session, function () {
                    var resume=name==='continuar-preparacion' && session.preparacionSegmentada;
                    if(!resume){if(session.preparacionSegmentada){session.preparacionSegmentada.destruir();}session.preparacionSegmentada=null;model.progresoPreparacion=null;model.plan=null;model.confirmable=false;session.ticketPreparacion=session.operation.iniciarPreparacion();}
                    var ticket=session.ticketPreparacion,request=ticket.manifiesto;
                    request.nivelRef=model.contexto.nivelRef;request.versionId=ticket.versionId;
                    var hint=Number(host.getAttribute('data-maximo-json'));
                    var useParts=!!segmentado && host.getAttribute('data-preparacion-segmentada')==='2' && (request.archivos.length>100 || Number.isSafeInteger(hint)&&hint>0&&JSON.stringify({solicitud:request}).length>hint);
                    if(useParts && !session.preparacionSegmentada){session.preparacionSegmentada=segmentado.crear({api:session.api,solicitud:request,maximoJson:hint,clave:key().slice(4),vigente:function(){return active===session&&session.model===model&&session.operation.vigente(ticket);},cambiar:function(value){if(active===session&&session.model===model){model.progresoPreparacion=value;if(value.preparacionId){host.doc120PreparacionPendiente=value.preparacionId;save();}refresh(session);}}});}
                    var pending=session.preparacionSegmentada?session.preparacionSegmentada.iniciar():session.api.invocar('PrepararPlan',request);
                    return pending.then(function(plan){
                        if(active!==session||!session.operation.vigente(ticket)){return;}
                        if(!preparation(plan,model.contexto.nivelRef) || requiereFechaImportacion(model.perfil) && plan.fechaInicialImportacion!==ticket.fechaInicialImportacion){throw new Error('RESPUESTA_INVALIDA');}
                        model.fechaImportacionPersistida=plan.fechaInicialImportacion || null;
                        model.confirmable=session.operation.registrarPreparacion(ticket,plan);model.plan=plan;model.etapa=2;model.paginaIncidencias=model.paginaValores=model.paginaRaicesRevision=1;model.progresoPreparacion=null;
                        if(session.preparacionSegmentada){session.preparacionSegmentada.destruir();session.preparacionSegmentada=null;}
                        model.tipoMensaje=model.confirmable?'EXITO':'AVISO';model.mensaje=(model.confirmable?'Revisión preparada. Comprueba las carpetas y sus datos antes de importar.':'La revisión necesita correcciones. Consulta las incidencias de cada carpeta o archivo.')+' Todavía no se enviaron archivos ni se crearon expedientes.';
                    });
                });return;
            }
            var coordinatedStart = name === "confirmar-importar";
            if (name === "confirmar" || coordinatedStart) {
                model.faseSolicitud = "ConfirmarPlan";
                if (!model.confirmable || model.confirmacionIncierta) { return; }
                run(session, function () {
                    var request = session.operation.referenciaConfirmacion(); request.claveConfirmacion = key();
                    var expectedPlan = request.planId, expectedLevel = model.contexto.nivelRef; session.confirming = request;
                    host.doc111ConfirmacionPendiente = {planId:expectedPlan}; save();
                    return session.api.invocar("ConfirmarPlan", request).then(function (result) {
                        if (!result || !validId(result.loteId) || result.planId !== expectedPlan || result.nivelRef !== expectedLevel) { var bad = new Error("RESPUESTA_INVALIDA"); bad.resultadoIncierto = true; throw bad; }
                        host.doc111UltimoLote = {loteId:result.loteId, nivelRef:result.nivelRef}; host.doc111ConfirmacionPendiente = null; host.doc120PreparacionPendiente=null; session.confirming = null; save(); sync();
                        if (active !== session) { return; } model.loteId = result.loteId; session.loteOriginal = result.loteId; model.etapa = 3; model.mensaje = "Plan confirmado en el lote " + result.loteId + ". La importación puede continuar con sus operaciones verificadas."; return consultar(session, 1).catch(function (error) { error.lecturaPosterior = true; error.fase = "ConfirmarPlan"; throw error; });
                    }).catch(function (error) {
                        if (session.confirming && error.resultadoIncierto) { host.doc111ConfirmacionPendiente = session.confirming; model.confirmacionIncierta = true; error.planPendiente = session.confirming.planId; }
                        else if (session.confirming) { host.doc111ConfirmacionPendiente = null; }
                        save(); sync();
                        session.confirming = null; throw error;
                    });
                }).then(function(ok){if(ok&&coordinatedStart&&active===session&&model.loteId&&!model.confirmacionIncierta){iniciarCoordinacion(session);}}); return;
            }
            if (name === "consultar" || name === "pagina-resultados") { run(session, function () { return consultar(session, name === "consultar" ? (model.resultados ? model.resultados.pagina : 1) : value); }); return; }
            if (["filtrar-resultados", "limpiar-resultados", "filtrar-raices", "limpiar-raices"].indexOf(name) !== -1) {
                var rootsFilter = name === "filtrar-raices" || name === "limpiar-raices", filters = {}, currentPage = model.resultados ? model.resultados.pagina : 1;
                if (name.indexOf("filtrar-") === 0 && value && typeof value === "object") {
                    (rootsFilter ? ["estado"] : ["raizId", "estado", "estadoRecepcion"]).forEach(function (key) {
                        if (typeof value[key] === "string" && value[key].trim().length) { filters[key] = value[key].trim(); }
                    });
                }
                model[rootsFilter ? "filtrosRaices" : "filtrosArchivos"] = filters;
                if (rootsFilter) { model.paginaRaicesResultado = 1; }
                run(session, function () { return consultar(session, rootsFilter ? currentPage : 1); }); return;
            }
            if (name === "pagina-raices-resultado") { model.paginaRaicesResultado = value; run(session, function () { return consultar(session, model.resultados.pagina); }); return; }
            if (name === "fase" || name === "reconciliar" || name === "cerrar-reserva" || name === "detener") {
                var row, phase, kind;
                if (name === "detener") {
                    if (!model.estado || model.estado.accionesPermitidas.indexOf("SOLICITAR_DETENCION") === -1 || model.mutacionIncierta) { return; }
                } else {
                    if (!value || !["RAICES", "ARCHIVOS"].some(function (type) { return type === value.tipo; })) { return; }
                    kind = value.tipo === "RAICES"; phase = name === "reconciliar" ? "RECONCILIAR" : name === "cerrar-reserva" ? "CERRAR_RESERVA" : value.fase;
                    var resourcePage = kind ? model.raices : model.resultados;
                    row = resourcePage && resourcePage.elementos.filter(function (r) { return r.recursoId === value.id; })[0];
                    if (accionesRecurso(model, row, kind).indexOf(phase) === -1) { return; }
                    if (phase === "RETOMAR_CREACION" && !deps.confirm("Se retomará la creación del expediente en esta importación, conservando los archivos recibidos." + (model.estado.detencionSolicitada === true ? " También se levantará la detención que acabas de consultar." : "") + " ¿Retomar creación?")) { return; }
                    if (name === "cerrar-reserva") {
                        if (!deps.confirm("El servidor comprobará que el guardado de este archivo no haya comenzado. Solo en ese caso liberará su reserva. Se conservarán el PDF recibido, los datos y el expediente."+(model.estado.detencionSolicitada===true?" El lote seguirá detenido; recuperar este archivo no reanuda la importación.":" Después podrás reintentar el guardado; no se realizará automáticamente.")+" ¿Recuperar este archivo?")) { return; }
                        invalidarCoordinacion(session);model.coordinacion=null;
                    }
                }
                model.detalleErrorOperacion=null;
                model.ultimaOperacion = {loteId:model.loteId,tipo:kind ? "RAICES" : "ARCHIVOS",recursoId:row && row.recursoId || null,fase:name === "detener" ? "DETENCION" : phase,estado:"SOLICITANDO"};
                model.faseSolicitud = phase || "DETENCION";
                run(session, function () {
                    var operation = name === "detener" ? "SolicitarDetencion" : name === "reconciliar" ? "ReconciliarRecurso" : name === "cerrar-reserva" ? "CerrarReservaSinInicio" : "AvanzarLote";
                    var request = {loteId:model.loteId, revisionEsperada:name === "fase" ? row.revision : model.estado.revision};
                    if (name === "fase") { request.recursoId = row.recursoId; request.fase = phase; request.claveOperacion = key(); }
                    if (phase === "RETOMAR_CREACION") { request.intentoId = row.intentoActivoId; request.revisionLoteEsperada = model.estado.revision; request.levantarDetencion = model.estado.detencionSolicitada === true; }
                    if (name === "reconciliar" || name === "cerrar-reserva") { request.intentoId = row.intentoActivoId; }
                    return session.api.invocar(operation, request).then(function (result) {
                        if (active !== session) { return; }
                        if (name === "reconciliar" && result && result.loteId === model.loteId && result.intentoId === row.intentoActivoId && result.resuelta === false && result.estado === "INCIERTO") { model.ultimaOperacion.estado = "SIN_RESOLVER"; model.mensaje = "La verificación no pudo confirmar el resultado del intento. Se conserva el bloqueo sin repetir efectos."; return consultar(session, model.resultados.pagina); }
                        if (!result || result.loteId !== model.loteId || (name === "fase" && (result.fase !== phase || result.estado !== "CONFIRMADO" || (kind ? result.raizId : result.archivoId) !== row.recursoId)) || (name === "reconciliar" && (result.intentoId !== row.intentoActivoId || result.resuelta !== true || result.estado !== "CONFIRMADO")) || (name === "cerrar-reserva" && (result.intentoId !== row.intentoActivoId || result.archivoId !== row.recursoId || result.raizId !== row.raizId || result.fase !== "ALMACENAR" || result.codigo !== "RESERVA_CERRADA_SIN_INICIO" || result.resuelta !== true || result.estado !== "CONFIRMADO" || result.documentoId || result.inventarioId)) || (name === "detener" && result.detencionSolicitada !== true && ["COMPLETADO", "FALLIDO"].indexOf(result.estado) === -1)) {
                            var invalid = new Error("RESPUESTA_INVALIDA"); invalid.resultadoIncierto = true; throw invalid;
                        }
                        model.ultimaOperacion.estado = "CONFIRMADA";
                        if(name === "cerrar-reserva"){model.ultimaOperacion.codigo=result.codigo;}
                        model.ultimaOperacion.resultadoConfirmado = {};
                        ["intentoId","expedienteId","relacionNivelId","documentoId","inventarioId","gabineteId"].forEach(function (field) { if (validId(String(result[field]))) { model.ultimaOperacion.resultadoConfirmado[field] = String(result[field]); } });
                        model.mensaje = phase === "MATERIALIZAR_VALORES" ? "Índices preparados para el archivo " + row.recursoId + ". Todavía falta almacenar el documento; utiliza Almacenar archivo cuando esté disponible." : phase === "ALMACENAR" ? "Almacenamiento confirmado para el archivo " + row.recursoId + ". Consulta el estado de la carpeta y del lote para revisar sus pendientes." : ["CREAR_EXPEDIENTE","RETOMAR_CREACION"].indexOf(phase) !== -1 ? "Creación confirmada para la carpeta " + row.recursoId + ". Continúa con Preparar índices en los archivos disponibles; no se almacenan automáticamente." : "Operación confirmada. Consulta el estado actualizado.";
                        if(name === "cerrar-reserva"){model.mensaje="Reserva liberada sin iniciar el guardado. El archivo todavía no se ha almacenado."+(model.estado.detencionSolicitada===true?" El lote sigue detenido; la recuperación no reanuda el proceso.":" Consulta su siguiente acción disponible para continuar.");}
                        return consultar(session, model.resultados.pagina);
                    }).catch(function (error) { error.fase = phase; if (["CONFIRMADA","SIN_RESOLVER"].indexOf(model.ultimaOperacion.estado) !== -1) { error.lecturaPosterior = model.ultimaOperacion.estado === "CONFIRMADA"; model.mutacionIncierta = true; throw error; } model.mutacionIncierta = true; model.ultimaOperacion.estado = "SIN_CONFIRMAR"; model.ultimaOperacion.codigo = /^[A-Z][A-Z0-9_]{0,63}$/.test(error.codigo || "") ? error.codigo : "RESPUESTA_NO_CONFIRMADA"; model.ultimaOperacion.operacionId = error.operacionId || null; model.ultimaOperacion.intentoId = error.intentoId || row && row.intentoActivoId || null; if(row && session.api.detalleOperacion){model.detalleErrorOperacion=session.api.detalleOperacion(error,{tipo:kind?'RAICES':'ARCHIVOS',id:row.recursoId,fase:phase,nombre:row.nombre,rutaRelativa:row.rutaRelativa});} throw error; });
                }); return;
            }
            if (name === "enviar") {
                model.faseSolicitud = "RECEPCION";
                if (!model.puedeEnviar) { return; }
                run(session, function () {
                    var items = model.resultados.elementos.filter(function (f) { return (f.estadoRecepcion === "PENDIENTE" || reenvioRecepcionDisponible(model,f)) && f.estado === "NO_INICIADO" && !f.tieneIntentoActivo && (!session.origenesExcluidos[f.recursoId] && (session.reselected[f.recursoId] || (!model.consulta && session.inventory.obtenerFile(f.idCliente)))); }).map(function (f) {
                        var file = !session.origenesExcluidos[f.recursoId] && (session.reselected[f.recursoId] || (!model.consulta && session.inventory.obtenerFile(f.idCliente)));
                        if (session.reselected[f.recursoId]) { validarReseleccion(f, file,reenvioRecepcionDisponible(model,f)?capacidadRecepcion(model,f):null); }
                        if (file.name !== f.nombre || String(file.size) !== f.bytesPrevistos) { throw new Error("CONTENIDO_DISTINTO"); }
                        return {file:file, solicitud:{loteId:model.loteId, archivoId:f.recursoId, claveIntento:key()}};
                    });
                    var confirmedCount = 0, queue = session.api.enviarCola(items, function (item, progress) { if (active === session) { model.mensaje = "Enviando archivo " + (items.indexOf(item) + 1) + " de " + items.length + " de esta página filtrada: " + item.file.name + ". Transferencia: " + progress.enviados + " de " + progress.total + " bytes de solicitud enviados. La recepción no implica almacenamiento documental."; refresh(session); } });
                    session.envioActual = queue;
                    return queue.then(function (receipts) {
                        if (session.envioActual === queue) { session.envioActual = null; }
                        confirmedCount = receipts.length; model.recepcionesConfirmadas = receipts;
                        return consultar(session, model.resultados.pagina).catch(function (error) { error.lecturaPosterior = true; error.totalRecibidos = confirmedCount; error.fase = "RECEPCION"; throw error; });
                    }).then(function () { if (active === session) { model.mensaje = "Recepción confirmada para " + (confirmedCount === items.length ? String(confirmedCount) : confirmedCount + " de " + items.length) + " archivos de esta página filtrada. Continúa con las acciones disponibles; todavía no implica almacenamiento documental."; } }).catch(function (error) { if (session.envioActual === queue) { session.envioActual = null; } model.mutacionIncierta = true; throw error; });
                }); return;
            }
            if (name === "exportar") {
                if (!model.resultados || !session.consultaArchivos) { return; }
                run(session, function () { return session.api.invocar("ExportarPaginaLote", Object.assign({}, session.consultaArchivos)).then(function (result) {
                    if (active !== session || !result || typeof result.contenido !== "string") { return; }
                    var url = deps.URL.createObjectURL(new deps.Blob([result.contenido], {type:"text/csv;charset=utf-8"})); session.urls.push(url);
                    var anchor = host.ownerDocument.createElement("a"); anchor.href = url; anchor.download = "importacion-" + model.loteId + "-pagina-" + model.resultados.pagina + ".csv"; host.appendChild(anchor); anchor.click(); anchor.remove();
                    session.timers.push(deps.setTimeout(function () { deps.URL.revokeObjectURL(url); session.urls = session.urls.filter(function (item) { return item !== url; }); }, 1000));
                }); });
            }
        }
        function modeloInicial(resume) {
            return {etapa:resume ? 3 : 0, busy:false, contexto:null, perfiles:[], perfil:null, paginaPerfiles:1, masPerfiles:false, paginaRaices:1, paginaArchivos:1, paginaIncidencias:1, paginaValores:1, paginaRaicesResultado:1, confirmable:false, loteId:resume ? resume.loteId : null, manifiesto:{raices:[], archivos:[]}};
        }
        function abrir(resume, explicitLevel) {
            if (active || opening) { if (active && active.view.enfocar) { active.view.enfocar(); } return; }
            var requestedLevel = explicitLevel === undefined ? host.getAttribute("data-nivel") : explicitLevel;
            if (!resume && (host.doc111ConfirmacionPendiente || !validId(requestedLevel))) { errorApertura = host.doc111ConfirmacionPendiente ? "Verifica la confirmación pendiente antes de importar." : "Selecciona un nivel para importar carpetas."; sync(); return; }
            var returnFocus = host.ownerDocument && host.ownerDocument.activeElement; errorApertura = ""; opening = true; sync();
            var session = {inventory:deps.InventarioImportacion.crear(), reselected:Object.create(null), origenesExcluidos:Object.create(null), urls:[], timers:[], confirming:null, scope:host.getAttribute("data-recuperacion"), returnFocus:returnFocus};
            try { session.api = deps.ImportacionCarpetasApi.crear({url:host.getAttribute("data-api"), uploadUrl:host.getAttribute("data-upload"), token:host.getAttribute("data-token"), maximoJsonSolicitud:Number(host.getAttribute("data-maximo-json"))}); }
            catch (error) { opening = false; errorApertura = message(error); sync(); return; }
            session.operation = crear(session.inventory);
            session.model = modeloInicial(resume);
            session.model.consulta = !!(modern && resume); session.model.referencia = resume && resume.loteId || "";
            if (resume && resume.consulta) { session.model.etapa = -1; session.model.consulta = true; }
            // La ventana solo se monta tras resolver el destino autorizado.
            active = session; session.view = {render:function () {}, destruir:function () {}}; session.picker = {destruir:function () {}}; session.unsubscribe = function () {};
            run(session, function () {
                if (resume) {
                    if(resume.consultaPlanId){return consultarConfirmacionEnSesion(session,resume.consultaPlanId);}
                    if(resume.buscarUltimo){return buscarUltimo(session).then(function(id){if(active!==session||!id){return;}session.model.loteId=id;session.model.referencia=id;session.model.etapa=3;return consultar(session,1);});}
                    return resume.consulta ? Promise.resolve() : consultar(session, 1);
                }
                return session.api.invocar("AbrirImportacion", {nivelRef:requestedLevel}).then(function (result) {
                    if (active !== session) { return; }
                    if (!object(result) || result.nivelRef !== requestedLevel || typeof result.rutaCanonica !== "string" || !Array.isArray(result.perfiles) || !result.perfiles.every(profile) || (result.paginaPerfiles != null && (!object(result.paginaPerfiles) || typeof result.paginaPerfiles.puedeHaberMas !== "boolean"))) { throw new Error("RESPUESTA_INVALIDA"); }
                    session.model.contexto = result; session.model.perfiles = result.perfiles; session.model.masPerfiles = result.paginaPerfiles && result.paginaPerfiles.puedeHaberMas;
                });
            }).then(function () {
                if (active !== session) { return; }
                opening = false;
                if (active === session) {
                    if (!session.model.contexto && !session.model.consulta) { errorApertura = session.model.mensaje; cerrar(true); return; }
                    session.view = deps.ImportacionCarpetasVista.crear(host, function (name, value) { return action(session, name, value); });
                    try { session.picker = deps.InventarioImportacion.vincularSelector(session.view.picker, session.inventory, function (error) { session.model.mensaje = message(error); refresh(session); }); session.model.selectorDisponible = true; }
                    catch (_) { session.model.selectorDisponible = false; session.model.mensaje = "Este navegador no permite seleccionar carpetas."; }
                    session.unsubscribe = session.inventory.alCambiar(function () { session.model.plan = null; session.model.confirmable = false; session.model.fechaImportacionPersistida=null; refresh(session); }); refresh(session);
                    function reselect() {
                        try {
                            if (active !== session || session.model.busy || !session.view.reselector.files.length) { return; }
                            var current = session.expected && archivoConocido(session,session.expected.recursoId);
                            var file = validarReseleccion(current, session.view.reselector.files[0],reenvioRecepcionDisponible(session.model,current)?capacidadRecepcion(session.model,current):null);
                            session.reselected[current.recursoId] = file; delete session.origenesExcluidos[current.recursoId];
                            if(session.model.coordinacion&&session.model.coordinacion.estado==='needs-original'){invalidarCoordinacion(session);session.model.coordinacion=null;}
                            session.model.mensaje = "Archivo vinculado al pendiente " + current.recursoId + ". La selección no lo envía. Puedes continuar la importación desde el avance del lote o usar el envío individual disponible."; refresh(session);
                        } catch (error) { session.model.mensaje = message(error); refresh(session); }
                        finally { session.view.reselector.value = ""; session.expected = null; }
                    }
                    session.view.reselector.addEventListener("change", reselect);
                    function reselectFolder(){
                        var selected=Array.prototype.slice.call(session.view.reselectorCarpeta.files||[]),expected=session.expectedRootId;
                        session.view.reselectorCarpeta.value='';session.expectedRootId=null;
                        if(active!==session||session.model.busy||!selected.length||!expected){return;}
                        run(session,function(){return coordinacion(session).consultarInventario().then(function(snapshot){
                            if(active!==session){return;}var root=snapshot.raices.filter(function(row){return row.recursoId===expected;})[0];
                            if(!root){throw new Error('RESPUESTA_INVALIDA');}var report=segmentado.vincularOriginales(root,snapshot.archivos,selected,function(row){return reenvioRecepcionDisponible(Object.assign({},session.model,{estado:snapshot.estado}),row);});
                            snapshot.archivos.filter(function(row){return row.raizId===expected;}).forEach(function(row){delete session.reselected[row.recursoId];session.origenesExcluidos[row.recursoId]=true;});
                            Object.keys(report.vinculados).forEach(function(id){session.reselected[id]=report.vinculados[id];delete session.origenesExcluidos[id];});
                            invalidarCoordinacion(session);session.model.coordinacion=null;session.model.resumenVinculacion=report;
                            session.model.mensaje=Object.keys(report.vinculados).length+' originales vinculados; '+report.faltantes.length+' pendientes sin vincular, '+report.modificados.length+' modificados y '+report.ambiguos.length+' ambiguos. '+report.yaRecibidos+' ya recibidos se omitieron. Se compararon ruta, nombre, tamaño y fecha local; el contenido PDF se valida al recibir. No se enviaron archivos. Pulsa Continuar importación para procesar los pendientes vinculados.';
                        });});
                    }
                    if(session.view.reselectorCarpeta){session.view.reselectorCarpeta.addEventListener('change',reselectFolder);}
                    var unsubscribe = session.unsubscribe;
                    session.unsubscribe = function () { unsubscribe(); session.view.reselector.removeEventListener("change", reselect); if(session.view.reselectorCarpeta){session.view.reselectorCarpeta.removeEventListener("change",reselectFolder);} session.origenesExcluidos=Object.create(null); session.reselected = Object.create(null); };
                }
                sync();
            });
        }
        function open() { abrir(null); } function resume() { if(active){action(active,"consultar-ultimo");return;} abrir(host.doc111UltimoLote || {consulta:true,buscarUltimo:true}); }
        function consulta() { abrir({consulta:true}); }
        function manual() {
            if (!validId(manualInput.value)) { errorApertura = "Escribe una referencia de lote válida."; sync(); return; }
            abrir({loteId:manualInput.value});
        }
        function verify() {
            if (active || opening || !host.doc111ConfirmacionPendiente) { return; }
            var planId = host.doc111ConfirmacionPendiente.planId, found = false, openPlan = false; opening = true; errorApertura = ""; sync();
            try { verificationApi = deps.ImportacionCarpetasApi.crear({url:host.getAttribute("data-api"), uploadUrl:host.getAttribute("data-upload"), token:host.getAttribute("data-token")}); }
            catch (error) { opening = false; errorApertura = message(error); sync(); return; }
            verificationApi.invocar("ConsultarConfirmacionLote", {planId:planId}).then(function (result) {
                if (destroyed) { return; }
                result=normalizarDecisionConfirmacion(result,planId);
                if (result.confirmada) {
                    if (!validId(result.loteId)) { throw new Error("RESPUESTA_INVALIDA"); }
                    host.doc111UltimoLote = {loteId:result.loteId}; host.doc111ConfirmacionPendiente = null; save(); found = true;
                } else if(result.accionDisponible!=="DIAGNOSTICO"){openPlan=true;} else { errorApertura = "Todavía no hay una confirmación verificable. Puedes volver a consultar; la confirmación no se repetirá."; }
            }).catch(function (error) { errorApertura = message(error); }).then(function () {
                if (verificationApi) { verificationApi.cerrar(); verificationApi = null; } opening = false; sync(); if (found && !destroyed) { resume(); } else if(openPlan&&!destroyed){abrir({consulta:true,consultaPlanId:planId});}
            });
        }
        openButton.addEventListener("click", open); resumeButton.addEventListener("click", resume);
        if (verifyButton) { verifyButton.addEventListener("click", verify); } if (manualButton && manualInput) { manualButton.addEventListener("click", manual); }
        if (queryOpen) { queryOpen.addEventListener("click", consulta); }
        var instance = {abrir:function (level) { abrir(null, level); }, consultar:consulta, sincronizar:sync, cerrar:cerrar, destruir:function () { cerrar(true); destroyed = true; if (verificationApi) { verificationApi.cerrar(); } openButton.removeEventListener("click", open); resumeButton.removeEventListener("click", resume); if (verifyButton) { verifyButton.removeEventListener("click", verify); } if (manualButton) { manualButton.removeEventListener("click", manual); } if (queryOpen) { queryOpen.removeEventListener("click", consulta); [openButton,resumeButton,verifyButton].forEach(function (button) { if (button) { button.hidden = true; host.appendChild(button); } }); queryOpen.parentNode.remove(); } delete host.doc111Instancia; }};
        host.doc111Instancia = instance; sync(); return instance;
    }
    var mountedHost = null;
    function inicializar() {
        var host = env.document && env.document.getElementById("doc111-importacion");
        if (mountedHost && mountedHost !== host && mountedHost.doc111Instancia) { mountedHost.doc111Instancia.destruir(); }
        mountedHost = host; if (host) { montar(host); }
    }
    if (env.document) {
        var installed = false;
        function install() { inicializar(); if (!installed && env.Sys && env.Sys.Application) { installed = true; env.Sys.Application.add_load(inicializar); } }
        if (env.document.readyState === "loading") { env.document.addEventListener("DOMContentLoaded", install, {once:true}); } else { install(); }
    }
    return {crearReferenciasRecuperacionDocumento:crearReferenciasRecuperacionDocumento,normalizarReevaluacionValores:normalizarReevaluacionValores,capacidadReevaluacionValores:capacidadReevaluacionValores,validarResultadoReevaluacionValores:validarResultadoReevaluacionValores,normalizarRecuperacionCreacion:normalizarRecuperacionCreacion,capacidadCreacion:capacidadCreacion,normalizarDecisionConfirmacion:normalizarDecisionConfirmacion,normalizarRecuperacionRecepcion:normalizarRecuperacionRecepcion,capacidadRecepcion:capacidadRecepcion,reenvioRecepcionDisponible:reenvioRecepcionDisponible,validarResultadoRecepcion:validarResultadoRecepcion,crearReferenciasRecuperacionRecepcion:crearReferenciasRecuperacionRecepcion,crear:crear, crearReferencias:crearReferencias, validarReseleccion:validarReseleccion, crearCoordinacion:crearCoordinacion, politicaControles:politicaControles, accionesRecurso:accionesRecurso, bloqueoFlujo:bloqueoFlujo, asegurarMenu:asegurarMenu, rotularAccesoMenu:rotularAccesoMenu, montar:montar, inicializar:inicializar};
}));
