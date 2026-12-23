(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) { module.exports = factory(); }
    else { root.ImportacionCarpetasVista = factory(); }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";
    function ocupado(model) { return !!(model.busy || model.transicionPendiente || model.controles && model.controles.bloquearEdicion); }
    function cierrePendiente(model) {
        var state=model.estado,flow=model.coordinacion;
        return !!(state&&state.estado==='PENDIENTE_VERIFICACION'&&flow&&flow.enumeracionCompleta===true&&flow.loteId===state.loteId&&flow.revision===state.revision&&flow.totalArchivos>0&&flow.totalArchivos===state.totalArchivos&&flow.guardados===state.totalArchivos&&flow.pendientes===0);
    }
    function reservaLiberada(model, resource) {
        var last=model.ultimaOperacion;
        return !!(last && last.loteId===model.loteId && last.tipo==='ARCHIVOS' && last.recursoId===resource.recursoId && last.fase==='CERRAR_RESERVA' && last.estado==='CONFIRMADA' && last.codigo==='RESERVA_CERRADA_SIN_INICIO');
    }
    function encabezado(model) {
        var state=model.estado, flow=model.coordinacion, working=flow&&flow.activa||model.busy&&['RECEPCION','CREAR_EXPEDIENTE','RETOMAR_CREACION','MATERIALIZAR_VALORES','ALMACENAR'].indexOf(model.faseSolicitud)!==-1, labels={title:model.consulta?'Consultar importación':'Importar carpetas',copy:model.consulta||state?'Consulta los resultados y continúa solo cuando lo indiques.':'Convierte tus carpetas en expedientes, paso a paso.',section:'Estado de la importación'};
        if(!state){return labels;}
        if(state.estado==='COMPLETADO'){labels.title='Importación finalizada';labels.copy='Revisa los expedientes y documentos confirmados de este lote.';labels.section='Resultado del lote';}
        else if(model.transicionPendiente||flow&&flow.estado==='pausing'){labels.title=model.transicionPendiente&&model.transicionPendiente.accion==='cerrar'?'Pausando para salir':'Pausando importación';labels.copy='Se espera la respuesta actual. No se iniciará la siguiente operación.';labels.section='Pausa solicitada';}
        else if(model.cierreLoteEnCurso){labels.title='Verificando el cierre del lote';labels.copy='Se comprueban el expediente, los documentos y sus PDF. Espera la confirmación del servidor.';labels.section='Verificación integral';}
        else if(working){labels.title='Importando carpetas';labels.copy='Se procesan los pendientes del mismo lote. Puedes solicitar una pausa.';labels.section='Avance de la importación';}
        else if(!model.mutacionIncierta&&(state.estado==='DETENIDO'||state.detencionSolicitada)){labels.title='Lote detenido';labels.copy='Consulta las acciones disponibles para este lote antes de reanudar.';labels.section='Detención del lote';}
        else if(model.mutacionIncierta||model.bloqueoFlujo||flow&&flow.estado==='blocked'){labels.title='Revisar importación';labels.copy='Consulta el resultado y las acciones disponibles antes de continuar.';labels.section='Resultado por revisar';}
        else if(cierrePendiente(model)){labels.title='Documentos guardados; cierre pendiente';labels.copy='Todos los documentos figuran guardados. El servidor mantiene pendiente la verificación del cierre del lote.';labels.section='Cierre pendiente de verificación';}
        else if(model.originalLocalPendiente||flow&&['paused','needs-original','awaiting-decision'].indexOf(flow.estado)!==-1){labels.title='Importación en pausa';labels.copy='Lo recibido y guardado se conserva. Revisa cómo continuar este lote.';labels.section='Avance conservado';}
        return labels;
    }
    function crear(host, action) {
        var doc = host.ownerDocument, previousFocus = doc.activeElement, previousOverflow = doc.body.style.overflow;
        doc.body.style.overflow = "hidden";
        function node(tag, text, style) { var n = doc.createElement(tag); if (text !== undefined) { n.textContent = String(text); } if (style) { n.className = style; } return n; }
        function button(text, name, value, disabled) { var b = node("button"); var glyph = {agregar:"folder",enviar:"upload",exportar:"download",consultar:"refresh",cerrar:"close",ayuda:"info",preparar:"arrow",confirmar:"arrow",reseleccionar:"document",reconciliar:"refresh","cerrar-reserva":"refresh"}[name] || (name === "fase" ? ["CREAR_EXPEDIENTE","RETOMAR_CREACION"].indexOf(value.fase) !== -1 ? "folder" : "document" : null); if (glyph) { b.appendChild(icon(glyph)); } var visibleText = text; if (["fase","reconciliar","cerrar-reserva","reseleccionar"].indexOf(name) !== -1) { visibleText = text.replace(/ [0-9]+$/,""); b.setAttribute("aria-label",text); } var label = node("span",visibleText); if (name === "ayuda") { label.className = "doc111-help-text"; } b.appendChild(label); b.type = "button"; b.setAttribute("data-doc111-action", name); b.doc111Value = value; b.disabled = !!disabled; return b; }
        function add(parent) { Array.prototype.slice.call(arguments, 1).forEach(function (n) { if (n) { parent.appendChild(n); } }); return parent; }
        function icon(name) {
            var paths = {folder:["M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"],upload:["M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"],check:["m5 12 4 4L19 6"],info:["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18","M12 11v6m0-10v1"],close:["m6 6 12 12M18 6 6 18"],lock:["M5 10h14v11H5Z","M8 10V7a4 4 0 0 1 8 0v3"],download:["M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"],document:["M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z","M14 3v6h6M8 13h8m-8 4h6"],arrow:["M4 12h16m-6-6 6 6-6 6"],refresh:["M20 7v5h-5M4 17v-5h5","M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1"]},svg = doc.createElementNS("http://www.w3.org/2000/svg","svg");
            svg.setAttribute("class","icon"); svg.setAttribute("viewBox","0 0 24 24"); svg.setAttribute("fill","none"); svg.setAttribute("stroke","currentColor"); svg.setAttribute("stroke-width","1.7"); svg.setAttribute("stroke-linecap","round"); svg.setAttribute("stroke-linejoin","round"); svg.setAttribute("aria-hidden","true"); (paths[name] || paths.info).forEach(function (path) { var p = doc.createElementNS(svg.namespaceURI,"path"); p.setAttribute("d",path); svg.appendChild(p); }); return svg;
        }
        function badge(text,kind) { return node("span",text,"tag" + (kind ? " " + kind : "")); }
        function bytes(value) { var n = Number(value); return Number.isFinite(n) && n >= 0 ? n < 1024 ? n + " bytes" : (n / (n < 1048576 ? 1024 : 1048576)).toLocaleString("es-CO",{maximumFractionDigits:1}) + (n < 1048576 ? " KB" : " MB") : "Tamaño no disponible"; }
        function stats(parent,items) { var group = node("div",undefined,"stats"); items.forEach(function (v) { group.appendChild(add(node("div",undefined,"stat"),node("strong",v[0]),node("span",v[1]))); }); parent.appendChild(group); }
        function sectionHead(label,copy,step) { var h = node("div",undefined,"section-head"); add(h,add(node("div"),node("h3",label),node("p",copy)),step ? badge("Paso " + step + " de 3","blue") : null); content.appendChild(h); }
        function disclosure(parent,keyName,label,initial) { var d = node("details",undefined,"disclosure"), body = node("div",undefined,"detail-body"); d.setAttribute("data-doc111-panel",keyName); d.open = Object.prototype.hasOwnProperty.call(panelState,keyName) ? panelState[keyName] : !!initial; add(d,node("summary",label),body); parent.appendChild(d); return body; }
        function queryForm(parent,model) { var form = node("div",undefined,"doc111-query"), label = node("label","Referencia del lote"), input = node("input"); form.setAttribute("data-doc111-query-form",""); input.type = "text"; input.inputMode = "numeric"; input.maxLength = 10; input.autocomplete = "off"; input.setAttribute("aria-label","Referencia del lote"); input.setAttribute("data-doc111-reference",""); input.setAttribute("data-doc111-lote",""); input.value = model.referencia || ""; input.disabled = ocupado(model); label.appendChild(input); var submit = button("Consultar referencia","consultar-referencia",null,ocupado(model)); submit.className = "primary"; submit.setAttribute("data-doc111-consultar",""); add(form,label,node("p","La consulta conserva el destino original y comprueba la autorización vigente.","small muted"),submit); parent.appendChild(form); return input; }
        function openQuery() { var inline = content.querySelector("[data-doc111-reference]"); if (inline) { inline.focus(); return; } queryPurpose='reference';queryReturnFocus = doc.activeElement; queryTitle.textContent = "Consultar importación"; queryBody.textContent = ""; var input = queryForm(queryBody,currentModel); queryModal.showModal(); input.focus(); }
        function closeQuery() { if (queryModal.open) { queryModal.close(); } var returnTo = queryReturnFocus && queryReturnFocus.isConnected ? queryReturnFocus : shortcuts.querySelector('[data-doc111-action="abrir-consulta"]'); if (returnTo && !returnTo.disabled) { returnTo.focus(); } }
        function shortcutsRender(model) {
            var policy=model.controles || {puedeNavegar:!ocupado(model) || !!(model.coordinacion&&model.coordinacion.activa),consultarConPausa:!!(model.coordinacion&&model.coordinacion.activa)};
            var prefix=policy.consultarConPausa?'Pausar y consultar ':'Consultar ';
            shortcuts.textContent = "";
            var intro=add(node("div"),node("strong","Importación"),node("span","Consultas disponibles sin preparar otra importación","small muted")),access=node("div");
            add(access,button(prefix+'importación',"abrir-consulta",null,!policy.puedeNavegar),button(prefix+'último lote'+(model.ultimoLoteId?' '+model.ultimoLoteId:''),"consultar-ultimo",null,!policy.puedeNavegar));
            access.lastChild.className='subtle';if(!model.ultimoLoteId){access.lastChild.title='Busca la última importación de tu cuenta en esta empresa; no requiere seleccionar un perfil.';}
            if(model.preparacionPendienteId){access.appendChild(button('Consultar revisión pendiente','consultar-preparacion',null,ocupado(model)));}
            if(model.planPendienteId){access.appendChild(button('Verificar confirmación pendiente','verificar-referencia',null,ocupado(model)));}
            if(model.puedeVolverImportacion){access.appendChild(button('Volver a mi importación','volver-importacion',null,ocupado(model)));}
            add(shortcuts,intro,access);
        }
        function organizeFooter() { var left = node("div",undefined,"footer-left"), right = node("div",undefined,"footer-right"); Array.prototype.slice.call(footer.children).forEach(function (n) { if (n.tagName === "P") { n.className = "footer-hint"; left.appendChild(n); } else if (n.getAttribute("data-doc111-action") === "exportar") { left.insertBefore(n,left.firstChild); } else { if (n.classList.contains("primary")) { var glyph = n.querySelector("svg"); if (glyph) { glyph.remove(); } n.appendChild(icon("arrow")); } right.appendChild(n); } }); add(footer,left,right); }
        function phaseList(parent,resource,isRoot,model) { var root = isRoot ? resource : model.raices && model.raices.elementos.filter(function (r) { return r.recursoId === resource.raizId; })[0], created = !!root && (root.estado === "EXPEDIENTE_CONFIRMADO" || !!root.expedienteId && ["COMPLETADA","PARCIAL"].indexOf(root.estado) !== -1), flags = [isRoot ? resource.recepcionListaParaCrear === true || created || ["CREANDO","INCIERTO"].indexOf(resource.estado) !== -1 : resource.estadoRecepcion === "RECIBIDO",created,!isRoot && resource.valoresEfectivosFijados === true,!isRoot && !!resource.documentoId && ["ALMACENADO","COMPLETADO"].indexOf(resource.estado) !== -1], first = isRoot && created ? -1 : flags.indexOf(false), list = node("ol",undefined,"phase-list"); list.setAttribute("aria-label","Avance del recurso; datos y guardado corresponden al archivo"); [isRoot ? "Recepción requerida" : "Envío","Expediente","Datos","Guardado"].forEach(function (name,i) { list.appendChild(add(node("li",undefined,flags[i] ? "phase-done" : i === first ? "phase-current" : ""),node("span",flags[i] ? "✓" : i+1,"phase-dot"),node("span",name))); }); parent.appendChild(list); }

        var overlay = node("div", undefined, "doc111-overlay"), dialog = node("section", undefined, "doc111-dialog");
        dialog.setAttribute("role", "dialog"); dialog.setAttribute("aria-modal", "true"); dialog.setAttribute("aria-labelledby", "doc111-title"); dialog.tabIndex = -1;
        var shortcuts = node("section",undefined,"query-shortcuts doc111-shortcuts"), sheet = node("div",undefined,"sheet doc111-sheet"), head = node("header",undefined,"sheet-head doc111-head"), heading = node("div",undefined,"heading"), title = node("h2","Importar carpetas","doc111-title"); title.id = "doc111-title"; shortcuts.setAttribute("aria-label","Consultas de importación");
        var tools = node("div",undefined,"heading-tools"), close = button("Cerrar","cerrar"); close.className = "subtle"; close.querySelector("span").className = "sr-only"; close.setAttribute("aria-label","Cerrar"); var help = button("Cómo funciona","ayuda"); help.className = "subtle"; help.setAttribute("aria-label","Cómo funciona"); var subtitle=node("p","Convierte tus carpetas en expedientes, paso a paso."); add(tools,help,close); add(heading,add(node("div"),title,subtitle),tools); head.appendChild(heading); add(dialog,shortcuts,sheet); sheet.appendChild(head);
        var destination = node("div", "", "contextbar doc111-destino"); head.appendChild(destination);
        var steps = node("ol", undefined, "steps doc111-steps"); steps.setAttribute("aria-label", "Etapas de importación");
        ["Seleccionar", "Revisar", "Importar"].forEach(function (text,index) { steps.appendChild(add(node("li"),add(node("span",undefined,"step"),node("span",index+1,"step-num"),node("span",text)))); }); head.appendChild(steps);
        var notice = node("p", "", "doc111-notice"); notice.setAttribute("role", "status"); notice.setAttribute("aria-live", "polite");
        var panelState = {}, filterDrafts = {}, filterSources = {}, lastLot = null, pendingFocus = null, selectedResource = null, currentModel, queryReturnFocus, queryPurpose, viewStates = Object.create(null), viewKey = null;
        var layout = node("div", undefined, "doc111-layout"), content = node("div", undefined, "doc111-content"), summary = node("aside", undefined, "doc111-summary");
        var configuration = node("details", undefined, "disclosure doc111-configuration"); configuration.setAttribute("data-doc111-panel", "configuracion"); configuration.appendChild(node("summary", "Detalles de configuración")); summary.className += " detail-body"; configuration.appendChild(summary); summary.setAttribute("aria-label", "Configuración e inventario"); layout.appendChild(content); layout.appendChild(configuration); var scroll = node("div",undefined,"doc111-scroll"); add(scroll,notice,layout); sheet.appendChild(scroll);
        sheet.insertBefore(notice,scroll);
        var footer = node("footer", undefined, "actionbar doc111-actionbar"), feedback = node("p", "", "query-feedback doc111-feedback"); feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite"); sheet.appendChild(footer);
        var queryModal = node("dialog",undefined,"doc111-query-modal"), queryTitle = node("h2","Consultar importación"), queryBody = node("div",undefined,"modal-body"), modalHead = node("div",undefined,"modal-head"); queryTitle.id = "doc111-query-title"; queryModal.setAttribute("aria-labelledby",queryTitle.id); add(modalHead,queryTitle,button("Cerrar consulta","cerrar-consulta")); add(queryModal,modalHead,queryBody); dialog.appendChild(queryModal);
        var decisionModal=node('dialog',undefined,'doc120-original-modal'),decisionTitle=node('h2','El original de este archivo no está disponible'),decisionBody=node('div',undefined,'modal-body'),decisionKey=null,decisionReturnFocus=null;
        var closeModal=node('dialog',undefined,'doc120-original-modal doc120-close-modal'),closeTitle=node('h2','¿Cerrar esta importación?'),closeBody=node('div',undefined,'modal-body'),closeResolve=null,closePromise=null,closeReturnFocus=null;
        closeTitle.id='doc120-close-title';closeModal.setAttribute('aria-labelledby',closeTitle.id);closeModal.setAttribute('aria-describedby','doc120-close-description');add(closeModal,add(node('div',undefined,'modal-head'),closeTitle),closeBody);dialog.appendChild(closeModal);
        function resolverCierre(accepted,disposing){
            if(!closeResolve){return;}var resolve=closeResolve;closeResolve=null;closePromise=null;if(closeModal.open){closeModal.close();}
            if(!disposing){var focus=closeReturnFocus&&closeReturnFocus.isConnected&&!closeReturnFocus.disabled?closeReturnFocus:dialog;focus.focus();if(!accepted){decisionRender(currentModel);}}
            resolve(accepted);
        }
        function confirmarCierre(info){
            if(closePromise){return closePromise;}closeReturnFocus=doc.activeElement;closeBody.textContent='';
            var description=node('p');description.id='doc120-close-description';
            if(info.tipo==='PREPARACION'){
                closeTitle.textContent=info.activa?'¿Pausar la revisión y salir?':'¿Salir de esta revisión?';description.textContent=(info.vistaGuardada?'Conservas una revisión sin confirmar guardada con ':'Tienes ')+info.archivos+(info.archivos===1?' archivo seleccionado.':' archivos seleccionados.')+' Esta revisión todavía no está confirmada.';
                add(closeBody,description,node('p',info.activa?'Mientras decides, la revisión puede seguir avanzando. Al aceptar, se esperará la respuesta actual y se pausará antes de salir.':'Al salir se liberará la selección local.'),node('p','En esa revisión todavía no se enviaron PDF ni se crearon expedientes. Se conservarán los metadatos y las referencias que haya confirmado el servidor.'),node('p','Si permaneces en esta ventana, puedes continuar la misma revisión. Después de salir o recargar puede hacer falta seleccionar la carpeta y preparar una nueva revisión.'),add(node('div',undefined,'modal-actions'),button(info.activa?'Seguir revisando':'Volver a la revisión','cancelar-cierre'),button(info.activa?'Pausar y salir':'Salir de la revisión','confirmar-cierre')));
            }else if(info.tipo==='CONFIRMACION'){
                closeTitle.textContent='¿Salir mientras se confirma el plan?';description.textContent='La confirmación'+(info.planId?' del plan '+info.planId:'')+' puede continuar en el servidor.';
                add(closeBody,description,node('p','El proceso puede seguir avanzando mientras decides. Salir esperará la respuesta actual y no iniciará la siguiente operación.'),node('p','Se conservará el lote si queda confirmado o la referencia del plan si su resultado sigue pendiente. Consulta su estado antes de repetir una confirmación.'),node('p','Salir libera los archivos locales y no revierte operaciones del servidor.'),add(node('div',undefined,'modal-actions'),button('Seguir en la importación','cancelar-cierre'),button(info.activa?'Pausar y salir':'Salir y conservar referencia','confirmar-cierre')));
            }else{
                closeTitle.textContent=info.activa?'¿Pausar y salir de esta importación?':'¿Cerrar esta importación?';description.textContent=(info.vistaGuardada?'Conservas la vista guardada del lote ':'Lote ')+info.loteId+'. Los expedientes y documentos confirmados se conservan.';
                add(closeBody,description,node('p',info.activa?'Mientras decides, la importación sigue activa. Si eliges Pausar y salir, se esperará la respuesta de la operación actual y no se iniciará la siguiente.':'Cerrar conserva este lote; no inicia ni repite operaciones.'),node('p','Para retomarlo, usa Consultar último lote o Consultar importación con esta referencia y después Continuar importación cuando esté disponible. Los PDF locales pendientes pueden requerir que vuelvas a seleccionar su carpeta.'),node('p','Cerrar no cancela ni revierte operaciones del servidor. Si queda un resultado sin confirmar, consulta su estado antes de continuar.'),add(node('div',undefined,'modal-actions'),button(info.activa?'Seguir importando':'Volver a la importación','cancelar-cierre'),button(info.activa?'Pausar y salir':'Cerrar y conservar lote','confirmar-cierre')));
                var actions=closeBody.querySelector('.modal-actions');
                if(info.archivosRevisionGuardada){closeBody.insertBefore(node('p','También liberarás la selección de '+info.archivosRevisionGuardada+(info.archivosRevisionGuardada===1?' archivo':' archivos')+' de una revisión sin confirmar. Para recuperarla puede hacer falta seleccionar la carpeta y preparar una revisión nueva.'),actions);}
                if(info.loteGuardado){closeBody.insertBefore(node('p','También conservas la vista del lote '+info.loteGuardado+' guardada detrás de esta consulta. Sus resultados se mantienen; al salir se liberarán los originales locales asociados.'),actions);}
            }
            closePromise=new Promise(function(resolve){closeResolve=resolve;});if(queryModal.open){queryModal.close();}if(decisionModal.open){decisionModal.close();decisionKey=null;}closeModal.showModal();closeBody.querySelector('[data-doc111-action="cancelar-cierre"]').focus();return closePromise;
        }
        closeModal.addEventListener('cancel',function(event){event.preventDefault();event.stopPropagation();resolverCierre(false);});
        decisionTitle.id='doc120-original-title';decisionTitle.tabIndex=-1;decisionModal.setAttribute('aria-labelledby',decisionTitle.id);decisionModal.setAttribute('aria-describedby','doc120-original-description');decisionModal.setAttribute('data-doc120-unavailable','');add(decisionModal,add(node('div',undefined,'modal-head'),decisionTitle,button('Cerrar y pausar','pausar-revisar')),decisionBody);dialog.appendChild(decisionModal);
        decisionModal.addEventListener('cancel',function(event){event.preventDefault();event.stopPropagation();action('pausar-revisar');});
        function decisionRender(model){
            if(closeModal.open){return;}
            var flow=model.coordinacion,d=flow&&flow.estado==='awaiting-decision'&&flow.decision;
            if(!d){if(decisionModal.open){decisionModal.close();decisionKey=null;var focus=decisionReturnFocus&&decisionReturnFocus.isConnected?decisionReturnFocus:dialog;focus.focus();}return;}
            var key=d.archivoId+':'+d.fase+':'+d.causa;if(decisionKey===key&&decisionModal.open){return;}
            decisionKey=key;decisionReturnFocus=doc.activeElement;decisionBody.textContent='';
            decisionTitle.textContent=d.local?'Vuelve a vincular los PDF pendientes':'El original de este archivo no está disponible';
            var cause={ORIGINAL_LOCAL_NO_SELECCIONADO:'Este PDF todavía no se ha enviado y no está seleccionado en esta ventana. Al cerrar o recargar se libera la selección local; una consulta tampoco toma archivos de otra preparación.',ORIGINAL_AUSENTE:'El original recibido no se encuentra en el almacenamiento temporal del servidor.',ORIGINAL_ILEGIBLE:'El servidor no pudo leer el original temporal; revisa su disponibilidad y permisos de lectura.',ORIGINAL_ALTERADO:'El original recibido no coincide en tamaño, contenido o formato PDF con la recepción registrada.',ORIGINAL_NO_COMPROBADO:'No se pudo comprobar el original antes de iniciar el efecto.'}[d.causa]||'No se pudo comprobar el original.';
            var description=node('p',cause);description.id='doc120-original-description';var fields=node('dl',undefined,'doc120-operation-detail');
            [['Archivo',d.nombre],['Ruta dentro de la selección',d.rutaRelativa],['Fase',{RECEPCION:'Envío del PDF',CREAR_EXPEDIENTE:'Creación del expediente',ALMACENAR:'Guardado del documento'}[d.fase]],['Referencia','Lote '+model.loteId+' · archivo '+d.archivoId]].forEach(function(item){if(item[1]){add(fields,node('dt',item[0]),node('dd',item[1]));}});
            add(decisionBody,description,fields,node('p',flow.guardados+' de '+flow.totalArchivos+' documentos guardados; '+flow.pendientes+' pendientes. Lo ya confirmado se conserva.'),node('p',d.local?'No se envió este PDF ni se inició su guardado.':'No se invocó el guardado de este archivo en esta operación.'),node('p','Continuar aparta solo este archivo durante esta ejecución y permite procesar los demás disponibles. Seguirá pendiente; no se marcará como guardado.'),node('p',d.local?'Para retomarlo, vincula el original y continúa el mismo lote.':'Para retomarlo, revisa el original temporal. Volver a seleccionar un PDF no reemplaza un original que el servidor ya registró como recibido.'),add(node('div',undefined,'modal-actions'),button('Continuar con los demás','continuar-demas'),button('Pausar para revisar','pausar-revisar')));
            if(d.local){
                var actions=decisionBody.querySelector('.modal-actions'),link=button(model.reseleccionCarpetaDisponible?'Vincular carpeta de originales':'Vincular PDF pendiente','recuperar-originales',model.reseleccionCarpetaDisponible?'CARPETA':'ARCHIVO');link.className='primary';actions.insertBefore(link,actions.firstChild);
                if(model.reseleccionCarpetaDisponible){actions.insertBefore(button('Vincular solo este PDF','recuperar-originales','ARCHIVO'),link.nextSibling);}
                decisionBody.textContent='';description.textContent='Este PDF pendiente no está seleccionado en esta ventana. Vincula '+(model.reseleccionCarpetaDisponible?'la carpeta original para recuperar sus pendientes de una vez.':'el PDF original para retomarlo.');
                var details=node('details',undefined,'doc120-original-details');add(details,node('summary','Ver ruta y detalles del pendiente'),node('p',cause),fields);
                add(decisionBody,description,node('p','Archivo pendiente: '+d.nombre),node('p',flow.guardados+' de '+flow.totalArchivos+' documentos guardados; '+flow.pendientes+' pendientes. Lo ya confirmado se conserva.'),node('p','Vincular no envía archivos ni repite los ya recibidos. Después pulsa Continuar importación.'),node('p','Continuar con los demás aparta solo este archivo durante esta ejecución; seguirá pendiente.'),details,actions);
            }
            if(queryModal.open){queryModal.close();}if(!decisionModal.open){decisionModal.showModal();}decisionModal.scrollTop=0;decisionTitle.focus({preventScroll:true});decisionModal.scrollTop=0;
        }
        var picker = node("input"); picker.type = "file"; picker.hidden = true; picker.setAttribute("aria-label", "Agregar carpeta"); dialog.appendChild(picker);
        var reselector = node("input"); reselector.type = "file"; reselector.hidden = true; reselector.setAttribute("aria-label", "Reseleccionar archivo pendiente"); dialog.appendChild(reselector);
        var reselectorCarpeta = node("input"); reselectorCarpeta.type = "file"; reselectorCarpeta.hidden = true; reselectorCarpeta.setAttribute("data-doc120-folder-reselect", ""); reselectorCarpeta.setAttribute("aria-label", "Vincular carpeta de originales pendientes"); dialog.appendChild(reselectorCarpeta);
        overlay.appendChild(dialog); host.appendChild(overlay);
        function click(event) {
            var target = event.target.closest("[data-doc111-action]");
            if (!target || !dialog.contains(target) || target.disabled) { return; }
            var name = target.getAttribute("data-doc111-action"), value = target.doc111Value;
            if(name==='confirmar-cierre'||name==='cancelar-cierre'){resolverCierre(name==='confirmar-cierre');return;}
            if (name === "abrir-consulta") { var ready=action(name);if(ready&&typeof ready.then==='function'){ready.then(function(ok){if(ok!==false&&overlay.isConnected){openQuery();}});}else if(ready!==false){openQuery();}return; }
            if (name === "ver-expedientes" && value == null) { mostrarExpedientes(1);return; }
            if (name === "expedientes-anterior" || name === "expedientes-siguiente") { mostrarExpedientes(resultPage+(name=== "expedientes-anterior"?-1:1));return; }
            if (name === "cerrar-consulta") { closeQuery(); return; }
            if (name === "ayuda") { queryPurpose='help';queryReturnFocus = target; queryTitle.textContent = "Cómo continuar la importación"; queryBody.textContent = "Selecciona perfil y carpetas, prepara la revisión y confirma el plan. Confirmar e importar coordina envío, creación, datos y guardado. Puedes pausar antes de la siguiente operación; consultar o verificar nunca reanuda automáticamente. Para retomar, consulta la referencia y reselecciona los originales pendientes. Las operaciones inciertas requieren consultar o verificar su intento."; queryModal.showModal(); return; }
            if (name === "ver-accion") { selectedResource = value; pendingFocus = null; render(currentModel); scroll.scrollTop = 0; var primary = footer.querySelector(".doc111-primary:not(:disabled)"); if (primary) { primary.focus({preventScroll:true}); } return; }
            if (name === "ver-importacion") { selectedResource = null; render(currentModel); scroll.scrollTop = 0; var resume=footer.querySelector('.doc111-primary:not(:disabled)');if(resume){resume.focus({preventScroll:true});}return; }
            if (name === "ver-bloqueo") { scroll.scrollTop = 0; var blockedDiagnostic = content.querySelector(".doc120-block-diagnostic"), blockedHeading = content.querySelector(".doc111-next h4"); if (blockedDiagnostic) { blockedDiagnostic.open = true; blockedDiagnostic.querySelector("summary").focus({preventScroll:true}); blockedDiagnostic.scrollIntoView({block:'start'}); } else if (blockedHeading) { blockedHeading.tabIndex = -1; blockedHeading.focus({preventScroll:true}); } return; }
            if (name === "cerrar-reserva") { selectedResource = {tipo:value.tipo,id:value.id}; }
            if (["fase","reconciliar","cerrar-reserva","enviar"].indexOf(name) !== -1) { scroll.scrollTop = 0; }
            if (/^(filtrar|limpiar)-/.test(name)) { delete filterDrafts[name.indexOf("raices") !== -1 ? "RAICES" : "ARCHIVOS"]; }
            if (name === "consultar-referencia") { value = target.closest("[data-doc111-query-form]").querySelector("[data-doc111-reference]").value; }
            if (name === "filtrar-resultados" || name === "filtrar-raices") {
                value = {};
                Array.prototype.forEach.call(target.closest("[data-doc111-filtros]").querySelectorAll("[data-doc111-filter]"), function (field) {
                    value[field.getAttribute("data-doc111-filter")] = field.value.trim();
                });
            }
            action(name, value);
        }
        function change(event) { if (event.type === "change" && event.target.getAttribute("data-doc111-profile") === "1") { action("perfil", event.target.value); }
            if(event.target.hasAttribute('data-doc130-field')){action(event.target.getAttribute('data-doc130-field')==='nombre'?'editar-nombre':'motivo-nombre',event.target.value);}
            if(event.target.hasAttribute('data-doc132-indice')){action('editar-indice',{referencia:event.target.getAttribute('data-doc132-indice'),valor:event.target.value});}
            if(event.target.hasAttribute('data-doc132-indices-field')){action(event.target.getAttribute('data-doc132-indices-field')==='nombre'?'nombre-indices':'motivo-indices',event.target.value);}
            if(event.type==="change" && event.target.hasAttribute("data-doc128-fecha")){action("fecha-importacion",event.target.value);}
            if (event.target.hasAttribute("data-doc111-filter")) { var group = event.target.closest("[data-doc111-filtros]"), key = group.getAttribute("data-doc111-filtros"); filterDrafts[key] = filterDrafts[key] || {}; Array.prototype.forEach.call(group.querySelectorAll("[data-doc111-filter]"), function (field) { filterDrafts[key][field.getAttribute("data-doc111-filter")] = field.value; }); }
        }
        function key(event) {
            if(event.key==='Escape'&&closeModal.open){event.preventDefault();event.stopPropagation();resolverCierre(false);return;}
            if (event.key === "Enter" && !event.isComposing && event.target.hasAttribute("data-doc111-reference")) { event.preventDefault(); event.stopPropagation(); event.target.closest("[data-doc111-query-form]").querySelector("[data-doc111-consultar]").click(); return; }
            if (event.key === "Enter" && !event.isComposing && event.target.getAttribute("data-doc111-filter") === "raizId") {
                event.preventDefault(); event.stopPropagation();
                var apply = event.target.closest("[data-doc111-filtros]").querySelector('[data-doc111-action="filtrar-resultados"]');
                if (apply && !apply.disabled) { apply.click(); }
            }
            if(event.key==='Escape' && decisionModal.open){event.preventDefault();event.stopPropagation();action('pausar-revisar');return;}
            if (event.key === "Escape" && queryModal.open) { event.preventDefault(); event.stopPropagation(); closeQuery(); return; }
            if (event.key === "Escape") { event.preventDefault(); action("cerrar"); }
            if (event.key === "Tab") {
                var controls = Array.prototype.filter.call((closeModal.open ? closeModal : decisionModal.open ? decisionModal : queryModal.open ? queryModal : dialog).querySelectorAll("button,input,select,summary,[tabindex]"), function (n) { return !n.disabled && !n.hidden && n.getClientRects().length > 0; });
                var first = controls[0], last = controls[controls.length - 1];
                if (event.shiftKey && (doc.activeElement === first || doc.activeElement === dialog)) { event.preventDefault(); if (last) { last.focus(); } }
                else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); if (first) { first.focus(); } }
            }
        }
        queryModal.addEventListener("cancel",function (event) { event.preventDefault(); closeQuery(); });
        dialog.addEventListener("click", click); dialog.addEventListener("change", change); dialog.addEventListener("input", change); dialog.addEventListener("keydown", key); dialog.focus();
        function table(labels, rows, cards) {
            var scroll = node("div", undefined, "table-wrap doc111-table"), t = node("table"), tr = node("tr");
            if (cards) { scroll.className += " doc111-resultados"; }
            labels.forEach(function (label,index) { var th = node("th", label); th.scope = "col"; if (index === 0 && labels.length >= 3) { th.style.width = label === "Carpeta" ? labels.length === 3 ? "55%" : "43%" : label === "Archivo y raíz" ? "38%" : ""; } tr.appendChild(th); }); var thead = node("thead"); thead.appendChild(tr); t.appendChild(thead);
            var body = node("tbody"); rows.forEach(function (values) { var row = node("tr"); values.forEach(function (value, index) { var cell = node("td"); cell.setAttribute("data-label",labels[index]); if (value && value.nodeType) { cell.appendChild(value); } else { cell.textContent = value == null ? "" : String(value); } if (cards) { cell.insertBefore(node("span", labels[index], "doc111-cell-label"), cell.firstChild); } row.appendChild(cell); }); body.appendChild(row); }); if (!rows.length) { var row = node("tr"), empty = node("td","No hay elementos en esta página con los filtros aplicados.","empty-table"); empty.colSpan = labels.length; row.appendChild(empty); body.appendChild(row); } t.appendChild(body); scroll.appendChild(t); return scroll;
        }
        function pager(parent, page, total, size, name, busy) {
            if (page === 1 && total <= size) { return; }
            var bar = node("div", undefined, "mock-pager doc111-pager"); bar.appendChild(button("Anterior", name, page - 1, busy || page <= 1));
            bar.appendChild(node("span", total ? "Página " + page + " · " + total + (total === 1 ? " elemento" : " elementos") : "Sin elementos"));
            bar.appendChild(button("Siguiente", name, page + 1, busy || page * size >= total)); parent.appendChild(bar);
        }
        function filters(parent, roots, values, busy) {
            values = values || {};
            var panelKey = roots ? "RAICES" : "ARCHIVOS", panel = node("details", undefined, "disclosure filter-disclosure doc111-filter-panel"), activeCount = Object.keys(values).filter(function (key) { return !!values[key]; }).length;
            panel.setAttribute("data-doc111-panel", panelKey); panel.open = !!panelState[panelKey];
            panel.appendChild(node("summary", "Filtrar " + (roots ? "carpetas" : "archivos"))); panel.doc111FilterBadge = add(node("div",undefined,"filters-title"),badge(activeCount ? activeCount + (activeCount === 1 ? " filtro activo" : " filtros activos") : "Sin filtros",activeCount ? "blue" : ""));
            values = filterDrafts[panelKey] || values;
            var group = node("fieldset", undefined, "doc111-filters"), fields = node("div",undefined,"filter-fields"), filterActions = node("div",undefined,"filter-actions"); group.setAttribute("data-doc111-filtros", panelKey);
            group.appendChild(node("legend", roots ? "Filtrar carpetas" : "Filtrar archivos"));
            function field(label, name, options) {
                var wrapper = node("label", label), control = node(options ? "select" : "input");
                control.setAttribute("data-doc111-filter", name); control.setAttribute("aria-label", label); control.disabled = !!busy;
                if (options) {
                    options.forEach(function (item) { var option = node("option", item[1]); option.value = item[0]; control.appendChild(option); });
                } else { control.type = "text"; control.inputMode = "numeric"; control.maxLength = 10; control.autocomplete = "off"; }
                control.value = values[name] || ""; wrapper.appendChild(control); fields.appendChild(wrapper);
            }
            if (roots) {
                field("Estado de carpeta", "estado", [["", "Todos"], ["PENDIENTE", "Sin iniciar"], ["CREANDO", "Creando"], ["EXPEDIENTE_CONFIRMADO", "Expediente confirmado"], ["INCIERTO", "Por verificar"], ["BLOQUEADO", "Bloqueado"], ["COMPLETADA", "Completada"], ["PARCIAL", "Parcial"], ["CANCELADA", "Cancelada"]]);
            } else {
                field("Referencia de carpeta", "raizId");
                field("Efecto documental", "estado", [["", "Todos"], ["NO_INICIADO", "Sin iniciar"], ["EN_CURSO", "En curso"], ["ALMACENADO", "Almacenado"], ["COMPLETADO", "Completado"], ["RECHAZADO", "Rechazado"], ["INCIERTO", "Por verificar"], ["CANCELADO", "Cancelado"]]);
                field("Recepción", "estadoRecepcion", [["", "Todas"], ["PENDIENTE", "Sin recibir"], ["RECIBIENDO", "Recibiendo"], ["RECIBIDO", "Recibido"], ["RECHAZADO", "Rechazado"], ["INCIERTO", "Por verificar"], ["CANCELADO", "Cancelado"]]);
            }
            filterActions.appendChild(button("Aplicar filtros de " + (roots ? "carpetas" : "archivos"), roots ? "filtrar-raices" : "filtrar-resultados", null, busy));
            filterActions.appendChild(button("Limpiar filtros de " + (roots ? "carpetas" : "archivos"), roots ? "limpiar-raices" : "limpiar-resultados", null, busy)); add(group,fields,filterActions); panel.appendChild(add(node("div",undefined,"detail-body"),group)); parent.appendChild(panel);
        }
        function incidenciasServidor(parent,detail) {
            if(detail.httpStatus){parent.appendChild(node('p','Respuesta HTTP: '+detail.httpStatus,'small muted'));}
            if(detail.incidencias && detail.incidencias.length){
                parent.appendChild(node('h5','Detalle devuelto por el servidor'));
                var list=node('ul');
                detail.incidencias.forEach(function(item){list.appendChild(node('li',item.campo+' · '+item.codigo+': '+item.mensaje));});
                parent.appendChild(list);
            }
        }
        function diagnosticoBloqueo(parent,model,blocking) {
            var resource=blocking.recurso, last=model.ultimaOperacion;
            var same=last && last.estado==='SIN_CONFIRMAR' && last.loteId===model.loteId && resource && last.recursoId===resource.recursoId && last.tipo===blocking.tipo;
            var detail=same && model.detalleErrorOperacion;
            if(detail && (detail.id!==resource.recursoId || detail.tipo!==blocking.tipo)){detail=null;}
            var key='diagnostico-'+model.loteId+'-'+blocking.tipo+'-'+(resource?resource.recursoId:'lote')+'-'+(resource&&resource.intentoActivoId||'');
            var body=disclosure(parent,key,'Ver error y diagnóstico',false), fields=node('dl',undefined,'doc120-operation-detail');
            body.parentElement.className+=' doc120-block-diagnostic';
            body.appendChild(node('p',detail?detail.causa:'Esta consulta no incluye el error original de la solicitud. Se muestra el estado registrado; no permite determinar si la operación continúa o quedó interrumpida.'));
            if(detail){incidenciasServidor(body,detail);}
            function field(label,value){if(value!==undefined && value!==null && value!==''){add(fields,node('dt',label),node('dd',value));}}
            field('Lote',model.loteId);
            field('Fase',detail?detail.fase:{RECEPCION:'Recepción del PDF',CREAR_EXPEDIENTE:'Creación del expediente',ALMACENAR:'Guardado del documento'}[blocking.fase]);
            if(resource){
                field(blocking.tipo==='RAICES'?'Carpeta':'Archivo',resource.recursoId);
                field('Nombre',resource.nombre||resource.rutaRelativa);
                field('Estado registrado',resource.estado);
                field('Recepción',resource.estadoRecepcion);
                field('Intento',resource.intentoActivoId);
            }
            if(detail){field('Código de la solicitud',detail.codigo);field('Referencia de diagnóstico',detail.operacionId);}
            body.appendChild(fields);
            if(blocking.preparadoConsultable){body.appendChild(button('Comprobar elegibilidad del intento','consultar-cierre-preparado',{tipo:'ARCHIVOS',id:resource.recursoId},ocupado(model)));}
            if(last&&last.fase==='CERRAR_PREPARADO'&&last.estado==='SIN_CONFIRMAR'&&last.intentoId&&resource&&last.recursoId===resource.recursoId){body.appendChild(button('Consultar el cierre sin reenviarlo','consultar-cierre-preparado',{tipo:'ARCHIVOS',id:resource.recursoId},ocupado(model)));}
            if(blocking.preparadoCerrable){body.appendChild(node('p','La consulta permite solicitar «Cerrar intento sin guardado». El original y la pausa se conservarán; no se guardará automáticamente.'));}
            body.appendChild(node('p',blocking.verificable?'Usa «Verificar intento» para comprobar el resultado sin repetir la operación.':blocking.retomable?'Usa «Retomar creación» para continuar el intento autorizado del mismo expediente.':blocking.recuperable?'Usa «Recuperar archivo». El servidor comprobará si puede liberar la reserva sin inicio. Después podrás solicitar el guardado de este archivo.':'Actualizar estado solo consulta. Si el bloqueo permanece, conserva estas referencias para revisar el intento antes de repetir el guardado o la creación.'));
        }
        function coordinacionVista(model,guide) {
            var flow=model.coordinacion, state=model.estado, done=state&&state.estado==='COMPLETADO', running=flow&&flow.activa;
            if(model.continuidadPreparado&&model.continuidadPreparado.loteId===model.loteId&&!running){return;}
            var cierreDisponible=state&&state.accionesPermitidas.indexOf('VERIFICAR_CERRAR_LOTE')!==-1;
            if (!state || model.bloqueoFlujo && !model.bloqueoFlujo.requiereConsulta && !running && !model.transicionPendiente && !cierreDisponible && !model.cierreLotePendiente && !(flow&&flow.estado==='blocked'&&model.detalleErrorOperacion)) { return; }
            if(selectedResource&&!running&&!done&&!model.transicionPendiente&&!model.originalLocalPendiente&&!(flow&&model.mutacionIncierta)&&!(state.estado==='DETENIDO'&&state.detencionSolicitada===true&&state.accionesPermitidas.indexOf('REANUDAR_LOTE')!==-1)){footer.insertBefore(button('Ver avance del lote','ver-importacion',null,ocupado(model)),footer.firstChild);return;}
            var titleText,copy,primary,reference=flow&&flow.actual,localPending=model.originalLocalPendiente,linking=model.transicionPendiente&&['vincular-carpeta','reseleccionar'].indexOf(model.transicionPendiente.accion)!==-1,detail=!running&&flow&&flow.estado==='blocked'?model.detalleErrorOperacion:null,known=model.expedientesConfirmados||model.raices&&model.raices.elementos.filter(function(r){return r.expedienteId&&r.relacionNivelId;})||[];
            if(model.transicionPendiente){titleText=model.transicionPendiente.accion==='cerrar'?'Cierre solicitado':linking?'Preparando la selecci\u00f3n de originales':'Pausa solicitada para cambiar de consulta';copy='Se espera la respuesta de la operación iniciada. No se iniciará el siguiente archivo; la acción solicitada continuará al terminar la espera.';primary=button('Esperando confirmación…','pausar-importacion',null,true);}
            else if(model.cierreLoteEnCurso){titleText='Verificando expediente, documentos y PDF';copy='El servidor comprobará todo el lote antes de confirmar el cierre. Puede tardar varios minutos. Se conservará el estado si alguna comprobación falla.';primary=button('Verificando cierre…','verificar-cerrar-lote',null,true);}
            else if(model.cierreLotePendiente&&!done){titleText='Consulta el resultado del cierre';copy='Hay una solicitud de cierre sin resultado consultado. Comprueba su auditoría antes de solicitar otra operación.';primary=button('Consultar resultado del cierre','consultar-resultado-cierre-lote',null,ocupado(model));}
            else if(done){titleText='Importación completada';copy='El servidor confirmó el resultado del lote. Revisa sus expedientes y documentos o cierra el asistente.';primary=button(known.length===1?'Ver expediente':'Ver expedientes creados','ver-expedientes',known.length===1?known[0].recursoId:null,false);}
            else if(running){titleText=reference?{RECEPCION:'Enviando PDF',CREAR_EXPEDIENTE:'Creando expediente',MATERIALIZAR_VALORES:'Preparando datos',ALMACENAR:'Guardando documento'}[reference.fase]:'Consultando las condiciones del lote';if(reference&&reference.fase==='RECEPCION'&&model.transferencia&&model.transferencia.total>0&&model.transferencia.enviados>=model.transferencia.total){titleText='Esperando confirmación del servidor';}copy=flow.estado==='pausing'?'Se espera la solicitud iniciada antes de aplicar la pausa. No se enviará la siguiente.':'Se espera la respuesta del servidor. El siguiente archivo o fase solo comienza después de confirmar esta operación y consultar su resultado.';primary=button(flow.estado==='pausing'?'Aplicando pausa…':'Pausar importación','pausar-importacion',null,flow.estado==='pausing');}
            else if(!model.mutacionIncierta && (state.estado==='DETENIDO'||state.detencionSolicitada===true)){
                var resumable=state.estado==='DETENIDO'&&state.detencionSolicitada===true&&state.hayIntentosActivos===false&&state.hayIncertidumbre===false&&state.accionesPermitidas.indexOf('REANUDAR_LOTE')!==-1;
                titleText=resumable?'Importación detenida; puedes reanudarla':'Importación detenida';
                copy=resumable?'Se conservan los archivos recibidos, los expedientes y los documentos confirmados. Reanudar levantará la detención comprobada y continuará solo los pendientes del mismo lote.':state.hayIntentosActivos||state.hayIncertidumbre?'Hay un intento activo o incierto que debe comprobarse antes de reanudar. Consulta el resultado y utiliza la recuperación disponible.':'El servidor no ofrece una reanudación para el estado consultado. Actualizar solo consulta; conserva esta referencia para revisar el bloqueo.';
                primary=button(resumable?'Reanudar importación':'Actualizar estado',resumable?'reanudar-importacion':'consultar',null,ocupado(model));
            }
            else if(flow&&flow.estado==='awaiting-decision'){titleText='Decide cómo continuar';copy='Hay un archivo sin original disponible. La importación espera tu decisión; no se iniciará el siguiente archivo.';primary=button('Pausar para revisar','pausar-revisar',null,false);}
            else if(localPending&&!model.mutacionIncierta&&(!flow||['paused','needs-original'].indexOf(flow.estado)!==-1)){titleText='Vincula los PDF pendientes para retomar';copy='El lote conserva lo recibido y guardado. '+(model.reseleccionCarpetaDisponible?'Selecciona la carpeta original para vincular sus pendientes de una vez; los ya recibidos se omiten.':'Selecciona el PDF pendiente.')+' Vincular no envía archivos ni crea otra importación. Después pulsa Continuar importación.';primary=button(model.reseleccionCarpetaDisponible?'Vincular carpeta de originales':'Vincular PDF pendiente',model.reseleccionCarpetaDisponible?'vincular-carpeta':'reseleccionar',model.reseleccionCarpetaDisponible?localPending.raizId:localPending.archivoId,ocupado(model));}
            else if(flow&&flow.estado==='needs-original'){titleText='Vincula el PDF pendiente para continuar';copy='Los resultados confirmados se conservan. Selecciona el original faltante; la selección no lo envía.';primary=reference?button('Vincular PDF pendiente','reseleccionar',reference.id,false):button('Actualizar estado','consultar',null,false);}
            else if(model.mutacionIncierta||flow&&flow.estado==='blocked'){titleText=detail?detail.titulo:'Revisa el resultado antes de continuar';copy=detail?detail.causa:flow&&flow.codigo==='COORDINACION_LIMITE'?'La coordinación alcanzó su tope de consultas u operaciones. Consulta el mismo lote y revisa sus resultados antes de continuar.':'La cola se detuvo. Consulta el mismo lote y utiliza únicamente la recuperación que permita el servidor; no repitas un efecto sin confirmación.';primary=button(flow&&flow.consultandoResultado?'Consultando resultado…':'Consultar resultado','consultar',null,flow&&flow.consultandoResultado);}
            else if(state.accionesPermitidas.indexOf('VERIFICAR_CERRAR_LOTE')!==-1&&(!flow||!flow.enumeracionCompleta||flow.pendientes===0)){titleText='Verifica el cierre del lote';copy='El servidor permite solicitar la verificación integral. Comprobará el expediente, cada documento y su PDF; sólo si todo concuerda resolverá los marcadores y cerrará el lote con auditoría.';primary=button('Verificar y cerrar lote','verificar-cerrar-lote',null,ocupado(model));}
            else if(cierrePendiente(model)){titleText='Cierre pendiente de verificación';copy=flow.guardados+' de '+flow.totalArchivos+' documentos guardados; cero archivos pendientes. El servidor aún no ha confirmado el cierre del lote. Consulta el estado para conocer las acciones disponibles.';primary=button('Consultar estado','consultar',null,ocupado(model));}
            else if(state.accionesPermitidas.indexOf('SOLICITAR_AVANCE')===-1){titleText='La importación requiere revisar su estado';copy='El servidor no permite iniciar otro archivo en este estado. Consulta el resultado y utiliza únicamente las acciones disponibles para los pendientes.';primary=button('Consultar resultado','consultar',null,ocupado(model));}
            else if(flow&&flow.codigo==='SIN_AVANCE_DISPONIBLE'&&flow.pendientes>0){titleText='Quedan archivos por revisar';copy=flow.guardados+' de '+flow.totalArchivos+' documentos guardados; '+flow.pendientes+' pendientes. Consulta sus incidencias y requisitos. Un resultado incierto requiere verificar su intento; no se volverá a guardar automáticamente.';primary=button(flow.excluidos?'Continuar importaci\u00f3n':'Consultar resultado',flow.excluidos?'continuar-importacion':'consultar',null,ocupado(model));}
            else{titleText='Puedes continuar esta importación';copy='Se comprobarán todos los pendientes del mismo lote, aunque estén en otra página o fuera de los filtros. Los resultados confirmados no se repetirán.';primary=button('Continuar importación','continuar-importacion',null,ocupado(model));}
            guide.textContent='';guide.className='action-panel doc111-next'+(done?' complete':flow&&['blocked','needs-original'].indexOf(flow.estado)!==-1?' warn':'');guide.setAttribute('aria-label',done?'Resultado confirmado':'Estado de la importación');
            var execution=add(node('div',undefined,'execution-message'),node('div',done?'Resultado confirmado':running?'Operación en curso':'Cómo continuar','eyebrow'),node('h4',titleText),node('p',copy));
            if(detail){
                var fields=node('dl',undefined,'doc120-operation-detail');
                [['Fase afectada',detail.fase],[detail.tipo==='RAICES'?'Carpeta':'Archivo',detail.nombre],['Posición en el lote',detail.posicion?detail.posicion+' de '+detail.total:null],['Ruta dentro de la selección',detail.rutaRelativa],['Estado consultado',detail.estadoConsultado]].forEach(function(item){if(item[1]){add(fields,node('dt',item[0]),node('dd',item[1]));}});
                add(execution,fields,node('p',detail.certeza),node('p',flow.consultandoResultado?'Se está consultando el resultado del lote. No se repetirá esta operación ni se iniciará el siguiente archivo.':detail.siguiente,'doc120-operation-next'));
                if(detail.consultaPosterior){execution.appendChild(node('p',detail.consultaPosterior));}
                var support=node('details',undefined,'doc120-operation-support');support.appendChild(node('summary','Ver error y diagnóstico'));
                support.appendChild(node('p','Código: '+detail.codigo+' · lote '+model.loteId+' · '+(detail.tipo==='RAICES'?'carpeta ':'archivo ')+detail.id+(detail.intentoId?' · intento '+detail.intentoId:'')+(detail.operacionId?' · diagnóstico '+detail.operacionId:''),'small muted'));incidenciasServidor(support,detail);execution.appendChild(support);
            }
            else if(reference){execution.appendChild(node('p',(reference.tipo==='RAICES'?'Carpeta':'Archivo')+(reference.posicion?' '+reference.posicion+' de '+reference.total:'')+': '+reference.nombre+' · referencia '+reference.id,'current-folder'));}
            var transport=reference&&reference.fase==='RECEPCION'&&model.transferencia&&Number.isSafeInteger(model.transferencia.enviados)&&Number.isSafeInteger(model.transferencia.total)?model.transferencia.enviados+' de '+model.transferencia.total+' bytes de la solicitud enviados':'';
            if(transport){execution.appendChild(node('p',transport+'. El envío no equivale a documento guardado.','small muted'));}
            if(flow&&flow.enumeracionCompleta){var total=flow.totalArchivos*3+flow.totalRaices,value=flow.recibidos+flow.expedientes+flow.datos+flow.guardados,bar=node('progress');bar.max=total||1;bar.value=Math.min(value,total);bar.setAttribute('aria-label','Avance por fases confirmadas');add(execution,bar,node('span',(detail?'Último avance confirmado: ':'')+flow.guardados+' de '+flow.totalArchivos+' documentos guardados · '+flow.pendientes+' pendientes · '+flow.expedientes+' de '+flow.totalRaices+' expedientes creados','small muted'));}
            add(guide,add(node('div',undefined,'action-glyph'),icon(done?'check':reference&&reference.fase==='CREAR_EXPEDIENTE'?'folder':'document')),execution);
            var existingStats=content.querySelector('.stats');if(existingStats&&flow&&flow.enumeracionCompleta){var counts=node('div');stats(counts,[[flow.recibidos+' / '+flow.totalArchivos,'PDF recibidos'],[flow.expedientes+' / '+flow.totalRaices,'expedientes creados'],[flow.guardados+' / '+flow.totalArchivos,'documentos guardados']]);existingStats.replaceWith(counts.firstChild);}
            var queryControl=content.querySelector('.query-control'),contextLabel=queryControl&&queryControl.previousElementSibling;if(contextLabel){contextLabel.querySelector('span').textContent='Lote '+model.loteId;contextLabel.querySelector('h4').textContent='Resultados de la importación';}
            var refreshButton=footer.querySelector('[data-doc111-action="consultar"]');if(queryControl&&refreshButton){refreshButton.className='';queryControl.insertBefore(refreshButton,queryControl.firstChild);}
            if(done){Array.prototype.forEach.call(steps.children,function(step){step.removeAttribute('aria-current');step.firstChild.className='step done';step.firstChild.removeAttribute('aria-current');step.firstChild.firstChild.textContent='✓';});}
            var exportButton=footer.querySelector('[data-doc111-action="exportar"]');footer.textContent='';var footnote=reference?titleText+' · '+reference.nombre:done?'Resultado confirmado. Puedes cerrar sin repetir operaciones.':'La continuación conserva el mismo lote y sus resultados.';if(flow&&flow.enumeracionCompleta){footnote+=' · PDF '+flow.recibidos+'/'+flow.totalArchivos+' · expedientes '+flow.expedientes+'/'+flow.totalRaices+' · guardados '+flow.guardados+'/'+flow.totalArchivos;}if(transport){footnote+=' · '+transport;}add(footer,node('p',footnote));if(exportButton){footer.appendChild(exportButton);}if(done){footer.appendChild(button('Cerrar','cerrar',null,false));}primary.className='primary doc111-primary';footer.appendChild(primary);
        }
        var resultPage=1;
        function mostrarExpedientes(page){
            queryPurpose='expedients';resultPage=page;var model=currentModel,rows=model.expedientesConfirmados||model.raices&&model.raices.elementos.filter(function(r){return r.expedienteId&&r.relacionNivelId;})||[],size=25;
            queryReturnFocus=doc.activeElement;queryTitle.textContent='Expedientes creados';queryBody.textContent='';queryBody.appendChild(node('p','El árbol muestra el código. Cada expediente conserva su ID, aunque el código se repita.'));
            queryBody.appendChild(table(['Código','ID del expediente','Acceso'],rows.slice((page-1)*size,page*size).map(function(r){return[r.codigoExpediente||'Código no disponible',r.expedienteId,button('Ver en la estructura','ver-expedientes',r.recursoId,false)];}),true));
            if(rows.length>size){add(queryBody,button('Anterior','expedientes-anterior',null,page<=1),node('span',' Página '+page+' '),button('Siguiente','expedientes-siguiente',null,page*size>=rows.length));}
            if(!queryModal.open){queryModal.showModal();}
        }

        function renderNombre(model) {
            var c=model.correccionNombre;if(!c || c.loteId!==model.loteId){return;}
            var data=c.datos,box=node('section',undefined,'doc130-name'),heading=node('h3','Nombre del archivo '+c.archivoId),fields=node('div',undefined,'doc130-name-fields'),nameId='doc130-nombre-'+c.archivoId,reasonId='doc130-motivo-'+c.archivoId,errorId='doc130-error-'+c.archivoId;
            heading.tabIndex=-1;box.setAttribute('data-doc130-editor','');box.setAttribute('aria-label','Corrección del nombre');
            add(box,heading,node('p','Nombre original: '+data.nombreOriginal),node('p','Nombre de almacenamiento: '+data.nombreEfectivo),node('p','La corrección conserva el PDF, la tipología y los índices del plan. Guardarla no almacena el documento ni reanuda el lote.'));
            if(data.requiereIndices){box.appendChild(node('p','Preparar índices seguirá siendo un paso separado antes del guardado.'));}
            if(!data.elegible){var reasons={OPERACION_EN_CURSO:'Hay una operación activa o incierta. Revisa su intento; una reserva sin inicio requiere Recuperar archivo primero.',ORIGINAL_NO_COMPROBADO:'El PDF recibido debe estar disponible e íntegro antes de corregir el nombre.',ESQUEMA_NO_DISPONIBLE:'La corrección de nombres no está disponible en este momento.',CORRECCION_NO_PERMITIDA:'Este archivo ya tiene un efecto documental o no admite una corrección en su estado actual.',EXPEDIENTE_NO_DISPONIBLE:'El expediente debe estar confirmado y sin operaciones activas.'};box.appendChild(node('p',reasons[data.codigo] || 'El servidor no permite corregir este archivo en su estado actual.','notice warn'));}
            var name=node('input'),reason=node('textarea'),locked=ocupado(model)||c.incierta||!data.elegible;
            name.id=nameId;name.value=c.nombre;name.maxLength=160;name.disabled=locked;name.setAttribute('data-doc130-field','nombre');
            reason.id=reasonId;reason.value=c.motivo;reason.maxLength=500;reason.rows=3;reason.disabled=locked;reason.setAttribute('data-doc130-field','motivo');
            var nameLabel=node('label','Nombre PDF corregido'),reasonLabel=node('label','Motivo de la corrección');nameLabel.htmlFor=nameId;reasonLabel.htmlFor=reasonId;
            add(fields,nameLabel,name,reasonLabel,reason);box.appendChild(fields);
            if(c.error){var error=node('p',c.error,'notice warn');error.id=errorId;error.setAttribute('role','alert');box.appendChild(error);name.setAttribute('aria-describedby',errorId);name.setAttribute('aria-invalid','true');}
            if(c.incierta){var warning=node('p','Esta corrección no tiene un resultado confirmado. Consulta su clave antes de continuar; el PDF no se guardará automáticamente.','notice warn');warning.setAttribute('role','status');box.appendChild(warning);}
            var actions=node('div',undefined,'doc130-name-actions');
            add(actions,button('Consultar resultado de corrección','consultar-nombre',null,ocupado(model)),button(c.incierta?'Resultado por comprobar':'Cerrar revisión del nombre','cancelar-nombre',null,ocupado(model)||c.incierta));
            if(c.incierta && c.puedeReenviar){actions.appendChild(button('Reenviar la misma corrección','reenviar-nombre',null,ocupado(model)));}
            else if(!c.incierta && data.elegible){actions.appendChild(button('Confirmar corrección del nombre','guardar-nombre',null,ocupado(model)));}
            box.appendChild(actions);content.prepend(box);
        }
        function renderIndices(model) {
            var c=model.correccionIndices;if(!c||c.loteId!==model.loteId){return;}
            var scope='doc132-indices-'+c.archivoId;
            var data=c.datos,box=node('section',undefined,'doc130-name'),title=node('h3','Corregir índices · archivo '+c.archivoId),locked=ocupado(model)||c.incierta||!data.elegible;
            box.setAttribute('data-doc132-indices-editor','1');title.tabIndex=-1;add(box,title,node('p','Nombre original: '+data.nombreOriginal),node('p','Nombre de almacenamiento vigente: '+data.nombreEfectivo),node('p','La corrección conserva los valores históricos y el PDF. Puedes incluir un nombre corregido si ambos cambios son necesarios.'));
            if(!data.elegible){box.appendChild(node('p','La corrección no está disponible en este estado ('+data.codigo+'). Consulta el intento o actualiza el archivo antes de modificarlo.','notice warn'));}
            data.campos.forEach(function(f){
                var id=scope+'-indice-'+f.destinoRef,label=node('label',f.etiqueta+' · índice '+f.destinoRef),input=node('input');label.htmlFor=id;input.id=id;input.value=c.valores[f.destinoRef];input.maxLength=f.longitudMaxima;input.disabled=locked;input.setAttribute('data-doc132-indice',f.destinoRef);
                var fields=node('div',undefined,'doc130-name-fields');add(fields,label,node('p','Valor histórico: '+f.valorHistorico),node('p','Valor vigente: '+f.valorEfectivo),input);box.appendChild(fields);
                (c.errores||[]).filter(function(e){return e.campo==='INDICE_GABINETE:'+f.destinoRef;}).forEach(function(e){var error=node('p',e.texto,'notice warn');error.id=id+'-error';error.setAttribute('role','alert');input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',error.id);fields.appendChild(error);});
            });
            var name=node('input'),reason=node('textarea'),nameLabel=node('label','Nombre PDF corregido (opcional)'),reasonLabel=node('label','Motivo de la corrección de índices');
            name.id=scope+'-indices-nombre';name.value=c.nombre;name.maxLength=160;name.disabled=locked;name.placeholder='Escribe el nombre completo terminado en .pdf';name.setAttribute('data-doc132-indices-field','nombre');nameLabel.htmlFor=name.id;
            var nameFields=node('div',undefined,'doc130-name-fields'),help=node('p','Déjalo vacío para conservar un nombre vigente válido. Si el nombre vigente también es incompatible, corrígelo aquí junto con los índices antes de confirmar.');help.id=name.id+'-help';name.setAttribute('aria-describedby',help.id);
            add(nameFields,nameLabel,help,button('Copiar nombre vigente para editar','copiar-nombre-indices',null,locked),name);box.appendChild(nameFields);
            reason.id=scope+'-indices-motivo';reason.value=c.motivo;reason.maxLength=500;reason.rows=3;reason.disabled=locked;reason.setAttribute('data-doc132-indices-field','motivo');reasonLabel.htmlFor=reason.id;
            add(box,add(node('div',undefined,'doc130-name-fields'),reasonLabel,reason));
            (c.errores||[]).filter(function(e){return e.campo==='NOMBRE';}).forEach(function(e){var error=node('p',e.texto,'notice warn');error.id=name.id+'-error';error.setAttribute('role','alert');name.setAttribute('aria-invalid','true');name.setAttribute('aria-describedby',help.id+' '+error.id);nameFields.appendChild(error);});
            if(c.error){var summary=node('p',c.error,'notice warn');summary.setAttribute('role','alert');box.appendChild(summary);}
            if(c.incierta){box.appendChild(node('p','Resultado pendiente de comprobar. Consulta esta misma operación antes de intentar otro cambio.','notice warn'));}
            var actions=node('div',undefined,'doc130-name-actions');add(actions,button('Consultar resultado de índices','consultar-indices',null,ocupado(model)),button('Cerrar revisión de índices','cancelar-indices',null,ocupado(model)||c.incierta));
            if(c.incierta&&c.puedeReenviar){actions.appendChild(button('Reenviar la misma corrección de índices','reenviar-indices',null,ocupado(model)));}
            else if(!c.incierta&&data.elegible){actions.appendChild(button('Confirmar corrección de índices','guardar-indices',null,ocupado(model)));}
            box.appendChild(actions);content.prepend(box);
        }
        function renderDiagnosticos(model) {
            if(!model.puedeConsultarDiagnostico||!model.contexto){return;}
            var panel=disclosure(content,'historial-diagnostico','Historial de diagnóstico',false),h=model.historialDiagnostico;
            panel.parentElement.className+=' doc131-history';
            if(h&&h.scope&&h.cargando){panel.parentElement.open=true;}
            add(panel,node('p','Observaciones históricas del servidor. El estado actual y las acciones disponibles se muestran por separado.'),button('Consultar historial del lote','historial-diagnostico',null,!!(h&&h.cargando)));
            if(h&&h.scope){panel.appendChild(node('p',(h.scope.tipoRecurso==='ARCHIVO'?'Archivo ':'Carpeta ')+h.scope.recursoId));}
            var meta=model.persistenciaDiagnostico;
            if(meta&&meta.estadoPersistencia!=='REGISTRADO'){panel.appendChild(node('p','La última respuesta no confirmó un diagnóstico persistente. El resultado de importación se conserva. Referencia: '+meta.operacionId,'doc131-note'));}
            if(!h){panel.appendChild(node('p','Consulta el historial para recuperar un detalle que ya se haya registrado.'));return;}
            if(h.cargando){var waiting=node('p','Consultando historial…');waiting.setAttribute('role','status');panel.appendChild(waiting);return;}
            if(h.error){var error=node('p',h.error);error.setAttribute('role','alert');panel.appendChild(error);return;}
            if(!h.pagina){return;}
            if(!h.pagina.disponible){panel.appendChild(node('p','El diagnóstico persistente no está disponible en este servidor. El estado de la importación se conserva.'));return;}
            if(!h.pagina.elementos.length){panel.appendChild(node('p','No hay un diagnóstico registrado para esta consulta. Esto no demuestra que la operación no haya ocurrido.'));return;}
            var phases={PREPARACION:'Preparación',CONFIRMACION:'Confirmación del lote',RECEPCION:'Recepción del PDF',CREACION:'Creación del expediente',ALMACENAMIENTO:'Guardado del documento',MATERIALIZAR_VALORES:'Preparación de índices',CORREGIR_NOMBRE:'Corrección del nombre',RECUPERACION:'Recuperación',DETENCION:'Detención',REANUDACION:'Reanudación',OPERATIVA:'Operación'},certainty={NO_INICIADO:'Sin inicio comprobado',PENDIENTE:'Pendiente',INCIERTO:'Resultado incierto',CONFIRMADO:'Fase confirmada'};
            h.pagina.elementos.forEach(function(item){
                var entry=node('article',undefined,'doc131-entry'),title=node('h4',(item.clasificacion==='ERROR_NO_CLASIFICADO'?'Error no clasificado':item.clasificacion==='RESULTADO_OBSERVADO'?'Resultado observado':'Diagnóstico de operación')+' · '+phases[item.fase]);
                add(entry,title,node('p',item.ocurridoUtc+' · operación '+item.operacionId,'small muted'),node('p',item.causa),node('p','Certeza observada en esa fase: '+certainty[item.certezaObservada]),node('p','Código: '+item.codigo+(item.archivoId?' · archivo '+item.archivoId:item.raizId?' · carpeta '+item.raizId:'')+(item.intentoId?' · intento '+item.intentoId:'')));
                if(item.puntos&&item.puntos.length){entry.appendChild(node('p','Punto de la fase: '+item.puntos.map(function(p){return p.descripcion;}).join(' · '),'small muted'));}
                if(item.certezaObservada==='INCIERTO'){entry.appendChild(node('p','En ese momento el servidor no confirmó todos los pasos de la fase. Una referencia de documento no confirma por sí sola el guardado completo. Consulta las acciones actuales del archivo.','doc131-note'));}
                item.incidencias.forEach(function(incident){entry.appendChild(node('p',incident.Codigo+' · '+incident.Mensaje));});
                if(item.detalleLimitado){entry.appendChild(node('p','El detalle se limitó al máximo admitido.'));}panel.appendChild(entry);
            });
            if(h.pagina.siguienteCursor){panel.appendChild(button('Diagnósticos anteriores','historial-siguiente',null,false));}
        }
        function render(model) {
            close.disabled=model.controles ? !model.controles.puedeCerrar : !!model.transicionPendiente;
            var exitActive=!!(model.coordinacion&&model.coordinacion.activa||model.busy&&(model.loteId||model.progresoPreparacion||model.faseSolicitud==='PrepararPlan'||model.faseSolicitud==='ConfirmarPlan')),exitLabel=exitActive?'Pausar y salir':'Cerrar',exitText=close.querySelector('span');
            exitText.textContent=exitLabel;exitText.className=exitActive?'':'sr-only';close.setAttribute('aria-label',exitLabel);close.title=exitLabel;
            decisionRender(model);
            currentModel = model; var oldScroll = scroll.scrollTop;
            var focused = doc.activeElement, restore = focused !== dialog && dialog.contains(focused) && !queryModal.contains(focused), referenceFocused = focused && focused.hasAttribute("data-doc111-reference"), focusAction = focused && focused.getAttribute("data-doc111-action"), focusValue = focused && JSON.stringify(focused.doc111Value), focusFilter = focused && focused.getAttribute("data-doc111-filter"), focusPanel = focused && focused.closest("[data-doc111-filtros]"), focusPanelKey = focusPanel && focusPanel.getAttribute("data-doc111-filtros");
            Array.prototype.forEach.call(content.querySelectorAll("details[data-doc111-panel]"), function (panel) { panelState[panel.getAttribute("data-doc111-panel")] = panel.open; });
            var nextViewKey = (model.consulta ? "consulta:" : "importacion:") + (model.loteId || "seleccion");
            if (viewKey !== nextViewKey) { if (viewKey) { viewStates[viewKey] = {drafts:filterDrafts,sources:filterSources,selected:selectedResource,panels:panelState,scroll:oldScroll,configurationOpen:configuration.open}; } var savedView = viewStates[nextViewKey]; filterDrafts = savedView ? savedView.drafts : {}; filterSources = savedView ? savedView.sources : {}; selectedResource = savedView ? savedView.selected : null; panelState = savedView ? savedView.panels : {}; oldScroll = savedView ? savedView.scroll : 0; configuration.open = !!savedView && savedView.configurationOpen; viewKey = nextViewKey; lastLot = model.loteId; }
            ['RAICES','ARCHIVOS'].forEach(function(type){var source=type==='RAICES'?model.filtrosRaices:model.filtrosArchivos;if(filterSources[type]!==source){delete filterDrafts[type];filterSources[type]=source;}});
            var closingQuery = ocupado(model) && queryModal.open && queryPurpose!=='help'; if (closingQuery) { closeQuery(); }
            shortcutsRender(model);
            if (restore) { pendingFocus = {reference:referenceFocused, action:focusAction, value:focusValue, filter:focusFilter, panel:focusPanelKey}; }
            else if (focused !== dialog) { pendingFocus = null; }
            if (pendingFocus) { restore = true; referenceFocused = pendingFocus.reference; focusAction = pendingFocus.action; focusValue = pendingFocus.value; focusFilter = pendingFocus.filter; focusPanelKey = pendingFocus.panel; }
            if (closingQuery) { restore = true; referenceFocused = false; focusAction = "abrir-consulta"; focusValue = JSON.stringify(null); focusFilter = null; focusPanelKey = null; pendingFocus = {action:focusAction,value:focusValue}; }
            var labels=encabezado(model);title.textContent=labels.title;subtitle.textContent=labels.copy;
            steps.hidden = !!model.consulta;
            destination.textContent = ""; add(destination,add(node("span",undefined,"context-item"),icon("lock"),node("span",model.consulta ? "Destino original: " : "Destino: "),node("b",model.contexto ? model.contexto.rutaCanonica : "Consulta una referencia autorizada")));
            if (model.perfil) { destination.appendChild(add(node("span",undefined,"context-item"),node("span","Perfil: "),node("b",(model.perfil.Configuracion.NombreVisible || "Perfil " + model.perfil.PerfilId) + " · v" + model.perfil.NumeroVersion))); }
            if (model.loteId) { destination.appendChild(add(node("span",undefined,"context-item"),node("span","Lote: "),node("b",model.loteId + (model.estado && model.estado.estado ? " · " + model.estado.estado : "")))); }
            notice.textContent = model.mensaje || ""; notice.hidden = !model.mensaje; dialog.setAttribute("aria-busy", ocupado(model) ? "true" : "false");
            if (model.bloqueoFlujo && !ocupado(model) && !model.mensaje) { var blocked = model.bloqueoFlujo, reference = "lote " + model.loteId + (blocked.recurso ? " · " + (blocked.tipo === "RAICES" ? "carpeta " : "archivo ") + blocked.recurso.recursoId + (blocked.recurso.intentoActivoId ? " · intento " + blocked.recurso.intentoActivoId : "") : ""); notice.textContent = blocked.retomable ? "Creación pendiente · " + reference + ". Puedes solicitar Retomar creación; se comprobarán nuevamente sus condiciones." : blocked.verificable ? "Resultado pendiente · " + reference + ". El servidor permite verificar este intento sin repetir efectos." : blocked.recuperable ? "Guardado pendiente · " + reference + ". Usa Recuperar archivo para comprobar si puede liberarse su reserva sin inicio." : (blocked.fase === "CREAR_EXPEDIENTE" ? "Creación sin confirmar" : "Operación sin confirmar") + " · " + reference + ". Actualizar solo consulta. Si continúa igual, requiere diagnóstico del intento; no repitas la operación."; notice.hidden = false; }
            if(model.transicionPendiente){notice.textContent=model.transicionPendiente.accion==='cerrar'?'Cierre solicitado. Se espera la respuesta actual antes de cerrar; no se enviará otro archivo.':['vincular-carpeta','reseleccionar'].indexOf(model.transicionPendiente.accion)!==-1?'La importaci\u00f3n queda en pausa para seleccionar originales. Seleccionar no enviar\u00e1 archivos.':'Pausa solicitada. La consulta se abrirá después de terminar la operación actual.';notice.hidden=false;}
            notice.className = "notice doc111-notice" + ((model.bloqueoFlujo || ["ERROR","AVISO"].indexOf(model.tipoMensaje) !== -1) && (!ocupado(model) || model.coordinacion && model.coordinacion.estado === 'blocked') ? " warn" : "");
            notice.setAttribute("role",(model.mutacionIncierta || model.tipoMensaje === "ERROR") && model.mensaje ? "alert" : "status");
            notice.setAttribute("aria-label","Detalle de la última operación");
            if (model.avisoArbol && !ocupado(model)) { notice.textContent += (notice.textContent ? " " : "") + model.avisoArbol; notice.hidden = false; notice.className += " warn"; notice.setAttribute("role","alert"); }
            if(model.loteId&&model.estado&&(model.estado.hayIncertidumbre||model.estado.estado==='PENDIENTE_VERIFICACION')){
                var uncertainResource=model.bloqueoFlujo&&model.bloqueoFlujo.recurso,uncertainReference='Lote '+model.loteId+(uncertainResource?' · '+(model.bloqueoFlujo.tipo==='RAICES'?'carpeta ':'archivo ')+uncertainResource.recursoId+(uncertainResource.intentoActivoId?' · intento '+uncertainResource.intentoActivoId:''):'');
                notice.textContent=uncertainReference+': resultado pendiente de verificación. Revisa Ver acciones'+(model.puedeConsultarDiagnostico?' y Ver diagnóstico':'')+' del archivo antes de repetir la importación.'+(model.mensaje?' '+model.mensaje:'');
                notice.hidden=false;notice.setAttribute('role','alert');
            }
            notice.tabIndex = notice.hidden ? -1 : 0;
            Array.prototype.forEach.call(steps.children, function (step, index) { var current = model.etapa < 2 ? 0 : model.etapa - 1, inner = step.firstChild; inner.className = "step" + (index < current ? " done" : ""); inner.firstChild.textContent = index < current ? "✓" : index + 1; if (index === current) { step.setAttribute("aria-current", "step"); inner.setAttribute("aria-current","step"); } else { step.removeAttribute("aria-current"); inner.removeAttribute("aria-current"); } });
            content.textContent = ""; summary.textContent = ""; footer.textContent = ""; feedback.textContent = model.ultimaConsulta ? "Estado actualizado " + new Date(model.ultimaConsulta).toLocaleTimeString() + " · consulta " + model.consultasCompletadas : "";
            feedback.hidden = !model.ultimaConsulta; shortcuts.appendChild(feedback);
            if(!model.loteId && (model.decisionConfirmacion || model.planPendienteId)){
                var confirmation=model.decisionConfirmacion,confirmationPanel=node("section",undefined,"doc136-recepcion doc136-confirmacion"),confirmationActions=node("div",undefined,"doc136-actions");
                confirmationPanel.setAttribute("aria-label","Recuperación de confirmación del plan");
                add(confirmationPanel,node("h4","Confirmación de la revisión "+(confirmation?confirmation.planId:model.planPendienteId)),node("p",confirmation&&confirmation.accionDisponible==="REINTENTAR_CONFIRMACION"?"Puedes confirmar la misma revisión. No se crea otro plan ni se envían archivos.":confirmation&&confirmation.accionDisponible==="PREPARAR_REVISION"?"La revisión venció sin lote. Puedes seleccionar los originales para preparar otra revisión.":"Consulta el resultado antes de volver a confirmar o preparar otra revisión. La consulta no repite efectos."));
                confirmationActions.appendChild(button("Consultar confirmación de la revisión","consultar-confirmacion",null,ocupado(model)));
                if(confirmation&&confirmation.accionDisponible==="REINTENTAR_CONFIRMACION"){confirmationActions.appendChild(button("Confirmar la misma revisión","reintentar-confirmacion",null,ocupado(model)));}
                if(confirmation&&confirmation.accionDisponible==="PREPARAR_REVISION"){confirmationActions.appendChild(button("Seleccionar originales para nueva revisión","nueva-revision-confirmacion",null,ocupado(model)));}
                confirmationPanel.appendChild(confirmationActions);content.appendChild(confirmationPanel);
            }
            if (model.consulta && !model.estado && model.decisionConfirmacion){configuration.hidden=true;organizeFooter();return;}
            if (model.consulta && !model.estado) { sectionHead("Consulta una importación","Escribe la referencia o usa el último lote guardado."); queryForm(content,model); summary.textContent = "Consulta y recuperación de referencias. La autorización se comprueba en el servidor."; configuration.hidden = true; organizeFooter(); if (restore && !queryModal.open) { var input = content.querySelector("[data-doc111-reference]"); (input && !input.disabled ? input : dialog).focus(); } return; }
            configuration.hidden = false;
            summary.appendChild(node("h3", model.consulta ? "Seguimiento" : "Configuración"));
            var profile = model.perfil, config = profile && profile.Configuracion;
            if (!model.consulta) { summary.appendChild(node("p", profile ? "Perfil " + profile.PerfilId + " · versión " + profile.NumeroVersion : "Selecciona una versión publicada.")); }
            if (config) {
                summary.appendChild(node("p", "Gabinete: " + config.GabineteId));
                summary.appendChild(node("p", "Integridad: " + (config.ModoIntegridad === "PARCIAL_PERMITIDO" ? "Se permiten resultados parciales" : (config.AmbitoIntegridad === "LOTE" ? "Completa por lote" : "Completa por expediente"))));
                summary.appendChild(node("p", "Clasificación: " + [config.FondoRef, config.InstrumentoRef, config.AreaRef, config.SerieRef, config.SubserieRef].filter(Boolean).join(" / ")));
            }
            var inventory = model.manifiesto;
            function identity(rootId, fileId) {
                var r = inventory.raices.filter(function (item) { return item.idCliente === rootId; })[0], f = inventory.archivos.filter(function (item) { return item.idCliente === fileId; })[0];
                return (r ? r.nombre + " (" + rootId + ")" : rootId || "Global") + (fileId ? " / " + (f ? f.nombre + " (" + fileId + ")" : fileId) : "");
            }
            function revisionIncident(incident, result) {
                if (incident.Codigo !== "CODIGO_EXPEDIENTE_EXISTENTE") { return model.describirIncidencia ? model.describirIncidencia(incident) : "Revisa la regla del campo indicado."; }
                var detail = node("div"), roots = (result.Elementos || []).filter(function (item) { return incident.Ambito === "RAIZ" && incident.RaizIdCliente && !incident.ArchivoIdCliente && item.Ambito === "RAIZ" && item.RaizIdCliente === incident.RaizIdCliente && !item.ArchivoIdCliente; }), codes = roots.length === 1 ? roots[0].Valores.filter(function (value) { return value.DestinoTipo === "CAMPO_EXPEDIENTE" && value.DestinoRef === "CODIGO" && value.Diferido !== true; }) : [];
                if (codes.length === 1 && typeof codes[0].Valor === "string" && codes[0].Valor.trim() && codes[0].Valor.length <= 45 && !/[\x00-\x1f\x7f-\x9f\uD800-\uDFFF]/.test(codes[0].Valor)) { detail.appendChild(node("p", "Código del expediente: «" + codes[0].Valor + "».")); }
                var copy = Object.assign({}, incident, {Campo:""});
                detail.appendChild(node("p", model.describirIncidencia ? model.describirIncidencia(copy) : "Ya existe un expediente con este código en la misma empresa y área. Revisa los datos previstos y la regla del código antes de preparar una nueva revisión."));
                return detail;
            }
            if (!model.consulta) { summary.appendChild(node("p", inventory.raices.length + " carpetas · " + inventory.archivos.length + " archivos seleccionados")); }
            else if (model.estado) { summary.appendChild(node("p", model.estado.totalRaices + " carpetas · " + model.estado.totalArchivos + " archivos del inventario original")); }
            if (model.loteId) { summary.appendChild(node("p", "Lote: " + model.loteId)); }
            summary.appendChild(node("p", "Cerrar conserva la referencia del lote confirmado. Los archivos locales pendientes pueden requerir una nueva selección."));
            if (model.progresoPreparacion) {
                var preparationProgress = model.progresoPreparacion, preparationPanel = node("section",undefined,"notice doc120-preparation-progress"), progressBar = node("progress");
                preparationPanel.setAttribute("role","status"); preparationPanel.setAttribute("aria-live","polite");
                preparationPanel.appendChild(node("strong",preparationProgress.pausada&&!ocupado(model)?"Revisión en pausa":preparationProgress.fase === "REGISTRAR" ? "Registrando el inventario de la carpeta" : preparationProgress.fase === "REVISION" ? "Preparando la vista de revisión" : "Revisando los datos de los archivos"));
                preparationPanel.appendChild(node("p", (preparationProgress.archivosRevisados || 0) + " de " + preparationProgress.totalArchivos + " archivos revisados. Todavía no se envían PDF ni se crean expedientes."));
                progressBar.max = preparationProgress.totalArchivos; progressBar.value = preparationProgress.archivosRevisados || 0; progressBar.setAttribute("aria-label","Archivos revisados"); preparationPanel.appendChild(progressBar);
                if(ocupado(model)){preparationPanel.appendChild(button(preparationProgress.pausada?"Pausando revisión…":"Pausar revisión","pausar-preparacion",null,!!preparationProgress.pausada));}
                content.appendChild(preparationPanel);
            }
            if (model.etapa === 0 || model.etapa === 1) {
                sectionHead("Selecciona qué vas a importar","Elige el perfil y agrega una carpeta por cada expediente.",1);
                var form = node("div",undefined,"form-row"), profileField = node("label","Perfil de importación","field"), select = node("select"); select.setAttribute("data-doc111-profile","1"); select.setAttribute("aria-label","Perfil publicado"); select.disabled = ocupado(model);
                var empty = node("option","Selecciona un perfil"); empty.value = ""; select.appendChild(empty);
                model.perfiles.forEach(function (p) { var option = node("option",(p.Configuracion.NombreVisible || "Perfil " + p.PerfilId) + " · versión " + p.NumeroVersion); option.value = p.VersionId; option.selected = profile && profile.VersionId === p.VersionId; select.appendChild(option); }); add(profileField,select,node("small","Define cómo se interpretan los nombres y los datos del documento."));
                if (model.masPerfiles) { var more = button("Más perfiles","mas-perfiles",null,ocupado(model)); more.className = "subtle doc111-profile-more"; profileField.appendChild(more); }
                var destField = node("div","Destino de los expedientes","field"); add(destField,add(node("div",undefined,"read-value"),icon("lock"),node("span",model.contexto.rutaCanonica)),node("small","Corresponde al nivel que elegiste antes de abrir la importación.")); add(form,profileField,destField); content.appendChild(form);
                if(model.requiereFechaImportacion){
                    var dateField=node("label","Fecha inicial de los expedientes","field doc128-import-date"),dateInput=node("input"),dateHelp=node("small","Se aplicará a todos los expedientes nuevos de esta importación");
                    dateInput.type="date";dateInput.min="1000-01-01";dateInput.max="9999-12-31";dateInput.value=model.fechaInicialImportacion || "";dateInput.required=true;dateInput.disabled=ocupado(model);dateInput.setAttribute("data-doc128-fecha","1");dateInput.setAttribute("aria-label","Fecha inicial de los expedientes");dateInput.setAttribute("aria-required","true");
                    dateHelp.id="doc128-fecha-ayuda";dateInput.setAttribute("aria-describedby",dateHelp.id+(model.fechaImportacionError?" doc128-fecha-error":""));
                    dateInput.setAttribute("aria-invalid",model.fechaImportacionError?"true":"false");add(dateField,dateInput,dateHelp);form.appendChild(dateField);
                    if(model.fechaImportacionError){var dateError=node("span",model.fechaImportacionError,"doc128-date-error");dateError.id="doc128-fecha-error";dateError.setAttribute("role","alert");dateField.appendChild(dateError);}
                }
                var selection = node("section",undefined,"selection"), selectionTitle = node("div",undefined,"selection-title"), folderButton=button("Agregar carpeta","agregar",null,ocupado(model) || !profile || !model.selectorDisponible); selection.setAttribute("aria-label","Carpetas seleccionadas");folderButton.setAttribute('aria-describedby','doc120-permiso-carpeta');add(selectionTitle,add(node("h4"),node("span","Carpetas seleccionadas "),badge(inventory.raices.length)),folderButton);selection.appendChild(selectionTitle);
                var consentHelp=node('p','El navegador puede pedir permiso con el botón «Subir». Ese permiso permite leer la carpeta seleccionada. El contenido de los PDF se enviará al pulsar «Confirmar e importar».','doc120-folder-permission');consentHelp.id='doc120-permiso-carpeta';selection.appendChild(consentHelp);
                if (!inventory.raices.length) { selection.appendChild(add(node("div",undefined,"empty"),icon("folder"),node("strong","Agrega tu primera carpeta"),node("p","Selecciona una carpeta en este equipo. Puedes agregar varias, una por selección."))); }
                inventory.raices.slice((model.paginaRaices-1)*10,model.paginaRaices*10).forEach(function (r) { var files = inventory.archivos.filter(function (f) { return f.raizIdCliente === r.idCliente; }), info = add(node("div",undefined,"folder-info"),node("span",r.nombre,"folder-name"),node("span",files.length + " archivos · " + bytes(files.reduce(function (n,f) { return n + Number(f.bytes); },0)),"folder-sub")); var remove = button("Quitar","quitar-raiz",r.idCliente,ocupado(model)); remove.className = "subtle"; selection.appendChild(add(node("div",undefined,"folder-row"),add(node("div",undefined,"folder-glyph"),icon("folder")),info,remove)); }); pager(selection,model.paginaRaices,inventory.raices.length,10,"pagina-raices",ocupado(model)); content.appendChild(selection);
                if (inventory.archivos.length) { var selectedFiles = disclosure(content,"inventario-archivos","Ver archivos seleccionados (" + inventory.archivos.length + ")",false); selectedFiles.appendChild(table(["Archivo","Ruta relativa","Tamaño","Acción"],inventory.archivos.slice((model.paginaArchivos-1)*20,model.paginaArchivos*20).map(function (f) { return [f.nombre,f.rutaRelativa,bytes(f.bytes),button("Quitar","quitar-archivo",f.idCliente,ocupado(model))]; }),true)); pager(selectedFiles,model.paginaArchivos,inventory.archivos.length,20,"pagina-archivos",ocupado(model)); }
                footer.appendChild(node("p",model.puedeContinuarPreparacion?'Continúa esta misma revisión; no se enviarán PDF ni se confirmará la importación.':"Revisa los datos antes de confirmar el plan.")); footer.appendChild(button(model.puedeContinuarPreparacion?"Continuar revisión":"Preparar revisión",model.puedeContinuarPreparacion?'continuar-preparacion':"preparar",null,ocupado(model) || !profile || !inventory.archivos.length));
            } else if (model.etapa === 2) {
                sectionHead("Revisa antes de importar","Comprueba cómo quedarán los expedientes en el destino seleccionado.",2); var result = model.plan && model.plan.resultado;
                if (result) {
                    stats(content,[[result.UnidadesElegibles.length+' / '+inventory.raices.length,"carpetas listas"],[inventory.archivos.length,"PDF seleccionados"],[(result.Incidencias || []).length,"incidencias de revisión"]]);
                    content.appendChild(add(node("div",undefined,"table-head"),node("h4","Selección revisada"),badge(profile ? profile.Configuracion.NombreVisible || "Perfil " + profile.PerfilId : "Perfil confirmado")));
                    var reviewed=node('ul',undefined,'doc120-review-list');reviewed.setAttribute('aria-label','Carpetas revisadas');inventory.raices.slice(((model.paginaRaicesRevision || 1)-1)*10,(model.paginaRaicesRevision || 1)*10).forEach(function (r) {
                        var files = inventory.archivos.filter(function (f) { return f.raizIdCliente === r.idCliente; });
                        var entries=(result.Elementos||[]).filter(function(e){return e.Ambito==='RAIZ'&&e.RaizIdCliente===r.idCliente&&!e.ArchivoIdCliente;});
                        function planned(field){var values=entries.length===1?entries[0].Valores.filter(function(v){return v.DestinoTipo==='CAMPO_EXPEDIENTE'&&v.DestinoRef===field;}):[];return values.length===1&&!values[0].Diferido?values[0].Valor:'Consulta los datos previstos';}
                        var ready=result.UnidadesElegibles.indexOf(r.idCliente)!==-1,card=node('li',undefined,'doc120-review-card'),heading=add(node('div',undefined,'doc120-review-heading'),add(node('div'),node('span','Carpeta seleccionada','small muted'),node('strong',r.nombre)),badge(ready?'Lista para importar':'Consulta las incidencias',ready?'green':'amber'));
                        var fields=node('dl',undefined,'doc120-review-values');['CODIGO','NOMBRE'].forEach(function(field){fields.appendChild(add(node('div'),node('dt',field==='CODIGO'?'Código del expediente':'Nombre informativo'),node('dd',planned(field))));});
                        reviewed.appendChild(add(card,heading,fields,node('p',files.length+' '+(files.length===1?'PDF seleccionado':'PDF seleccionados'),'small muted')));
                    });content.appendChild(reviewed);if(inventory.raices.length>10){pager(content,model.paginaRaicesRevision||1,inventory.raices.length,10,"pagina-raices-revision",ocupado(model));}
                    var incidents = result.Incidencias || [];
                    if (incidents.length) { var issues = disclosure(content,"incidencias","Incidencias de revisión (" + incidents.length + ")",true); issues.appendChild(table(["Raíz / archivo", "Campo", "Incidencia"], incidents.slice((model.paginaIncidencias - 1) * 20, model.paginaIncidencias * 20).map(function (i) { return [identity(i.RaizIdCliente, i.ArchivoIdCliente), i.Codigo === "CODIGO_EXPEDIENTE_EXISTENTE" ? "Código del expediente" : /^[A-Za-z0-9_:]{1,96}$/.test(i.Campo || "") ? i.Campo : "selección", revisionIncident(i,result)]; }),true)); pager(issues, model.paginaIncidencias, incidents.length, 20, "pagina-incidencias", ocupado(model)); }
                    var values = result.Elementos || [], anticipated = disclosure(content,"valores","Ver datos previstos de los expedientes",false);
                    var listNames=values.some(function(item){return typeof item.NombreListadoDocumental==='string';}),valueHeaders=["Raíz / archivo", "Valores resueltos o diferidos"];
                    if(listNames){valueHeaders.push('Nombre del listado documental');}
                    anticipated.appendChild(table(valueHeaders, values.slice((model.paginaValores - 1) * 10, model.paginaValores * 10).map(function (item) { var row=[identity(item.RaizIdCliente, item.ArchivoIdCliente), item.Valores.map(function (v) { return v.DestinoRef + ": " + (v.Diferido ? "Pendiente: " + v.PropiedadPendiente : v.Valor); }).join(" · ")];if(listNames){row.push(typeof item.NombreListadoDocumental==='string'?item.NombreListadoDocumental:'No aplica');}return row; })));
                    pager(anticipated, model.paginaValores, values.length, 10, "pagina-valores", ocupado(model));
                }
                footer.appendChild(node("p", "Al confirmar autorizas enviar los PDF, crear sus expedientes, preparar los datos y guardar los documentos. Puedes pausar entre operaciones.")); footer.appendChild(button("Cambiar selección", "etapa", 1, ocupado(model) || model.confirmacionIncierta));
                footer.appendChild(button("Confirmar e importar", "confirmar-importar", null, ocupado(model) || !model.confirmable || model.confirmacionIncierta));
            } else {
                sectionHead(labels.section,labels.copy,model.consulta ? null : 3);
                if (model.estado && model.estado.estado) { var stateHead = content.lastChild, stateTag = stateHead.querySelector(".tag"); if (stateTag) { stateTag.textContent = model.estado.estado; } else { stateHead.appendChild(badge(model.estado.estado,"blue")); } }



                var statusButton = button("Actualizar estado", "consultar", null, ocupado(model)); content.appendChild(statusButton);
                if (model.resultados) {

                    var send = button(model.archivosParaEnviar === 1 ? "Enviar archivo" : "Enviar " + (model.archivosParaEnviar || 0) + " archivos", "enviar", null, ocupado(model) || !model.puedeEnviar); send.setAttribute("data-doc111-send-count",model.archivosParaEnviar || 0); send.title = "Solo archivos pendientes de la página filtrada seleccionados en este equipo"; content.appendChild(send);

                }
                if (model.estado) {
                    if (model.estado.accionesPermitidas.indexOf("CONSULTAR_RAICES") !== -1) { filters(content, true, model.filtrosRaices, ocupado(model)); }
                    filters(content, false, model.filtrosArchivos, ocupado(model));
                }
                if (model.estado && model.estado.accionesPermitidas.indexOf("SOLICITAR_DETENCION") !== -1) { content.appendChild(button("Solicitar detención", "detener", null, ocupado(model) || model.mutacionIncierta)); }
                var candidate = null, candidates = [];
                function resourceActions(resource, raiz) {
                    var group = node("span",undefined,"doc111-resource-actions"), labels = {CREAR_EXPEDIENTE:"Crear expediente", RETOMAR_CREACION:"Retomar creación", MATERIALIZAR_VALORES:"Preparar índices", ALMACENAR:reservaLiberada(model,resource)?"Reintentar guardado":"Almacenar archivo", RECONCILIAR:"Verificar intento", CERRAR_RESERVA:"Recuperar archivo", CONSULTAR_RECEPCION:"Revisar recepción", CONSULTAR_CREACION:"Revisar creación", CONSULTAR_REEVALUACION:"Revisar índices rechazados", CONSULTAR_PREPARADO:"Revisar intento detenido", CERRAR_PREPARADO:"Cerrar intento sin guardado", CONFIRMAR_RETORNO:"Confirmar documento observado", REANUDAR_SELECCION:"Reanudar sin procesar archivos", GUARDAR_SELECCION:"Guardar sólo este archivo"};
                    (model.accionesRecurso ? model.accionesRecurso(resource, raiz) : []).forEach(function (phase) {
                        var actionName={CONSULTAR_REEVALUACION:"consultar-reevaluacion-valores",CONSULTAR_CREACION:"consultar-recuperacion-creacion",CONSULTAR_RECEPCION:"consultar-recuperacion-recepcion",RECONCILIAR:"reconciliar",CERRAR_RESERVA:"cerrar-reserva",CONSULTAR_PREPARADO:"consultar-cierre-preparado",CERRAR_PREPARADO:"cerrar-preparado",CONFIRMAR_RETORNO:"confirmar-retorno",REANUDAR_SELECCION:"reanudar-seleccion",GUARDAR_SELECCION:"guardar-seleccion"}[phase]||"fase";
                        var operationButton = button(labels[phase] + " " + resource.recursoId, actionName, {tipo:raiz ? "RAICES" : "ARCHIVOS", id:resource.recursoId, fase:phase}, ocupado(model));
                        candidates.push({button:operationButton,group:group,resource:resource,root:raiz,title:labels[phase]});
                    });
                    var choose = button("Ver acciones","ver-accion",{tipo:raiz ? "RAICES" : "ARCHIVOS",id:resource.recursoId},ocupado(model)); choose.setAttribute("aria-label","Ver acciones de " + (raiz ? "carpeta " : "archivo ") + resource.recursoId); group.appendChild(choose);
                    if(!raiz&&model.estado.accionesPermitidas.indexOf('CONSULTAR_CONTINUIDAD_SEGURA')!==-1&&resource.estado==='NO_INICIADO'&&resource.estadoRecepcion==='RECIBIDO'){group.appendChild(button('Revisar continuidad '+resource.recursoId,'revisar-continuidad',resource.recursoId,ocupado(model)||!!model.mutacionIncierta));}
                    if(!raiz&&model.estado.accionesPermitidas.indexOf("CONSULTAR_REVISION_DOCUMENTAL")!==-1&&resource.estado==="INCIERTO"&&resource.intentoActivoId&&resource.documentoId){group.appendChild(button("Revisar documento existente "+resource.recursoId,"revisar-documento",resource.recursoId,ocupado(model)));}
                    if(model.puedeConsultarDiagnostico){group.appendChild(button('Ver diagnóstico '+resource.recursoId,'historial-diagnostico',{tipoRecurso:raiz?'RAIZ':'ARCHIVO',recursoId:resource.recursoId},false));}
                    if(model.puedeConsultarNombre && !raiz && resource.estadoRecepcion==='RECIBIDO'){group.appendChild(button((resource.estado==='NO_INICIADO'?'Corregir nombre ':'Ver nombre ')+resource.recursoId,'ver-nombre',resource.recursoId,ocupado(model)||!!(model.correccionNombre&&model.correccionNombre.incierta)));}
                    if(model.puedeConsultarIndices && !raiz && resource.estadoRecepcion==='RECIBIDO'){group.appendChild(button((resource.estado==='NO_INICIADO'?'Corregir índices ':'Ver índices ')+resource.recursoId,'ver-indices',resource.recursoId,ocupado(model)||!!model.mutacionIncierta||!!model.correccionIndices));}
                    if(raiz && model.reseleccionCarpetaDisponible && (model.consulta || model.coordinacion && model.coordinacion.estado === "needs-original") && ["COMPLETADA","BLOQUEADO","CANCELADA"].indexOf(resource.estado) === -1){group.appendChild(button("Vincular carpeta de originales","vincular-carpeta",resource.recursoId,ocupado(model) || model.mutacionIncierta));}
                    if (raiz && resource.estado === "PENDIENTE" && !resource.expedienteId && !resource.tieneIntentoActivo && resource.recepcionListaParaCrear !== true) {
                        var scope = model.estado && model.estado.ambitoIntegridad === "LOTE" ? "del lote" : "de esta carpeta";
                        var partial = model.estado && model.estado.modoIntegridad === "PARCIAL_PERMITIDO";
                        group.appendChild(node("span", partial ? "Recibe al menos un archivo elegible de esta carpeta y consulta el estado para crear el expediente." : "Completa la recepción de los archivos " + scope + " y consulta el estado para crear el expediente."));
                    }
                    return group;
                }
                if (model.raices) {
                    content.appendChild(node("h4", "Carpetas del lote"));
                    content.appendChild(table(["Carpeta", "Expediente", "Estado", "Acciones"], model.raices.elementos.map(function (r) {
                        return [add(node("div"),node("strong",r.nombre),node("span","Referencia de carpeta: " + r.recursoId,"small muted")), r.codigoExpediente || r.nombreExpediente || r.expedienteId || "Pendiente", badge(r.estado,r.estado === "EXPEDIENTE_CONFIRMADO" ? "green" : ""), resourceActions(r, true)];
                    }), true));
                    pager(content, model.raices.pagina, model.raices.totalFiltrado, model.raices.tamanoPagina, "pagina-raices-resultado", ocupado(model));
                }
                if (model.resultados) {
                    var page = model.resultados;
                    content.appendChild(table(["Archivo y raíz", "Recepción", "Efecto documental", "Acciones"], page.elementos.map(function (f) {
                        var pending = (f.estadoRecepcion === "PENDIENTE" || model.reenvioRecepcionDisponible && model.reenvioRecepcionDisponible(f)) && f.estado === "NO_INICIADO" && !f.tieneIntentoActivo;
                        var controls = resourceActions(f,false); if (pending && !(model.originalDisponible && model.originalDisponible(f))) { controls.appendChild(button("Reseleccionar archivo " + f.recursoId,"reseleccionar",f.recursoId,ocupado(model))); }
                        return [add(node("div",undefined,"file-name"),node("span","PDF","pdf"),add(node("div"),node("strong",f.nombre || f.rutaRelativa),node("span",(f.rutaRelativa || f.nombre) + " · carpeta " + f.raizId + " · archivo " + f.recursoId,"small muted"))),badge(f.estadoRecepcion,f.estadoRecepcion === "RECIBIDO" ? "green" : ""),add(node("div"),badge(f.estado),f.documentoId ? node("span","Documento " + f.documentoId,"small muted") : null),controls];
                    }), true));
                    var manualNote=node("p", "Envío manual: el botón Enviar archivo(s) recibe pendientes y rechazos con reenvío autorizado, seleccionados en este equipo de la página filtrada. Continuar importación revisa todo el lote. Recibir no equivale a almacenar.");
                    pager(content, page.pagina, page.totalFiltrado, page.tamanoPagina, "pagina-resultados", ocupado(model));
                    if (model.estado && model.estado.accionesPermitidas.indexOf("EXPORTAR_PAGINA") !== -1) { footer.appendChild(button("Exportar esta página", "exportar", null, ocupado(model))); }
                }
            }
            if(model.etapa===3&&model.documentoPendiente){var pendingDocument=node('section',undefined,'doc136-recepcion doc136-documento');add(pendingDocument,node('h4','Recuperación documental sin confirmar · archivo '+model.documentoPendiente.archivoId),node('p','Conserva el intento '+model.documentoPendiente.intentoId+'. Consultar el resultado no repite el guardado ni la recuperación.'),button('Consultar resultado documental','resultado-recuperacion-documento',null,ocupado(model)));content.appendChild(pendingDocument);}
            if(model.etapa===3&&model.estado&&(model.estado.reevaluacionValoresVersion===1||model.reevaluacionPendiente)){
                if(model.reevaluacionPendiente){var pendingValues=node('section',undefined,'doc136-recepcion doc136-valores');add(pendingValues,node('h4','Reevaluación sin confirmar · archivo '+model.reevaluacionPendiente.archivoId),node('p','Consulta el resultado antes de volver a actuar. La consulta no ejecuta proveedores ni almacena documentos.'),button('Consultar resultado de reevaluación','resultado-reevaluacion-valores',null,ocupado(model)||model.estado.reevaluacionValoresVersion!==1));content.appendChild(pendingValues);}
                Object.keys(model.reevaluacionValores||{}).forEach(function(id){var row=model.resultados&&model.resultados.elementos.filter(function(r){return r.recursoId===id;})[0],c=model.capacidadReevaluacionValores&&model.capacidadReevaluacionValores(row);if(!c){return;}var panel=node('section',undefined,'doc136-recepcion doc136-valores'),actions=node('div',undefined,'doc136-actions'),value={tipo:'ARCHIVOS',id:id};panel.tabIndex=-1;panel.setAttribute('aria-label','Reevaluación de índices del archivo '+id);add(panel,node('h4','Índices rechazados · archivo '+id),node('p',c.mensaje),node('p','Código: '+c.motivoCodigo));if(c.elegible){actions.appendChild(button('Reevaluar índices sin almacenar','reevaluar-valores',value,ocupado(model)||!!model.mutacionIncierta));}actions.appendChild(button('Actualizar revisión de índices','consultar-reevaluacion-valores',value,ocupado(model)));panel.appendChild(actions);content.appendChild(panel);});
            }
            if(model.etapa===3&&model.estado&&model.estado.recuperacionCreacionVersion===1){
                Object.keys(model.recuperacionCreacion||{}).forEach(function(id){
                    var row=model.raices&&model.raices.elementos.filter(function(r){return r.recursoId===id;})[0],c=model.capacidadCreacion&&model.capacidadCreacion(row);if(!c){return;}
                    var panel=node('section',undefined,'doc136-recepcion doc136-creacion'),actions=node('div',undefined,'doc136-actions'),value={tipo:'RAICES',id:id};panel.tabIndex=-1;panel.setAttribute('aria-label','Recuperación de creación de carpeta '+id);
                    add(panel,node('h4','Creación del expediente · carpeta '+id),node('p',c.mensaje),node('p','Lote '+c.loteId+' · intento '+c.intentoId+' · código '+c.motivoCodigo));
                    if(c.expedienteId){panel.appendChild(node('p','Expediente '+c.expedienteId+' · relación '+c.relacionNivelId));}
                    if(c.accionDisponible==='VERIFICAR'){actions.appendChild(button('Verificar el expediente existente','reconciliar',value,ocupado(model)||!!model.mutacionIncierta));}
                    actions.appendChild(button('Actualizar estado del lote','consultar',null,ocupado(model)));panel.appendChild(actions);content.appendChild(panel);
                });
            }
            if (model.etapa === 3 && model.estado && (model.estado.recuperacionRecepcionVersion === 1 || model.recepcionPendiente)) {
                var receiptPending=model.recepcionPendiente;
                if(receiptPending){
                    var pendingReceiptPanel=node("section",undefined,"doc136-recepcion");pendingReceiptPanel.setAttribute("aria-label","Recuperación de recepción sin confirmar");
                    add(pendingReceiptPanel,node("h4","Recuperación sin confirmar · archivo "+receiptPending.archivoId),node("p","Consulta el resultado antes de volver a actuar. La consulta no repite la recuperación ni reenvía el PDF."),button("Consultar resultado de recuperación","consultar-resultado-recepcion",null,ocupado(model)||model.estado.recuperacionRecepcionVersion!==1));
                    if(model.estado.recuperacionRecepcionVersion!==1){pendingReceiptPanel.appendChild(node("p","La versión actual del servidor no admite esta consulta. Conserva la referencia y solicita diagnóstico; no repitas la recuperación."));}
                    content.appendChild(pendingReceiptPanel);
                }
                Object.keys(model.recuperacionRecepcion||{}).forEach(function(id){
                    var receiptRow=model.resultados&&model.resultados.elementos.filter(function(r){return r.recursoId===id;})[0],receipt=model.capacidadRecepcion&&model.capacidadRecepcion(receiptRow);
                    if(!receipt){return;}
                    var panel=node("section",undefined,"doc136-recepcion"),actions=node("div",undefined,"doc136-actions"),value={tipo:"ARCHIVOS",id:id};
                    panel.setAttribute("aria-label","Recuperación de recepción del archivo "+id);panel.setAttribute("tabindex","-1");
                    add(panel,node("h4","Recepción del archivo "+id),node("p",receipt.mensaje),node("p","Código: "+receipt.motivoCodigo));
                    var disabled=ocupado(model)||!!model.mutacionIncierta||!!receiptPending;
                    if(receipt.acciones.indexOf("VERIFICAR")!==-1){actions.appendChild(button("Verificar recepción sin reenviar","verificar-recepcion",value,disabled));}
                    if(receipt.acciones.indexOf("CERRAR_SIN_EFECTOS")!==-1){actions.appendChild(button("Cerrar intento sin efectos","cerrar-recepcion",value,disabled));}
                    if(model.reenvioRecepcionDisponible&&model.reenvioRecepcionDisponible(receiptRow)){actions.appendChild(button("Vincular original para nuevo envío","reseleccionar",id,ocupado(model)));}
                    actions.appendChild(button("Actualizar revisión de recepción","consultar-recuperacion-recepcion",value,ocupado(model)));panel.appendChild(actions);content.appendChild(panel);
                });
            }
            if (model.etapa === 3 && model.loteId) {
                var blocking = model.bloqueoFlujo;
                candidate = candidates.filter(function (c) { return selectedResource && c.resource.recursoId === selectedResource.id && (c.root ? "RAICES" : "ARCHIVOS") === selectedResource.tipo; })[0];
                if (!candidate && selectedResource && selectedResource.tipo === "RAICES") { candidate = candidates.filter(function (c) { return !c.root && c.resource.raizId === selectedResource.id; })[0]; }
                if (!selectedResource) { candidate = candidates[0]; }
                if (blocking) { candidate = blocking.recurso && candidates.filter(function (c) { return c.resource.recursoId === blocking.recurso.recursoId && (c.root ? "RAICES" : "ARCHIVOS") === blocking.tipo; })[0]; }
                var chosenRoot = selectedResource && selectedResource.tipo === "RAICES", chosen = candidate && candidate.resource, chosenIsRoot = candidate && candidate.root;
                if (blocking && blocking.recurso) { chosen = blocking.recurso; chosenIsRoot = blocking.tipo === "RAICES"; }
                if (!chosen && selectedResource) { var selectedPage = chosenRoot ? model.raices : model.resultados; chosen = selectedPage && selectedPage.elementos.filter(function (r) { return r.recursoId === selectedResource.id; })[0]; chosenIsRoot = chosenRoot; }
                if (!chosen) { chosen = model.resultados && model.resultados.elementos[0] || model.raices && model.raices.elementos[0]; chosenIsRoot = !(model.resultados && model.resultados.elementos.length); }
                if (blocking && blocking.fueraDePagina) { chosen = null; chosenIsRoot = false; }
                var promote = candidate && candidate.button, guideTitle = candidate && {CREAR_EXPEDIENTE:"La recepción de esta carpeta está completa",MATERIALIZAR_VALORES:"El expediente está creado",ALMACENAR:"Los índices están preparados",RECONCILIAR:"Hay un intento por verificar"}[candidate.button.doc111Value.fase], guideCopy = candidate && {CREAR_EXPEDIENTE:"Puedes solicitar la creación de su expediente en el destino original. Los documentos todavía no están almacenados.",MATERIALIZAR_VALORES:"Prepara los índices del archivo con el perfil confirmado. Esta acción es independiente del almacenamiento.",ALMACENAR:"Solicita el almacenamiento de este archivo en el expediente confirmado. Se comprobarán nuevamente sus condiciones.",RECONCILIAR:"Verifica el resultado del intento registrado sobre este recurso. No se inicia una operación nueva."}[candidate.button.doc111Value.fase], glyph = candidate && candidate.root ? "folder" : "document";
                if (!blocking && model.puedeEnviar && !ocupado(model) && (!selectedResource || chosen && !chosenIsRoot && (chosen.estadoRecepcion === "PENDIENTE" || model.reenvioRecepcionDisponible && model.reenvioRecepcionDisponible(chosen)))) { promote = send; guideTitle = model.archivosParaEnviar === 1 ? "Archivo listo para enviar" : "Archivos listos para enviar"; guideCopy = "Se enviarán " + model.archivosParaEnviar + " archivos pendientes del listado que están seleccionados en tu equipo. Las demás fases requieren su acción explícita."; glyph = "upload"; }
                if (!blocking && !promote && chosen && !chosenIsRoot && chosen.estadoRecepcion === "PENDIENTE" && chosen.estado === "NO_INICIADO" && !chosen.tieneIntentoActivo && !model.mutacionIncierta) { promote = Array.prototype.filter.call(content.querySelectorAll('[data-doc111-action="reseleccionar"]'),function (b) { return b.doc111Value === chosen.recursoId; })[0]; guideTitle = "Vincula el archivo pendiente"; guideCopy = "Reselecciona el original. Se comprueban nombre, tamaño y fecha. La selección no lo envía y los ya recibidos se conservan."; }
                if (blocking) {
                    if(blocking.creacionConsultable){guideTitle='Revisa la creación pendiente';guideCopy='Consulta si hay una reserva sin inicio o una identidad de expediente verificable. Revisar no crea otro expediente.';glyph='refresh';}
                    else if(blocking.recepcionConsultable){guideTitle='Revisa la recepción pendiente';guideCopy='La consulta comprueba el temporal. Verificar su recepción o cerrar sin efectos son decisiones explícitas; ninguna guarda un documento ni reenvía el PDF.';glyph='refresh';}
                    else if(blocking.retornoConfirmable){guideTitle='Puedes confirmar el documento observado';guideCopy='El servidor comprobará sus relaciones y confirmará el resultado existente sin volver a escribir el PDF.';glyph='refresh';}
                    else if(blocking.preparadoCerrable){guideTitle='Puedes solicitar el cierre sin guardado';guideCopy='El servidor comprobará original, diario y exclusión. Cerrar conserva la pausa y no guarda un documento.';glyph='refresh';}
                    else if(blocking.preparadoConsultable){guideTitle='Revisa el intento documental detenido';guideCopy='La consulta comprueba si existe evidencia para solicitar un cierre sin invocación. No libera el intento ni inicia almacenamiento.';glyph='refresh';}
                    else if (blocking.requiereConsulta) { promote = null; guideTitle = "Consulta el resultado de la operación solicitada"; guideCopy = "La solicitud no devolvió confirmación. Todavía no se ha consultado su estado posterior. Consulta el lote antes de decidir cómo continuar; la operación no se repetirá automáticamente."; glyph = "refresh"; }
                    else if (blocking.verificable) { guideTitle = "Verifica el resultado del intento pendiente"; guideCopy = "El servidor permite comprobar este intento. Verificar no repite la creación ni el almacenamiento; puede conservar el bloqueo si la evidencia no alcanza."; glyph = "refresh"; }
                    else if (blocking.retomable) { guideTitle = "Puedes retomar la creación pendiente"; guideCopy = "Se conservarán esta importación y los archivos recibidos. Al confirmar se volverán a comprobar las condiciones para crear el expediente." + (model.estado.detencionSolicitada === true ? " Se levantará la detención consultada." : ""); glyph = "folder"; }
                    else if (blocking.recuperable) { guideTitle = "Puedes solicitar la recuperación del archivo"; guideCopy = "El servidor comprobará que el guardado no haya comenzado antes de liberar su reserva. El PDF recibido, los datos y el expediente se conservan."+(model.estado.detencionSolicitada===true?" El lote seguirá detenido. Reanudar la importación requerirá otra acción explícita.":" Después podrás reintentar el guardado de este archivo."); glyph = "refresh"; }
                    else { promote = null; guideTitle = blocking.fase === "CREAR_EXPEDIENTE" ? "La creación del expediente sigue sin confirmación" : "Hay una operación sin resultado confirmado"; guideCopy = blocking.fueraDePagina ? "El servidor informa un intento activo o incierto fuera de esta página o sus filtros. Revisa las carpetas y archivos para localizarlo. Actualizar solo consulta, no reanuda el proceso." : "El servidor conserva un intento activo para este recurso. Todavía no permite verificarlo ni repetirlo. Actualizar estado solo consulta: si permanece igual, este intento requiere diagnóstico antes de continuar con los índices y el almacenamiento."; glyph = "info"; }
                    if (!promote && !blocking.requiereConsulta && !blocking.solicitando) { promote = button("Revisar bloqueo","ver-bloqueo",null,ocupado(model)); }
                } else if (model.estado && model.estado.estado === "COMPLETADO") { guideTitle = "Importación completada"; guideCopy = "El servidor confirmó la finalización del lote. Puedes consultar el resultado de los archivos y descargar su seguimiento; no necesitas volver a enviarlos."; }
                else if (!promote && chosen && chosen.documentoId && ["ALMACENADO","COMPLETADO"].indexOf(chosen.estado) !== -1) { guideTitle = "El documento está guardado"; guideCopy = "Documento confirmado: " + chosen.documentoId + ". Consulta su expediente y el estado del lote. Los demás archivos conservan sus propias acciones pendientes."; }
                if (!blocking && candidate && candidate.button.doc111Value.fase === 'ALMACENAR' && reservaLiberada(model,candidate.resource)) { guideTitle = 'Reserva liberada; puedes volver a guardar'; guideCopy = 'El archivo todavía no se ha almacenado. Reintentar guardado solicita únicamente el almacenamiento de este archivo en su expediente confirmado.'; }
                if(!blocking&&candidate&&candidate.button.doc111Value.fase==='REANUDAR_SELECCION'){guideTitle='Intento cerrado; el lote sigue detenido';guideCopy='Puedes levantar la pausa sin procesar archivos. Después decidirás si guardar únicamente el archivo seleccionado.';}
                if(!blocking&&candidate&&candidate.button.doc111Value.fase==='GUARDAR_SELECCION'){guideTitle='Puedes solicitar el guardado de este archivo';guideCopy='Esta decisión sólo solicita el archivo seleccionado. Los demás documentos se conservan y no se inicia coordinación masiva.';}
                if (!blocking && !candidate && model.estado && model.estado.estado !== 'COMPLETADO' && selectedResource && selectedResource.tipo === 'ARCHIVOS' && reservaLiberada(model,{recursoId:selectedResource.id}) && model.resultados && !model.resultados.elementos.some(function(f){return f.recursoId===selectedResource.id;})) {
                    var hasFileFilters=Object.keys(model.filtrosArchivos || {}).some(function(k){return !!model.filtrosArchivos[k];});
                    chosen=null;glyph='refresh';guideTitle='Reserva liberada; el archivo cambió de estado';
                    guideCopy='El servidor confirmó la liberación de la reserva del archivo '+selectedResource.id+'. Su estado actual no aparece en esta página.'+(hasFileFilters?' Limpia los filtros de archivos para localizarlo por su referencia y consultar su resultado y acciones.':' Localízalo por su referencia en las páginas del listado para consultar su resultado y acciones.');
                    promote=hasFileFilters?button('Limpiar filtros de archivos','limpiar-resultados',null,ocupado(model)):null;
                }
                var guide = node("section",undefined,"action-panel doc111-next"), execution = node("div",undefined,"execution-message"); guide.setAttribute("aria-label","Siguiente acción disponible");
                add(execution,node("div",blocking && !blocking.retomable && !ocupado(model) ? "Estado que impide continuar" : "Siguiente acción disponible","eyebrow"),node("h4",ocupado(model) ? blocking && !blocking.solicitando ? "Consultando el estado registrado" : "Operación en curso" : guideTitle || (model.mutacionIncierta ? "Consulta el estado antes de repetir" : chosen && chosen.documentoId ? "El documento está guardado" : "Consulta los resultados y los requisitos pendientes")),node("p",ocupado(model) ? model.mensaje || "Espera la respuesta del servidor. No repitas la operación." : guideCopy || "La consulta no confirma planes, recibe archivos, crea expedientes ni almacena documentos. Los efectos inciertos requieren verificar su resultado."));
                if (chosen) { phaseList(execution,chosen,chosenIsRoot,model); } add(guide,add(node("div",undefined,"action-glyph"),icon(glyph || "info")),execution);
                if (blocking) { guide.className += " warn"; var diagnostic = add(node("p",undefined,"current-folder"),node("strong","Referencia para revisar: "),node("span","lote " + model.loteId + (chosen ? " · " + (chosenIsRoot ? "carpeta " : "archivo ") + chosen.recursoId : "") + (chosen && chosen.intentoActivoId ? " · intento " + chosen.intentoActivoId : ""))); execution.appendChild(diagnostic); var lastOperation = model.ultimaOperacion; if (lastOperation && lastOperation.estado === "SIN_CONFIRMAR") { execution.appendChild(node("p",(lastOperation.codigo ? "Código: " + lastOperation.codigo : "Respuesta sin confirmar") + (lastOperation.operacionId ? " · operación " + lastOperation.operacionId : ""),"small muted")); } diagnosticoBloqueo(execution,model,blocking); }
                else if (model.estado && model.estado.estado === "COMPLETADO") { guide.className += " complete"; }
                var selectedHeader = node("div",undefined,"table-head"), selectedCopy = add(node("div"),node("span",chosen ? (chosenIsRoot ? "Carpeta seleccionada" : "Archivo seleccionado") + " · referencia " + chosen.recursoId : "Lote " + model.loteId,"small muted"),node("h4",chosen ? chosen.nombre || chosen.rutaRelativa : "Resultados de la importación")), refreshControl = node("div",undefined,"query-control");
                add(refreshControl,statusButton,model.ultimaConsulta ? feedback : null); add(selectedHeader,selectedCopy,refreshControl); content.insertBefore(selectedHeader,content.querySelector(".doc111-filter-panel")); content.insertBefore(guide,content.querySelector(".doc111-filter-panel"));
                if (model.estado) { var statHost = node("div"); stats(statHost,[[model.estado.totalRaices,"carpetas originales"],[model.estado.totalArchivos,"archivos originales"],[bytes(model.estado.totalBytes),"tamaño original"]]); content.insertBefore(statHost.firstChild,guide.nextSibling); }
                if (promote) { promote.className = "primary doc111-primary"; footer.appendChild(promote); }
                else { statusButton.className = "primary doc111-primary"; footer.appendChild(statusButton); }
                if (send && (promote !== send || !selectedResource)) { var sendOptions = disclosure(content,"envio","Opciones de envío manual de esta página",false);add(sendOptions,manualNote,send); }
                else if(manualNote&&selectedResource){content.appendChild(manualNote);}
                footer.insertBefore(node("p",blocking && !blocking.retomable && !blocking.verificable && !blocking.recuperable && !blocking.requiereConsulta ? "Este intento impide continuar. Revisar el bloqueo no repite la operación." : "Cada botón solicita una operación. No se encadenan fases."),footer.firstChild);
                var rootPanel = content.querySelector('[data-doc111-panel="RAICES"]'), filePanel = content.querySelector('[data-doc111-panel="ARCHIVOS"]'), rootTitle = Array.prototype.filter.call(content.querySelectorAll("h4"),function (h) { return h.textContent === "Carpetas del lote"; })[0], fileTable = Array.prototype.slice.call(content.querySelectorAll(".doc111-table")).filter(function (t) { return t.querySelector("th") && t.querySelector("th").textContent === "Archivo y raíz"; })[0];
                if (rootTitle) { var rootSection = node("section",undefined,"resource-section"), rootTable = rootTitle.nextElementSibling, rootPager = rootTable && rootTable.nextElementSibling; content.insertBefore(rootSection,rootTitle); add(rootSection,add(node("div",undefined,"table-head"),rootTitle),rootPanel && rootPanel.doc111FilterBadge,rootPanel,rootTable); if (rootPager && rootPager.classList.contains("doc111-pager")) { rootSection.appendChild(rootPager); } }
                if (fileTable) { var fileSection = node("section",undefined,"resource-section"), filePager = fileTable.nextElementSibling; content.insertBefore(fileSection,fileTable); add(fileSection,add(node("div",undefined,"table-head"),node("h4","Archivos del lote")),filePanel && filePanel.doc111FilterBadge,filePanel,fileTable); if (filePager && filePager.classList.contains("doc111-pager")) { fileSection.appendChild(filePager); } }
                coordinacionVista(model,guide);
                if(model.estado.accionesPermitidas.indexOf('CONSULTAR_CONTINUIDAD_SEGURA')!==-1){content.appendChild(button('Revisar pendientes seguros','revisar-continuidad',null,ocupado(model)||!!model.mutacionIncierta));}
                if(model.continuidadPendiente&&model.continuidadPendiente.loteId===model.loteId){content.appendChild(button('Consultar resultado de continuidad','consultar-resultado-continuidad',null,ocupado(model)));}
                if(model.continuidadSegura){
                    var continuity=model.continuidadSegura,continuityPanel=node('section',undefined,'doc133-continuity');continuityPanel.setAttribute('aria-label','Continuidad de pendientes seguros');
                    add(continuityPanel,node('h4','Pendientes seguros'),node('p',continuity.puedeContinuar?'La comprobación inicial permite solicitar levantar la pausa. La exclusión física se comprobará al confirmar.':continuity.motivo==='LOTE_NO_PAUSADO'?'La pausa ya está levantada. Cada archivo mantiene sus comprobaciones de guardado.':'No se puede levantar la pausa con la capacidad consultada. Revisa los pendientes y el diagnóstico.'),node('p',continuity.excluidos.length+' archivos inciertos permanecen apartados.'));
                    continuityPanel.appendChild(table(['Archivo','Resultado de revisión'],continuity.recursos.map(function(r){return[r.archivoId,r.elegible?'Candidato independiente':'Se conserva sin procesar'];}),true));
                    if(continuity.puedeContinuar){continuityPanel.appendChild(button('Levantar pausa conservando incidencias','continuar-pendientes-seguros',null,ocupado(model)||!!model.mutacionIncierta));}
                    var continuitySelection=model.consultaContinuidad&&model.consultaContinuidad.archivoId,continuityFile=continuitySelection&&model.resultados&&model.resultados.elementos.filter(function(r){return r.recursoId===continuitySelection;})[0];
                    if(continuitySelection){continuityPanel.querySelector('h4').textContent='Continuidad del archivo '+continuitySelection;}
                    if(continuityFile&&continuity.loteId===model.loteId&&continuity.revisionLote===model.estado.revision&&continuity.recursos.some(function(r){return r.archivoId===continuitySelection&&r.elegible;})&&model.accionesRecurso&&model.accionesRecurso(continuityFile,false).indexOf('ALMACENAR')!==-1){add(continuityPanel,node('p','Puedes solicitar el guardado de este archivo. Los demás archivos conservan su estado.'),button('Almacenar sólo este archivo '+continuitySelection,'fase',{tipo:'ARCHIVOS',id:continuitySelection,fase:'ALMACENAR'},ocupado(model)));}
                    if(continuity.pagina>1){continuityPanel.appendChild(button('Anteriores','pagina-continuidad',continuity.pagina-1,ocupado(model)));}if(continuity.hayMas){continuityPanel.appendChild(button('Más pendientes','pagina-continuidad',continuity.pagina+1,ocupado(model)));}content.appendChild(continuityPanel);
                }
                function privateText(value){var text=node("span",value===null?"NULL":value);text.style.whiteSpace="pre-wrap";text.style.overflowWrap="anywhere";return text;}
                if(model.revisionDocumento){
                    var revision=model.revisionDocumento, panel=node("section",undefined,"doc133-document-review");panel.setAttribute("aria-label","Revisión del documento existente");
                    add(panel,node("h4","Revisión del archivo "+revision.archivoId),node("p",revision.completa?(revision.coincide?"Los metadatos comparados coinciden.":"Estas diferencias requieren revisión."):"La revisión está incompleta. Actualiza el estado y consulta el diagnóstico."));
                    var revisionLabels={nombre:"Nombre técnico en el gabinete",nombre_indice:"Nombre del archivo en el índice del expediente",segundo_nombre:"Nombre del listado documental",documento:"Referencia del documento",inventario:"Inventario del gabinete",expediente:"Expediente del gabinete",usuario:"Usuario del gabinete",gabinete:"Gabinete",documento_inventario:"Documento del inventario",expediente_inventario:"Expediente del inventario",empresa:"Empresa del inventario",usuario_inventario:"Usuario del inventario",gabinete_nombre:"Gabinete del inventario",tipologia:"Tipo documental",clase:"Clase de documento",expediente_indice:"Expediente del índice",inventario_indice:"Inventario del índice",tipo_archivo:"Formato del gabinete",formato_inventario:"Formato del inventario",formato_indice:"Formato del índice"};
                    if(revision.diferencias.length){panel.appendChild(table(["Campo","Valor actual","Valor esperado"],revision.diferencias.map(function(c){return [revisionLabels[c.clave]||"Índice del gabinete "+c.campo.split(":")[1],privateText(c.actual),privateText(c.esperado)];}),true));}
                    if(revision.completa&&revision.capacidadMetadatos&&!revision.coincide){panel.appendChild(button('Comprobar reparación','revisar-restauracion',null,ocupado(model)||!!model.mutacionIncierta||!!model.revisionDocumentoBloqueada));}
                    var reviewFile=model.resultados&&model.resultados.elementos.filter(function(r){return r.recursoId===revision.archivoId;})[0];
                    var canVerifyReview=revision.completa&&revision.coincide&&reviewFile&&revision.loteId===model.loteId&&revision.revisionLote===model.estado.revision&&revision.revisionArchivo===reviewFile.revision&&revision.raizId===reviewFile.raizId&&revision.intentoId===reviewFile.intentoActivoId&&model.accionesRecurso&&model.accionesRecurso(reviewFile,false).indexOf('RECONCILIAR')!==-1;
                    if(canVerifyReview){var verifyReview=button('Verificar intento '+revision.archivoId,'reconciliar',{tipo:'ARCHIVOS',id:revision.archivoId,fase:'RECONCILIAR'},ocupado(model));verifyReview.className='doc111-primary';add(panel,node('p','Falta confirmar el intento. Pulsa «Verificar intento» para comprobar este documento y actualizar su estado.'),verifyReview);}
                    if(model.revisionDocumentoBloqueada){panel.appendChild(node('p','La comprobación fue rechazada. Actualiza el estado y vuelve a revisar este archivo antes de solicitar otra comprobación.'));}
                    add(panel,node("p","Esta revisión sólo consulta los datos. Verificar o reparar requiere una acción explícita y las comprobaciones del servidor."),button("Cerrar revisión","cerrar-revision-documento",null,ocupado(model)));content.insertBefore(panel,content.querySelector('.resource-section'));
                }
                if(model.restauracionPendiente){content.appendChild(button('Consultar resultado de restauración','consultar-resultado-restauracion',null,ocupado(model)));}
                if(model.cierreLotePendiente){content.appendChild(button('Consultar resultado del cierre','consultar-resultado-cierre-lote',null,ocupado(model)));}
                if(model.restauracionDocumento){
                    var restoration=model.restauracionDocumento,restorationPanel=node('section',undefined,'doc133-document-restoration');restorationPanel.setAttribute('aria-label','Restauración del documento existente');
                    add(restorationPanel,node('h4','Restaurar el documento existente '+restoration.documentoId),node('p',restoration.puedeRestaurar?'Se conservarán el PDF y sus referencias. Sólo cambiarán los textos diferentes mostrados.':'No se acreditaron las condiciones para restaurar este documento. Actualiza la revisión; sus metadatos se conservan.'));
                    restorationPanel.appendChild(table(['Campo','Valor actual','Valor esperado'],restoration.diferencias.map(function(c){return [{nombre:'Nombre técnico del gabinete',nombre_indice:'Nombre del archivo en el índice del expediente',segundo_nombre:'Nombre del listado documental'}[c.clave]||c.campo,privateText(c.actual),privateText(c.esperado)];}),true));
                    if(restoration.puedeRestaurar){restorationPanel.appendChild(button('Restaurar y verificar','restaurar-documento',null,ocupado(model)||!!model.mutacionIncierta||Date.parse(restoration.caducaUtc)<=Date.now()));}
                    restorationPanel.appendChild(button('Cerrar comprobación','cerrar-restauracion',null,ocupado(model)));content.insertBefore(restorationPanel,content.querySelector('.doc133-document-review, .resource-section'));
                }
            }
            Array.prototype.forEach.call(footer.querySelectorAll("button"), function (b) { if (["preparar", "continuar-preparacion", "confirmar", "confirmar-importar"].indexOf(b.getAttribute("data-doc111-action")) !== -1) { b.className = "primary doc111-primary"; } });
            summary.textContent = "";
            var configValues = [["Destino",model.contexto ? model.contexto.rutaCanonica : "Consulta una referencia autorizada"],["Perfil",profile ? (config.NombreVisible || "Perfil " + profile.PerfilId) + " · versión " + profile.NumeroVersion : "Configuración del lote confirmado"]];
            var dateNotes=node("div",undefined,"doc128-date-summary");
            if(model.fechaImportacionPersistida){dateNotes.appendChild(node("p","Fecha inicial de los expedientes: "+model.fechaImportacionPersistida+" · guardada en el plan"));}
            else if(model.fechaInicialImportacion){dateNotes.appendChild(node("p","Fecha inicial seleccionada: "+model.fechaInicialImportacion+" · sin guardar en una revisión"));}
            if(model.fechaImportacionConsultada){dateNotes.appendChild(node("p","Fecha inicial recuperada de la revisión consultada: "+model.fechaImportacionConsultada));}
            if(model.fechaImportacionSinPersistir){dateNotes.appendChild(node("p","Esta preparación todavía no tiene raíces guardadas. Elige una fecha antes de preparar una nueva revisión."));}
            if(dateNotes.childNodes.length){content.prepend(dateNotes);}
            if (config) { configValues.push(["Gabinete",config.GabineteId],["Integridad",config.ModoIntegridad === "PARCIAL_PERMITIDO" ? "Se permiten resultados parciales" : config.AmbitoIntegridad === "LOTE" ? "Completa por lote" : "Completa por expediente"],["Clasificación",[config.FondoRef,config.InstrumentoRef,config.AreaRef,config.SerieRef,config.SubserieRef].filter(Boolean).join(" / ")]); }
            else if (model.estado) { configValues.push(["Integridad",[model.estado.modoIntegridad,model.estado.ambitoIntegridad].filter(Boolean).join(" / ") || "Definida por el perfil confirmado"]); }
            if(model.plan){configValues.push(['Referencia de revisión','plan '+model.plan.planId]);}
            var pairs = node("dl",undefined,"kv"); configValues.forEach(function (v) { add(pairs,node("dt",v[0]),node("dd",v[1] == null ? "No disponible" : v[1])); }); add(summary,pairs,node("p","Cerrar conserva la referencia del lote confirmado. Los archivos locales pendientes pueden requerir una nueva selección.","small muted"));
            renderDiagnosticos(model);renderNombre(model);renderIndices(model);organizeFooter(); scroll.scrollTop = oldScroll;
            var continuityResult=content.querySelector('.doc133-continuity');if(continuityResult){content.insertBefore(continuityResult,content.firstChild);}
            if (queryModal.open && queryPurpose==='reference' && model.mensaje) { var error = queryBody.querySelector("[role=alert]"); if (!error) { error = node("p",undefined,"notice warn"); error.setAttribute("role","alert"); queryBody.appendChild(error); } error.textContent = model.mensaje; }
            if (restore && !queryModal.open && !closeModal.open) {
                var replacement = model.fechaImportacionError ? content.querySelector("[data-doc128-fecha]:not(:disabled)") : referenceFocused ? content.querySelector("[data-doc111-reference]:not(:disabled)") : focusFilter ? content.querySelector('[data-doc111-filtros="' + focusPanelKey + '"] [data-doc111-filter="' + focusFilter + '"]') : focusAction ? Array.prototype.filter.call(dialog.querySelectorAll("[data-doc111-action]"), function (b) { return b.getAttribute("data-doc111-action") === focusAction && JSON.stringify(b.doc111Value) === focusValue && !b.disabled; })[0] : content.querySelector("[data-doc111-profile]");
                (replacement && !replacement.disabled ? replacement : dialog).focus();
                if (!ocupado(model)) { pendingFocus = null; }
            }
            if(model.correccionNombre && model.correccionNombre.focus && !ocupado(model)){
                var editor=content.querySelector('[data-doc130-editor]'),focusName=editor&&editor.querySelector('input:not(:disabled)');
                if(editor){(focusName || editor.querySelector('h3')).focus();model.correccionNombre.focus=false;}
            }
            if(model.correccionIndices&&model.correccionIndices.focus&&!ocupado(model)){
                var indicesEditor=content.querySelector('[data-doc132-indices-editor]');
                if(indicesEditor){var indicesTarget=indicesEditor.querySelector(model.correccionIndices.focus==='nombre'?'[data-doc132-indices-field="nombre"]':'[aria-invalid="true"]')||indicesEditor.querySelector('input:not(:disabled)')||indicesEditor.querySelector('h3');indicesTarget.focus();indicesTarget.scrollIntoView({block:'center',inline:'nearest'});model.correccionIndices.focus=false;}
            }
            if(model.historialDiagnostico&&model.historialDiagnostico.focus&&!queryModal.open&&!closeModal.open){
                var historySummary=content.querySelector('.doc131-history summary');
                if(historySummary){
                    var historyPending=model.historialDiagnostico.cargando,historyTarget=historyPending?historySummary:content.querySelector('.doc131-history .doc131-entry, .doc131-history [role="alert"]')||historySummary;
                    if(historyTarget!==historySummary){historyTarget.tabIndex=-1;}
                    historyTarget.focus({preventScroll:true});historyTarget.scrollIntoView({block:historyPending?'center':'start'});
                    if(!historyPending){model.historialDiagnostico.focus=false;}
                }
            }
            if(!ocupado(model)&&!queryModal.open&&!closeModal.open&&(model.restauracionDocumentoFoco||model.revisionDocumentoFoco)){
                var documentHeading=content.querySelector(model.restauracionDocumentoFoco?'.doc133-document-restoration h4':'.doc133-document-review h4');
                if(documentHeading){documentHeading.tabIndex=-1;documentHeading.focus({preventScroll:true});documentHeading.parentNode.scrollIntoView({block:'start',inline:'nearest'});scroll.scrollTop=Math.max(0,scroll.scrollTop-12);model.restauracionDocumentoFoco=false;model.revisionDocumentoFoco=false;}
            }
            if(model.valoresFoco&&!ocupado(model)&&!queryModal.open&&!closeModal.open){var valuesFocus=content.querySelector('.doc136-valores[tabindex]');if(valuesFocus){valuesFocus.focus({preventScroll:true});valuesFocus.scrollIntoView({block:'start',inline:'nearest'});model.valoresFoco=false;}}
            if(model.creacionFoco&&!ocupado(model)&&!queryModal.open&&!closeModal.open){var creationFocus=content.querySelector('.doc136-creacion[tabindex]');if(creationFocus){creationFocus.focus({preventScroll:true});creationFocus.scrollIntoView({block:'start',inline:'nearest'});model.creacionFoco=false;}}
            if(model.recepcionFoco&&!ocupado(model)&&!queryModal.open&&!closeModal.open){
                var receiptFocus=content.querySelector('.doc136-recepcion:not(.doc136-creacion):not(.doc136-valores):not(.doc136-documento)[tabindex]');if(receiptFocus){receiptFocus.focus({preventScroll:true});receiptFocus.scrollIntoView({block:'start',inline:'nearest'});model.recepcionFoco=false;}
            }
            if(model.continuidadSeguraFoco&&!ocupado(model)&&!queryModal.open&&!closeModal.open){
                var continuityHeading=content.querySelector('.doc133-continuity h4');if(continuityHeading){continuityHeading.tabIndex=-1;continuityHeading.focus({preventScroll:true});continuityHeading.parentNode.scrollIntoView({block:'start',inline:'nearest'});scroll.scrollTop=Math.max(0,scroll.scrollTop-12);model.continuidadSeguraFoco=false;}
            }
        }
        return {render:render, confirmarCierre:confirmarCierre, picker:picker, reselector:reselector, reselectorCarpeta:reselectorCarpeta, enfocar:function () { dialog.focus(); }, destruir:function () { resolverCierre(false,true); dialog.removeEventListener("click", click); dialog.removeEventListener("change", change); dialog.removeEventListener("input", change); dialog.removeEventListener("keydown", key); if (queryModal.open) { queryModal.close(); } if(decisionModal.open){decisionModal.close();} overlay.remove(); doc.body.style.overflow = previousOverflow; if (previousFocus && previousFocus.isConnected) { previousFocus.focus(); } }};
    }
    return {crear:crear};
}));
