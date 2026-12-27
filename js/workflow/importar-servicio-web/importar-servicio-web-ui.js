(function (window, document) {
    "use strict";

    var activeControl = null;

    function previewMessage(state) {
        var messages = { "cerrado": "", "preparando": "Preparando vista segura…", "disponible": "Recurso externo disponible.", "formato-no-visualizable": "Este formato no se puede mostrar aquí. Puede descargarlo de forma temporal.", "recurso-vencido": "El recurso temporal venció. Solicite uno nuevo.", "proveedor-no-disponible": "El proveedor no está disponible.", "no-autorizado": "No tiene autorización para ver este recurso.", "bloqueado": "La vista segura aún no está disponible." };
        return messages[state] || "No fue posible preparar la vista segura.";
    }

    function createImportedViewerAdapter(control) {
        function resolve(internalDocumentId) {
            var id = text(internalDocumentId), grid = document.getElementById("GridView_list_documento_relacion_wf"), rows, index, row, selection, parts, trustedTaskId;
            if (!/^\d+$/.test(id) || Number(id) <= 0 || !grid) { return null; }
            trustedTaskId = String(taskId(control));
            rows = grid.getElementsByTagName("tr");
            for (index = 0; index < rows.length; index += 1) {
                row = rows[index];
                if (text(row.getAttribute("id_wf")) !== id) { continue; }
                selection = text(row.getAttribute("idd_wf"));
                parts = selection.split("|");
                if (parts.length < 6 || text(parts[1]) !== id || text(parts[5]) !== trustedTaskId) { return null; }
                return { id: id, selection: selection, row: row };
            }
            return null;
        }
        function open(internalDocumentId) {
            var resolved = resolve(internalDocumentId), selectionInput, idInput, submit;
            if (!resolved) { return false; }
            selectionInput = document.getElementById("hiden_seleccion_documento_wf");
            idInput = document.getElementById("hiden_seleccion_documento_id_wf");
            submit = document.getElementById("Button_selecion_treview_documento");
            if (!selectionInput || !idInput || !submit || typeof submit.click !== "function") { return false; }
            selectionInput.value = resolved.selection;
            idInput.value = resolved.id;
            submit.click();
            return true;
        }
        return { canOpen: function (id) { return !!resolve(id); }, open: open };
    }

    function publicErrorCode(error) {
        var code = text(error && error.message).toUpperCase();
        return /^[A-Z][A-Z0-9_]{2,50}$/.test(code) ? code : "PREFLIGHT_NOT_EXECUTABLE";
    }

    function text(value, fallback) {
        value = value === undefined || value === null ? "" : String(value).replace(/^\s+|\s+$/g, "");
        return value || (fallback || "");
    }

    function taskId(control) {
        var input = document.getElementById(control.trigger.getAttribute("data-import-task-input-id"));
        var raw = text(input && input.value), parts = raw.split("|");
        var isEnlase = text(control.trigger.getAttribute("data-import-capability")).toUpperCase() === "ANEXOS_RADICADO_ENLASE";
        var value = isEnlase && parts.length >= 4 && text(parts[3]).toUpperCase() === "ENLASE" ? Number(parts[0]) : Number(raw);
        return isFinite(value) && value > 0 ? value : 0;
    }

    function requestContext(control) {
        return {
            SchemaVersion: "1.0",
            OperationId: "ui-" + String(new Date().getTime()),
            CorrelationId: "ui-" + String(new Date().getTime()),
            TaskId: taskId(control),
            ProviderId: control.providerId,
            Capability: text(control.trigger.getAttribute("data-import-capability"))
        };
    }

    function activeAdapter(control) {
        return text(control.trigger.getAttribute("data-import-capability")).toUpperCase() === "ANEXOS_RADICADO_ENLASE" && control.enlaseAdapter ? control.enlaseAdapter : control.siiAdapter;
    }

    function isEnlase(control) {
        return text(control && control.trigger && control.trigger.getAttribute("data-import-capability")).toUpperCase() === "ANEXOS_RADICADO_ENLASE";
    }

    function bindTrigger(control, trigger) {
        if (!trigger || trigger.getAttribute("data-import-modern-active") !== "true" || trigger.getAttribute("data-import-modern-bound") === "true") { return; }
        trigger.setAttribute("data-import-modern-bound", "true");
        trigger.onclick = function (event) { control.trigger = trigger; return open(control, event || window.event); };
    }

    function radicado(control) {
        return text(control.trustedRadicado);
    }

    function createBackendAdapter(api, control) {
        return {
            capabilities: { multipleSelection: true, preview: true, download: true, documentType: true, additionalRequirements: true, allowedActions: ["query", "preview", "import"] },
            queryItems: function (request) {
                var context = requestContext(control);
                if (context.TaskId <= 0) { return Promise.reject(new Error("TASK_NOT_SELECTED")); }
                return api.resolveCapabilities(context).then(function (capabilities) {
                    if (capabilities.Error) { throw new Error(text(capabilities.Error.Codigo, "CAPABILITIES_UNAVAILABLE")); }
                    context.CodigoBarras = text(request && request.CodigoBarras);
                    context.PageSize = 50;
                    return api.queryItems(context);
                });
            },
            executeImportIntent: function (request) { return api.executeImportIntent(Object.assign(requestContext(control), request || {})); }
        };
    }

    function clear(node) { while (node && node.firstChild) { node.removeChild(node.firstChild); } }

    function setStage(control, stage) {
        Array.prototype.forEach.call(control.dialog.querySelectorAll("[data-import-step]"), function (step) {
            var number = Number(step.getAttribute("data-import-step"));
            step.setAttribute("data-step-state", number < stage ? "done" : (number === stage ? "active" : "pending"));
        });
    }

    function renderItems(control, data) {
        var items = data && Array.isArray(data.Items) ? data.Items : [];
        control.resultData = data || { Items: [], DocumentTypes: [] };
        control.trustedRadicado = text(control.resultData.Radicado);
        if (control.contextRecord) { control.contextRecord.textContent = control.trustedRadicado || "—"; }
        control.preparationCatalog = Array.isArray(control.resultData.DocumentTypes) ? control.resultData.DocumentTypes.slice(0) : [];
        control.documentTypeRequired = control.resultData.DocumentTypeRequired !== false;
        clear(control.results);
        var adapter = activeAdapter(control) || control.adapter;
        if (adapter && typeof adapter.renderItems === "function") { adapter.renderItems(control.results, data); return; }
        items.forEach(function (item) {
            var entry = document.createElement("li");
            entry.className = "importar-servicio-web__item";
            entry.textContent = text(item.DisplayName, "Documento disponible");
            control.results.appendChild(entry);
        });
    }

    function currentResults(control) {
        var captured = control.resultContext;
        return !control.executionCloseLocked && !!captured && Number(captured.TaskId) === taskId(control) && text(captured.ProviderId) === text(control.providerId) && text(captured.Capability) === text(control.trigger.getAttribute("data-import-capability")) && (!control.core || control.resultGeneration === control.core.getState().generation);
    }

    function clearQuery(control) {
        control.resultData = null; control.resultContext = null; control.trustedRadicado = ""; control.preparationCatalog = []; control.preparationModel = null; control.previewItem = null;
        clear(control.results); clear(control.preparationItems);
        if (control.contextRecord) { control.contextRecord.textContent = "—"; }
        if (control.preparationPanel) { control.preparationPanel.hidden = true; }
        if (control.listPanel) { control.listPanel.hidden = false; }
        if (control.preparationConfirm) { control.preparationConfirm.disabled = true; }
        if (control.preparationStatus) { control.preparationStatus.textContent = ""; }
        if (control.preview) { control.preview.close(); }
        if (control.previewPanel) { control.previewPanel.hidden = true; }
        if (control.dialog) { control.dialog.classList.remove("importar-servicio-web__dialog--preview"); }
        if (control.siiAdapter && typeof control.siiAdapter.invalidate === "function") { control.siiAdapter.invalidate(); }
    }

    function itemByKey(control, key) {
        if (!currentResults(control)) { return null; }
        return (control.resultData && control.resultData.Items || []).filter(function (item) { return text(item.externalKey || item.ExternalKey) === key; })[0];
    }

    function preparationRow(item) {
        return { externalKey: text(item.externalKey || item.ExternalKey), clientItemId: text(item.externalKey || item.ExternalKey), fileName: text(item.displayName || item.DisplayName), contentType: text(item.contentType || item.ContentType), reimportRequested: item.reimportable === true };
    }

    function renderPreparationItems(control) {
        clear(control.preparationItems);
        control.preparationModel.items.forEach(function (item) {
            var wrapper = document.createElement("div"), label = document.createElement("label"), select, empty, optional;
            wrapper.className = "importar-servicio-web__preparation-item"; label.textContent = item.FileName || item.ExternalKey; wrapper.appendChild(label);
            if (!control.documentTypeRequired) { optional = document.createElement("span"); optional.className = "importar-servicio-web__document-type-optional"; optional.textContent = "Este trámite no requiere tipología documental."; wrapper.appendChild(optional); control.preparationItems.appendChild(wrapper); return; }
            select = document.createElement("select"); empty = document.createElement("option"); empty.value = ""; empty.textContent = "Seleccione tipología"; select.appendChild(empty);
            control.preparationCatalog.forEach(function (entry) { var option = document.createElement("option"), id = entry.Id || entry.DocumentTypeId, name = entry.Name || entry.Nombre || entry.DocumentTypeName; option.value = String(id); option.textContent = text(name); option.selected = Number(item.DocumentTypeId) === Number(id); select.appendChild(option); });
            select.setAttribute("data-import-document-type", item.ExternalKey); select.setAttribute("aria-label", "Tipología de " + (item.FileName || item.ExternalKey)); wrapper.appendChild(select); control.preparationItems.appendChild(wrapper);
        });
    }

    function closePreparation(control) {
        control.preparationPanel.hidden = true; control.listPanel.hidden = false; control.preparationStatus.textContent = ""; control.preparationConfirm.disabled = true;
        setStage(control, 1);
        if (control.preparationContext) { control.body.scrollTop = control.preparationContext.scrollTop; control.body.scrollLeft = control.preparationContext.scrollLeft; if (control.preparationContext.focus && typeof control.preparationContext.focus.focus === "function") { control.preparationContext.focus.focus(); } }
    }

    function updateSelectionState(control) {
        var available = Array.prototype.slice.call(control.results.querySelectorAll('[data-import-select="true"]:not([disabled])'));
        var selected = available.filter(function (input) { return input.checked; });
        var selectAll = control.results.querySelector('[data-import-select-all="true"]');
        var bulk = control.results.querySelector('[data-import-prepare-selected="true"]');
        if (selectAll) { selectAll.checked = available.length > 0 && selected.length === available.length; selectAll.indeterminate = selected.length > 0 && selected.length < available.length; selectAll.disabled = available.length === 0; }
        if (bulk) { bulk.disabled = selected.length === 0; }
    }

    function setExecutionCloseLock(control, locked) {
        control.executionCloseLocked = locked === true;
        control.modal.setAttribute("data-import-close-locked", control.executionCloseLocked ? "true" : "false");
        control.dialog.setAttribute("aria-busy", control.executionCloseLocked ? "true" : "false");
        control.closeButton.disabled = control.executionCloseLocked;
        control.closeButton.setAttribute("aria-disabled", control.executionCloseLocked ? "true" : "false");
    }

    function closeAfterResult(control, snapshot) {
        var projection = control.documentList.synchronize(snapshot);
        var projected = projection.documents.length > 0 && projection.appended === projection.documents.length && projection.refreshed === false;
        setExecutionCloseLock(control, false);
        if (!projected) { control.progressStatus.textContent = "El documento fue importado, pero no pudo agregarse a la lista visible. Mantenga esta ventana abierta y reintente la proyeccion."; return Promise.resolve(snapshot); }
        if (control.intentClient.clearReference) { control.intentClient.clearReference(requestContext(control)); }
        close(control, true);
        return Promise.resolve(snapshot);
    }

    function shouldCloseAfterResult(execution, authoritative) {
        var items = authoritative && Array.isArray(authoritative.items) ? authoritative.items : [];
        return !!(execution && execution.isTotalSuccess === true && items.length && items.every(function (item) { return Number(item.documentId) > 0 && (item.status === "Disponible" || item.status === "Completado"); }));
    }

    function settleAfterResult(control, execution, authoritative) {
        if (shouldCloseAfterResult(execution, authoritative)) { return closeAfterResult(control, authoritative); }
        setExecutionCloseLock(control, false);
        return Promise.resolve(authoritative);
    }

    function executeCreatedIntent(control, intent) {
        if (!currentResults(control)) { return Promise.reject(new Error("QUERY_CONTEXT_STALE")); }
        var request = Object.assign(requestContext(control), { IntentId: intent.IntentId, VersionToken: intent.VersionToken });
        var fresh = Object.assign({}, requestContext(control), { Items: control.preparationModel.items });
        control.taskContextGuard.assertCurrent(); setExecutionCloseLock(control, true); control.preparationPanel.hidden = true; control.listPanel.hidden = true; setStage(control, 3); control.progressView.renderPending(); control.progressTitle.focus();
        return control.api.preflightImport(fresh).then(function (preflight) {
            if (!preflight || preflight.Error || preflight.Executable !== true) { throw window.ImportarServicioWebApi.errorFromResponse(preflight, "PREFLIGHT_NOT_EXECUTABLE"); }
            control.taskContextGuard.assertCurrent(); control.taskContextGuard.lock();
            control.progressStatus.textContent = "Importando. Cerrar esta ventana no detiene ni revierte la operación.";
            return control.progressAdapter.execute(request);
        }).then(function (snapshot) {
            return control.reconciliation.complete(snapshot, request).then(function (reconciled) {
                control.taskContextGuard.assertCurrent();
                control.progressView.renderResult(snapshot); setStage(control, 4);
                return settleAfterResult(control, snapshot, reconciled);
            });
        }).catch(function (error) { if (control.recovery.isConflict(error)) { return control.recovery.recoverConflict(error, request).then(function (result) { control.progressView.renderResult(result.snapshot); setStage(control, 4); return result.snapshot.isTotalSuccess ? closeAfterResult(control, result.snapshot) : settleAfterResult(control, result.snapshot, result.snapshot); }); } control.progressView.renderFailure(error); setStage(control, 4); setExecutionCloseLock(control, false); throw error; }).finally(function () { control.taskContextGuard.unlock(); });
    }

    function prepareCurrent(control) {
        if (!currentResults(control) || !control.preparationModel) { return; }
        var generation = control.resultGeneration;
        control.preparationStatus.textContent = "Validando requisitos de importación…"; control.preparationConfirm.disabled = true;
        control.intentClient.preflight(requestContext(control), control.preparationModel.items).then(function () { if (!currentResults(control) || generation !== control.resultGeneration) { return; } control.preparationStatus.textContent = "Preparación validada. Puede crear la intención."; control.preparationConfirm.disabled = false; }).catch(function (error) { if (!currentResults(control) || generation !== control.resultGeneration) { return; } control.preparationStatus.textContent = "No fue posible validar la preparación. " + window.ImportarServicioWebApi.describeError(error); control.preparationConfirm.disabled = true; });
    }

    function openPreparation(control, keys, trigger) {
        if (!currentResults(control) || !trigger || !control.results.contains(trigger)) { return; }
        var rows = keys.map(function (key) { return itemByKey(control, key); }).filter(Boolean);
        if (!rows.length) { control.status.textContent = "No hay documentos válidos para preparar la importación."; return; }
        if (control.documentTypeRequired && !control.preparationCatalog.length) { control.status.textContent = "No hay catálogo autorizado para preparar la importación."; return; }
        control.dialog.classList.remove("importar-servicio-web__dialog--preview"); setStage(control, 2);
        if (control.preview) { control.preview.close(); }
        control.taskContextGuard.capture(Object.assign(requestContext(control), { ExternalKeys: keys, StartedAt: new Date().toISOString() }));
        control.preparationContext = captureListContext(control, trigger); control.preparationModel = { items: control.preparation.multiple(rows.map(preparationRow), taskId(control)) };
        var defaultAssignment = control.preparation.assignDefaultDocumentType(control.preparationModel.items, control.preparationCatalog);
        control.preparationModel.items = defaultAssignment.items; control.listPanel.hidden = true; control.previewPanel.hidden = true; control.preparationPanel.hidden = false; control.preparationPanel.setAttribute("data-preparation-state", "edicion"); renderPreparationItems(control); control.preparationItems.scrollTop = 0; control.preparationStatus.textContent = !control.documentTypeRequired ? "Este trámite permite importar sin tipología documental." : (defaultAssignment.documentType ? "Tipología predeterminada: " + text(defaultAssignment.documentType.Name || defaultAssignment.documentType.Nombre || defaultAssignment.documentType.DocumentTypeName) + ". Puede cambiarla antes de crear la intención." : "Seleccione una tipología autorizada para cada elemento."); control.preparationTitle.focus();
        if (!control.documentTypeRequired || defaultAssignment.documentType) { prepareCurrent(control); }
    }

    function renderPreview(control, snapshot) {
        if (!control.previewPanel) { return; }
        control.previewPanel.setAttribute("data-preview-state", snapshot.state);
        control.previewStatus.textContent = previewMessage(snapshot.state);
        control.previewFrame.hidden = true;
        control.previewFrame.removeAttribute("src");
        control.previewDownload.hidden = true;
        control.previewRenew.hidden = snapshot.state !== "recurso-vencido" && snapshot.state !== "proveedor-no-disponible";
        control.previewImported.hidden = !snapshot.internalDocumentId || !control.importedViewer.canOpen(snapshot.internalDocumentId);
        if (snapshot.state === "disponible" && snapshot.resourcePath) {
            control.previewFrame.title = "Recurso externo temporal";
            control.previewStatus.textContent = "Cargando documento…";
            control.previewFrame.src = snapshot.resourcePath;
            control.previewFrame.hidden = false;
        } else if (snapshot.state === "formato-no-visualizable" && snapshot.resourcePath) {
            control.previewDownload.href = snapshot.resourcePath;
            control.previewDownload.hidden = false;
        }
    }

    function previewFrameLoaded(control) {
        var snapshot = control.preview.snapshot();
        if (snapshot.state !== "disponible" || !snapshot.resourcePath || control.previewFrame.getAttribute("src") !== snapshot.resourcePath) { return; }
        control.previewPanel.setAttribute("data-preview-state", "disponible");
        control.previewStatus.textContent = "Documento listo para visualizar.";
    }

    function previewFrameFailed(control) {
        var snapshot = control.preview.snapshot();
        if (snapshot.state !== "disponible") { return; }
        control.previewPanel.setAttribute("data-preview-state", "proveedor-no-disponible");
        control.previewStatus.textContent = "El navegador no pudo mostrar el documento. Solicite un recurso nuevo.";
        control.previewFrame.hidden = true;
        control.previewFrame.removeAttribute("src");
        control.previewRenew.hidden = false;
    }

    function captureListContext(control, trigger) {
        return { focus: trigger || document.activeElement, scrollTop: control.body.scrollTop, scrollLeft: control.body.scrollLeft };
    }

    function restoreListContext(control) {
        var saved = control.previewContext;
        control.dialog.classList.remove("importar-servicio-web__dialog--preview");
        control.previewPanel.hidden = true;
        control.listPanel.hidden = false;
        if (!saved) { return; }
        control.body.scrollTop = saved.scrollTop;
        control.body.scrollLeft = saved.scrollLeft;
        if (saved.focus && typeof saved.focus.focus === "function") { saved.focus.focus(); }
    }

    function openPreview(control, button) {
        if (!currentResults(control) || !button || !control.results.contains(button) || !itemByKey(control, text(button.getAttribute("data-external-key")))) { return; }
        var item = { externalKey: text(button.getAttribute("data-external-key")), internalDocumentId: text(button.getAttribute("data-internal-document-id")) };
        if (!item.externalKey) { return; }
        control.previewItem = item;
        control.previewContext = captureListContext(control, button);
        control.listPanel.hidden = true;
        control.previewPanel.hidden = false;
        control.dialog.classList.add("importar-servicio-web__dialog--preview");
        control.previewTitle.focus();
        control.preview.open(item, requestContext(control));
    }

    function viewImported(control) {
        var id = control.preview && control.preview.snapshot().internalDocumentId;
        if (!id) { return; }
        if (control.importedViewer.open(id)) { close(control); }
    }

    function render(control, snapshot) {
        var messages = {
            "cerrado": "", "resolviendo-proveedor": "Resolviendo proveedor…", "consultando": "Consultando documentos…",
            "vacio": "No hay documentos disponibles.", "resultados": "Documentos disponibles.", "preparando": "Preparando importación…",
            "ejecutando": "Importando documentos. Espere…", "reconciliando": "Verificando resultado…",
            "completado": "Importación finalizada.", "error": "No fue posible consultar los documentos. Comuníquese con soporte."
        };
        control.modal.setAttribute("data-import-state", snapshot.state);
        var detail = snapshot.error, reference = text(detail && detail.ReferenciaTrazabilidad);
        var fallback = {
            SII_TOKEN_INVALID: "No fue posible renovar el acceso a SII. Intente consultar nuevamente.",
            SII_TOKEN_RENEWAL_FAILED: "No fue posible renovar el acceso a SII. Intente consultar nuevamente.",
            SII_TOKEN_INVALID_CREDENTIALS: "SII rechazó el acceso del servicio. Solicite a soporte revisar la integración.",
            SII_TOKEN_REJECTED: "SII rechazó el acceso del servicio. Solicite a soporte revisar la integración.",
            SII_QUERY_PROVIDER_ERROR: "SII rechazó la consulta de inscripciones. Comuníquese con soporte.",
            SII_QUERY_REJECTED: "SII rechazó la consulta de inscripciones. Comuníquese con soporte.",
            SII_QUERY_INVALID_RESPONSE: "SII devolvió una respuesta que no se puede interpretar. Comuníquese con soporte.",
            SII_INSCRIPTION_SEAL_MISSING: "Hay inscripciones cuyo sello no está disponible en SII. Solicite verificar los documentos de origen.",
            SII_INSCRIPTION_SEAL_AMBIGUOUS: "SII devolvió varios sellos para una inscripción. Solicite verificar los documentos de origen.",
            EXTERNAL_TIMEOUT: "SII tardó demasiado en responder. Intente consultar nuevamente.",
            EXTERNAL_UNAVAILABLE: "No fue posible conectar con SII. Intente consultar nuevamente.",
            EXTERNAL_ACCESS_DENIED: "SII denegó el acceso. Solicite a soporte revisar la integración.",
            EXTERNAL_INVALID_RESPONSE: "SII devolvió una respuesta que no se puede interpretar. Comuníquese con soporte."
        };
        control.status.textContent = snapshot.state === "error" && detail ? window.ImportarServicioWebApi.describeError(detail) : (snapshot.state === "error" ? text(fallback[snapshot.message], messages.error) : (snapshot.state === "vacio" ? text(snapshot.message, messages.vacio) : (messages[snapshot.state] || text(snapshot.message))));
        var connection = control.modal.querySelector(".importar-servicio-web__provider");
        if (connection) { connection.textContent = snapshot.state === "resultados" || snapshot.state === "vacio" ? "SII consultado" : (snapshot.state === "error" ? "Consulta SII no disponible" : "Integración SII"); }
        if (snapshot.state === "error") { control.status.setAttribute("data-error-code", text(detail && detail.Codigo, snapshot.message)); control.status.setAttribute("data-retry-allowed", detail && detail.EsReintentable === true ? "true" : "false"); }
        else { control.status.removeAttribute("data-error-code"); control.status.removeAttribute("data-retry-allowed"); }
        control.status.setAttribute("data-status-kind", snapshot.state === "error" ? "error" : "information");
        if (["cerrado", "resolviendo-proveedor", "consultando", "vacio", "error"].indexOf(snapshot.state) >= 0) {
            clearQuery(control);
            control.trustedRadicado = text(snapshot.state === "error" ? detail && detail.Radicado : snapshot.data && snapshot.data.Radicado);
            if (control.contextRecord) { control.contextRecord.textContent = control.trustedRadicado || "—"; }
        }
        if (snapshot.state === "resultados" || snapshot.state === "completado") { control.resultContext = snapshot.queryContext; control.resultGeneration = snapshot.generation; renderItems(control, snapshot.data); }
    }

    function focusable(dialog) {
        return Array.prototype.filter.call(dialog.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex='-1'])"), function (element) {
            return !element.hidden && element.getAttribute("aria-hidden") !== "true" && (!element.getClientRects || element.getClientRects().length > 0);
        });
    }

    function restoreTriggerFocus(control) {
        var fallback;
        if (control.trigger && (!control.trigger.getClientRects || control.trigger.getClientRects().length > 0)) {
            control.trigger.focus();
            return;
        }
        fallback = control.trigger && control.trigger.closest ? control.trigger.closest(".dropright") : null;
        fallback = fallback && fallback.querySelector ? fallback.querySelector(".dropdown-toggle") : null;
        if (fallback && typeof fallback.focus === "function") { fallback.focus(); }
    }

    function close(control, force) {
        if (control.executionCloseLocked && force !== true) { return false; }
        if (control.preparationPanel && !control.preparationPanel.hidden) { closePreparation(control); }
        if (control.preview) { control.preview.close(); restoreListContext(control); }
        control.core.close();
        control.modal.hidden = true;
        control.modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("importar-servicio-web-open");
        restoreTriggerFocus(control);
        return true;
    }

    function onKeydown(control, event) {
        var elements, first, last;
        if (event.key === "Escape" || event.keyCode === 27) { event.preventDefault(); close(control); return; }
        if (event.key !== "Tab" && event.keyCode !== 9) { return; }
        elements = focusable(control.dialog);
        if (!elements.length) { event.preventDefault(); control.dialog.focus(); return; }
        first = elements[0]; last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }

    function open(control, event) {
        var isEnlase;
        if (event) { event.preventDefault(); event.stopPropagation(); if (typeof event.stopImmediatePropagation === "function") { event.stopImmediatePropagation(); } }
        isEnlase = text(control.trigger.getAttribute("data-import-capability")).toUpperCase() === "ANEXOS_RADICADO_ENLASE";
        control.modal.setAttribute("data-import-capability", isEnlase ? "ANEXOS_RADICADO_ENLASE" : "CONSTANCIAS_INSCRIPCION");
        if (control.title) { control.title.textContent = isEnlase ? "Importar anexos desde SII" : "Importar documentos desde SII"; }
        if (control.subtitle) { control.subtitle.textContent = isEnlase ? "Consulte, seleccione y clasifique los anexos antes de asignar la tarea." : "Consulte, seleccione y clasifique las constancias antes de incorporarlas a la tarea."; }
        if (control.progressView) { control.progressView.hide(); }
        setExecutionCloseLock(control, false);
        control.listPanel.hidden = false;
        control.modal.hidden = false;
        control.modal.removeAttribute("hidden");
        control.modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("importar-servicio-web-open");
        setStage(control, 1);
        if (control.contextTask) { control.contextTask.textContent = String(taskId(control) || "—"); }
        if (control.contextRecord) { control.contextRecord.textContent = radicado(control) || "—"; }
        control.closeButton.focus();
        if (control.intentClient.pendingReference && control.intentClient.pendingReference(requestContext(control))) {
            clear(control.results);
            control.status.textContent = "Hay una importación anterior con resultado por consultar. Su referencia se conserva; no se ejecutará nuevamente.";
            var review = document.createElement("button"); review.type = "button"; review.textContent = "Consultar estado de la importación anterior";
            control.status.appendChild(review);
            review.addEventListener("click", function () {
                review.disabled = true;
                control.intentClient.readPending(requestContext(control)).then(function (response) {
                    if (!response) { return; }
                    control.listPanel.hidden = true; control.progressView.renderResult(control.progressAdapter.adapt(response)); setStage(control, 4);
                    control.progressStatus.textContent += " Estado consultado; no se ha repetido la ejecución.";
                }).catch(function (error) { control.status.textContent = window.ImportarServicioWebApi.describeError(error); control.status.appendChild(review); }).finally(function () { review.disabled = false; });
            });
            return false;
        }
        control.core.open(control.providerId, requestContext(control));
        return false;
    }

    function initialize(options) {
        options = options || {};
        var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-import-modern-active="true"]'));
        var trigger = triggers[0];
        var legacy = document.getElementById("btnloadservice");
        var modal = document.getElementById("importar-servicio-web-modal");
        var apiFactory = options.api || window.ImportarServicioWebApi;
        var registryFactory = options.registry || window.ImportarServicioWebProviderRegistry;
        var coreFactory = options.core || window.ImportarServicioWebCore;
        var control, registry, api, siiFactory, enlaseFactory, assignmentBridgeFactory, progressAdapterFactory, progressViewFactory, reconciliationFactory, documentListFactory, workflowDocumentListFactory, guardFactory, recoveryFactory, contextControls, appendImportedDocument, appendEnlaseDocument, appendWorkflowDocument;

        if (activeControl && activeControl.modal === modal) { triggers.forEach(function (candidate) { bindTrigger(activeControl, candidate); }); return activeControl; }
        if (!trigger) { return null; }
        if (!modal || !apiFactory || !registryFactory || !coreFactory) { return null; }
        control = { trigger: trigger, modal: modal, dialog: document.getElementById("importar-servicio-web-dialog"), title: document.getElementById("importar-servicio-web-title"), subtitle: document.querySelector(".importar-servicio-web__subtitle"), closeButton: document.getElementById("importar-servicio-web-close"), body: document.getElementById("importar-servicio-web-body"), contextTask: document.getElementById("importar-servicio-web-context-task"), contextRecord: document.getElementById("importar-servicio-web-context-record"), listPanel: document.getElementById("importar-servicio-web-list"), status: document.getElementById("importar-servicio-web-status"), results: document.getElementById("importar-servicio-web-results"), previewPanel: document.getElementById("importar-servicio-web-preview"), previewTitle: document.getElementById("importar-servicio-web-preview-title"), previewStatus: document.getElementById("importar-servicio-web-preview-status"), previewFrame: document.getElementById("importar-servicio-web-preview-frame"), previewBack: document.getElementById("importar-servicio-web-preview-back"), previewRenew: document.getElementById("importar-servicio-web-preview-renew"), previewDownload: document.getElementById("importar-servicio-web-preview-download"), previewImported: document.getElementById("importar-servicio-web-preview-imported"), preparationPanel: document.getElementById("importar-servicio-web-preparation"), preparationTitle: document.getElementById("importar-servicio-web-preparation-title"), preparationStatus: document.getElementById("importar-servicio-web-preparation-status"), preparationItems: document.getElementById("importar-servicio-web-preparation-items"), preparationClose: document.getElementById("importar-servicio-web-preparation-close"), preparationCancel: document.getElementById("importar-servicio-web-preparation-cancel"), preparationConfirm: document.getElementById("importar-servicio-web-preparation-confirm"), progressPanel: document.getElementById("importar-servicio-web-progress"), progressTitle: document.getElementById("importar-servicio-web-progress-title"), progressStatus: document.getElementById("importar-servicio-web-progress-status"), progressSummary: document.getElementById("importar-servicio-web-progress-summary"), progressResults: document.getElementById("importar-servicio-web-progress-results"), providerId: text(trigger.getAttribute("data-import-provider-id")), viewImported: options.viewImported };
        if (!control.dialog || !control.closeButton || !control.body || !control.listPanel || !control.status || !control.results || !control.previewPanel || !control.previewTitle || !control.previewStatus || !control.previewFrame || !control.previewBack || !control.previewRenew || !control.previewDownload || !control.previewImported) { return null; }
        api = apiFactory.create(options.apiOptions || {});
        control.api = api;
        registry = registryFactory.create({ knownNotMigrated: options.knownNotMigrated || [] });
        siiFactory = options.sii || window.ImportarServicioWebSiiAdapter;
        enlaseFactory = options.enlase || window.ImportarServicioWebEnlaseAdapter;
        assignmentBridgeFactory = options.assignmentBridge || window.ImportarServicioWebEnlaseAssignmentBridge;
        if (siiFactory && registryFactory.normalizeProviderId(control.providerId) === siiFactory.canonicalId) { control.siiAdapter = siiFactory.create({ api: api, mapper: options.siiMapper, list: options.siiList, contextFactory: function () { return requestContext(control); } }); control.enlaseAdapter = enlaseFactory ? enlaseFactory.create({ base: control.siiAdapter, contextFactory: function () { return requestContext(control); } }) : null; control.adapter = { invalidate: function () { control.siiAdapter.invalidate(); }, queryItems: function (request) { return activeAdapter(control).queryItems(request); }, renderItems: function (container, data) { return activeAdapter(control).renderItems(container, data); } }; registry.register(siiFactory.canonicalId, control.adapter); }
        else if (control.providerId) { control.adapter = createBackendAdapter(api, control); registry.register(control.providerId, control.adapter); }
        control.core = coreFactory.create({ registry: registry, isContextCurrent: function (captured) { return Number(captured.TaskId) === taskId(control) && text(captured.ProviderId) === text(control.providerId) && text(captured.Capability) === text(control.trigger.getAttribute("data-import-capability")); } });
        if (!options.preview && (!window.ImportarServicioWebPreview || !window.ImportarServicioWebPreviewState)) { return null; }
        control.importedViewer = options.importedViewer || createImportedViewerAdapter(control);
        control.preview = (options.preview || window.ImportarServicioWebPreview).create({ api: api, state: options.previewState || window.ImportarServicioWebPreviewState });
        control.preparation = options.preparation || window.ImportarServicioWebPreparation;
        progressAdapterFactory = options.progressAdapter || window.ImportarServicioWebProgressAdapter;
        progressViewFactory = options.progressView || window.ImportarServicioWebProgressView;
        reconciliationFactory = options.reconciliation || window.ImportarServicioWebReconciliation;
        documentListFactory = options.documentList || window.ImportarServicioWebDocumentListAdapter;
        workflowDocumentListFactory = options.workflowDocumentList || window.ImportarServicioWebWorkflowDocumentListAdapter;
        guardFactory = options.taskContextGuard || window.ImportarServicioWebTaskContextGuard; recoveryFactory = options.recovery || window.ImportarServicioWebRecovery;
        if (!control.preparation || !window.ImportarServicioWebIntentClient || !progressAdapterFactory || !progressViewFactory || !reconciliationFactory || !documentListFactory || !workflowDocumentListFactory || !guardFactory || !recoveryFactory || !control.preparationPanel || !control.preparationTitle || !control.preparationStatus || !control.preparationItems || !control.preparationClose || !control.preparationCancel || !control.preparationConfirm || !control.progressPanel || !control.progressTitle || !control.progressStatus || !control.progressSummary || !control.progressResults) { return null; }
        control.intentClient = (options.intentClient || window.ImportarServicioWebIntentClient).create({ api: api });
        control.progressAdapter = progressAdapterFactory.create({ api: api });
        control.reconciliation = reconciliationFactory.create({ api: api });
        control.assignmentBridge = assignmentBridgeFactory ? assignmentBridgeFactory.create({ document: document }) : null;
        contextControls = Array.prototype.slice.call(document.querySelectorAll('[data-import-context-action="true"], [data-workflow-task-action="true"]'));
        (control.assignmentBridge ? control.assignmentBridge.controls() : []).forEach(function (candidate) { if (contextControls.indexOf(candidate) < 0) { contextControls.push(candidate); } });
        control.taskContextGuard = guardFactory.create({ currentTaskId: function () { return taskId(control); }, controls: contextControls, eventTarget: window });
        control.recovery = recoveryFactory.create({ api: api, adapt: control.reconciliation.adapt });
        appendImportedDocument = options.appendImportedDocument;
        function insertRow(legacyData, destination, versioned) {
            if (typeof window.insert_row_documento_relacionado !== "function") { return false; }
            window.insert_row_documento_relacionado(legacyData, destination, versioned);
            return true;
        }
        if (typeof appendImportedDocument !== "function" && typeof documentListFactory.createLegacyGridAppender === "function" && typeof workflowDocumentListFactory.create === "function") {
            appendEnlaseDocument = documentListFactory.createLegacyGridAppender({ document: document, resolveTarget: function () { return { gridId: "GridView_list_documento_relacion", destination: "rad", rowIdAttribute: "id_rad" }; }, insertRow: insertRow });
            appendWorkflowDocument = workflowDocumentListFactory.create({ document: document, currentTaskId: function () { return taskId(control); }, insertRow: insertRow });
            appendImportedDocument = function (item) { return isEnlase(control) ? appendEnlaseDocument(item) : appendWorkflowDocument(item); };
        }
        control.documentList = documentListFactory.create({ currentTaskId: function () { return taskId(control); }, appendDocument: appendImportedDocument, openDocument: function (id) { return control.importedViewer.open(id); } });
        control.progressView = progressViewFactory.create({ panel: control.progressPanel, status: control.progressStatus, summary: control.progressSummary, results: control.progressResults, canViewImported: function (item) { return control.documentList.isAuthorized(item); }, viewImported: function (item) { control.documentList.open(item.documentId); } });
        control.preview.subscribe(function (snapshot) { renderPreview(control, snapshot); });
        control.previewFrame.addEventListener("load", function () { previewFrameLoaded(control); });
        control.previewFrame.addEventListener("error", function () { previewFrameFailed(control); });
        control.core.subscribe(function (snapshot) { render(control, snapshot); });
        triggers.forEach(function (candidate) { bindTrigger(control, candidate); });
        if (legacy) { legacy.hidden = true; legacy.setAttribute("aria-hidden", "true"); }
        Array.prototype.forEach.call(document.querySelectorAll('[data-import-legacy-root="true"]'), function (legacyRoot) {
            legacyRoot.hidden = true;
            legacyRoot.setAttribute("aria-hidden", "true");
        });
        control.closeButton.addEventListener("click", function () { close(control); });
        control.modal.addEventListener("click", function (event) { if (event.target && event.target.getAttribute("data-import-close") === "true") { close(control); } });
        control.dialog.addEventListener("keydown", function (event) { onKeydown(control, event); });
        control.results.addEventListener("click", function (event) { var target = event.target, keys; if (!target) { return; } if (target.getAttribute("data-import-preview") === "true") { event.preventDefault(); openPreview(control, target); } else if (target.getAttribute("data-import-prepare") === "true") { event.preventDefault(); openPreparation(control, [text(target.getAttribute("data-external-key"))], target); } else if (target.getAttribute("data-import-prepare-selected") === "true") { keys = Array.prototype.map.call(control.results.querySelectorAll('[data-import-select="true"]:checked'), function (input) { return text(input.getAttribute("data-external-key")); }); openPreparation(control, keys, target); } });
        control.results.addEventListener("change", function (event) { var target = event.target, checked; if (!target || !currentResults(control) || !control.results.contains(target)) { return; } if (target.getAttribute("data-import-select-all") === "true") { checked = target.checked; Array.prototype.forEach.call(control.results.querySelectorAll('[data-import-select="true"]:not([disabled])'), function (input) { input.checked = checked; }); updateSelectionState(control); } else if (target.getAttribute("data-import-select") === "true") { updateSelectionState(control); } });
        control.preparationItems.addEventListener("change", function (event) { var target = event.target, entry; if (!target || !currentResults(control) || !control.preparationModel || !control.preparationItems.contains(target) || !target.getAttribute("data-import-document-type")) { return; } entry = control.preparationCatalog.filter(function (candidate) { return Number(candidate.Id || candidate.DocumentTypeId) === Number(target.value); })[0]; control.preparationModel.items = control.preparation.assignDocumentType(control.preparationModel.items, target.getAttribute("data-import-document-type"), entry, control.preparationCatalog); control.preparationConfirm.disabled = true; if (window.ImportarServicioWebRequirements.complete(control.preparationModel.items)) { prepareCurrent(control); } });
        control.preparationClose.addEventListener("click", function () { closePreparation(control); });
        control.preparationCancel.addEventListener("click", function () { closePreparation(control); });
        control.preparationConfirm.addEventListener("click", function () { if (!currentResults(control) || !control.preparationModel) { return; } var generation = control.resultGeneration; control.preparationConfirm.disabled = true; control.preparationStatus.textContent = "Creando intención…"; control.intentClient.confirm({ IdempotencyKey: "ui-" + String(new Date().getTime()), Radicado: radicado(control) }).then(function (response) { if (!currentResults(control) || generation !== control.resultGeneration) { return; } return executeCreatedIntent(control, response); }).catch(function (error) { if (currentResults(control) && generation === control.resultGeneration && !control.preparationPanel.hidden) { control.preparationStatus.textContent = error && error.message === "PREFLIGHT_STALE" ? "El plan cambió; prepare nuevamente." : window.ImportarServicioWebApi.describeError(error); } }); });
        control.previewBack.addEventListener("click", function () { control.preview.close(); restoreListContext(control); });
        control.previewRenew.addEventListener("click", function () { if (currentResults(control) && control.previewItem && itemByKey(control, control.previewItem.externalKey)) { control.preview.renew(control.previewItem, requestContext(control)); } });
        control.previewImported.addEventListener("click", function () { viewImported(control); });
        window.addEventListener("workflow:task-context-changed", function (event) { var captured = control.core.getState().queryContext, conflict = control.taskContextGuard.observeTaskSignal(event && event.detail); if (!control.executionCloseLocked && captured && Number(captured.TaskId) !== taskId(control)) { control.core.close(); } if (conflict) { control.status.textContent = "La tarea cambió. Consulte el estado autoritativo antes de continuar."; } });
        activeControl = control;
        return control;
    }

    var ui = { initialize: initialize, open: open, close: close, onKeydown: onKeydown, createBackendAdapter: createBackendAdapter, createImportedViewerAdapter: createImportedViewerAdapter, openPreview: openPreview, openPreparation: openPreparation, closePreparation: closePreparation, executeCreatedIntent: executeCreatedIntent, setExecutionCloseLock: setExecutionCloseLock, shouldCloseAfterResult: shouldCloseAfterResult, settleAfterResult: settleAfterResult, closeAfterResult: closeAfterResult, previewFrameLoaded: previewFrameLoaded, previewFrameFailed: previewFrameFailed, updateSelectionState: updateSelectionState, restoreListContext: restoreListContext, restoreTriggerFocus: restoreTriggerFocus, getActiveControl: function () { return activeControl; } };
    window.ImportarServicioWebUi = ui;
    if (typeof module !== "undefined" && module.exports) { module.exports = ui; }
    if (window.Sys && window.Sys.Application && typeof window.Sys.Application.add_load === "function") { window.Sys.Application.add_load(initialize); }
    if (document && document.readyState === "loading") { document.addEventListener("DOMContentLoaded", initialize); }
    else if (document) { initialize(); }
}(typeof window !== "undefined" ? window : globalThis, typeof document !== "undefined" ? document : null));
