(function (root) {
    'use strict';
    const namespace = root.DocuArchiGabinete = root.DocuArchiGabinete || {};
    class QueryClient {
        constructor(baseUrl, fetchImplementation, readBaseUrl = null) {
            this.readBaseUrl = readBaseUrl;
            this.baseUrl = baseUrl || '../webservice/WebServiceDocuarchi.asmx/';
            this.fetch = fetchImplementation || root.fetch.bind(root);
        }
        async call(method, body, signal, parameterName = 'request', endpoint = null) {
            const controller = new AbortController();
            let expired = false;
            const abort = () => controller.abort();
            if (signal && signal.aborted) { const error = new Error('Cancelada'); error.name = 'AbortError'; throw error; }
            if (signal) signal.addEventListener('abort', abort, { once: true });
            const deadline = setTimeout(() => { expired = true; controller.abort(); }, 15000);
            try {
                const response = await this.fetch(endpoint || this.baseUrl + method, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ [parameterName]: body }), signal: controller.signal });
                const controlledLogin = response.redirected && response.url && (() => {
                    try { const target = new URL(response.url, root.location.href), base = new URL(this.baseUrl, root.location.href); return target.origin === base.origin && target.pathname.toLowerCase() === base.pathname.replace(/\/webservice\/.*$/i, '/gestor.aspx').toLowerCase(); } catch (_) { return false; }
                })();
                if (response.status === 401 || controlledLogin) throw Object.assign(new Error('Su sesión ha terminado. Inicie sesión nuevamente.'), { code: 'GAB_QUERY_SESSION_EXPIRED', status: 401 });
                if (response.status === 403) throw Object.assign(new Error('No tiene permiso para consultar este gabinete.'), { code: 'GAB_QUERY_FORBIDDEN' });
                if (!response.ok) throw Object.assign(new Error('No fue posible completar la consulta. Intente nuevamente.'), { code: 'GAB_QUERY_UNAVAILABLE' });
                let envelope;
                try { envelope = await response.json(); } catch (_) { throw Object.assign(new Error('No fue posible interpretar los resultados.'), { code: 'GAB_QUERY_INVALID_RESPONSE' }); }
                if (!envelope || !envelope.d || typeof envelope.d !== 'object' || Array.isArray(envelope.d)) throw Object.assign(new Error('No fue posible interpretar los resultados.'), { code: 'GAB_QUERY_INVALID_RESPONSE' });
                if (envelope.d.Error?.Codigo === 'GAB_QUERY_SESSION_EXPIRED') {
                    throw Object.assign(new Error(envelope.d.Error.MensajeVisible || 'Su sesión ha terminado. Inicie sesión nuevamente.'), {
                        code: 'GAB_QUERY_SESSION_EXPIRED', correlation: envelope.d.Correlacion
                    });
                }
                return envelope.d;
            } catch (error) {
                if (error.code === 'GAB_QUERY_SESSION_EXPIRED') {
                    try { let host = root; while (host) { if (host.DocuarchiSession) { host.DocuarchiSession.notify(error); break; } if (!host.parent || host === host.parent) break; host = host.parent; } } catch (_) { /* Preserve the query error without a foreign host. */ }
                }
                if (expired) throw Object.assign(new Error('La consulta superó el tiempo permitido. Use un criterio más preciso o un rango menor.'), { code: 'GAB_QUERY_TIMEOUT' });
                if (error.name === 'AbortError' || error.code) throw error;
                throw Object.assign(new Error('No fue posible conectar con el servicio. Revise su conexión e intente nuevamente.'), { code: 'GAB_QUERY_UNAVAILABLE' });
            } finally {
                clearTimeout(deadline);
                if (signal) signal.removeEventListener('abort', abort);
            }
        }
        query(request, signal) { return this.call('ServiceConsultaGabinetePaginada', request, signal, 'request', this.readBaseUrl && this.readBaseUrl + '?operation=query'); }
        suggestions(request, signal) { return this.call('ServiceAutoCompleteGabinetePaginado', request, signal, 'request', this.readBaseUrl && this.readBaseUrl + '?operation=suggestions'); }
        prepareExport(request, signal) { return this.call('ServicePreparaExportacionGabinete', request, signal); }
        exportStatus(id, signal) { return this.call('ServiceEstadoExportacionGabinete', id, signal, 'exportId'); }
    }
    // Only the public GAB contract is projected; arbitrary transport exceptions stay private.
    function formatQueryError(error, fallback) {
        const code = typeof error?.code === 'string' && /^GAB_QUERY_[A-Z_]+$/.test(error.code) ? error.code : '';
        const message = code && typeof error.message === 'string' && error.message ? error.message : fallback;
        const reference = typeof error?.correlation === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(error.correlation) ? error.correlation : '';
        return (code ? code + ': ' : '') + message + (reference ? ' Referencia: ' + reference : '');
    }
    function suggestionError(response) {
        const detail = response?.Error;
        const valid = response?.Estado === 'Error' && typeof detail?.Codigo === 'string' && /^GAB_QUERY_[A-Z_]+$/.test(detail.Codigo) && typeof detail.MensajeVisible === 'string' && detail.MensajeVisible.length;
        return Object.assign(new Error(valid ? detail.MensajeVisible : 'No fue posible interpretar las sugerencias.'), {
            code: valid ? detail.Codigo : 'GAB_QUERY_INVALID_RESPONSE', correlation: response?.Correlacion
        });
    }
    const bindings = new WeakMap();
    const stateBindings = new WeakMap();
    function bindAutocomplete(input, client, state, onSelect, options = {}) {
        const old = bindings.get(input);
        if (old) old();
        const currentField = () => (typeof options.getField === 'function' ? options.getField() : options.field) || null;
        const scopeElements = (options.scopeElements || []).filter(Boolean);
        const custom = options.presentation === 'listbox', document = input.ownerDocument;
        const list = document.createElement(custom ? 'div' : 'datalist');
        list.id = input.id + '_doc135_suggestions';
        input.insertAdjacentElement('afterend', list);
        const status = document.createElement('span');
        const description = input.getAttribute('aria-describedby');
        const autocomplete = input.getAttribute('autocomplete');
        let timer = null, active = null, sequence = 0, activeIndex = -1, selecting = false, waiting = false;
        if (custom) {
            list.className = 'doc135-suggestion-panel'; list.setAttribute('role', 'listbox'); list.hidden = true;
            list.setAttribute('aria-label', 'Sugerencias para ' + (options.label || options.field || 'el campo'));
            input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list');
            input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'false'); input.setAttribute('autocomplete', 'off');

        } else input.setAttribute('list', list.id);
        status.id = input.id + '_doc135_hint'; status.className = 'doc135-suggestion-status'; status.hidden = !custom;
        status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.setAttribute('aria-atomic', 'true');
        input.setAttribute('aria-describedby', [description, status.id].filter(Boolean).join(' ')); list.insertAdjacentElement('afterend', status);
        const hint = message => { status.textContent = message; status.hidden = !custom && !message; };
        function clear() {
            waiting = false;
            sequence++; clearTimeout(timer); if (active) active.abort(); active = null;
            list.replaceChildren(); activeIndex = -1;
            if (custom) { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
        }
        const cancel = () => { clear(); hint(''); };
        if (!stateBindings.has(state)) stateBindings.set(state, new Set());
        stateBindings.get(state).add(cancel);
        function choose(option) {
            const value = option.value; clear(); input.value = value; hint('Valor seleccionado.');
            selecting = true;
            input.dispatchEvent(new document.defaultView.Event('input', { bubbles: true })); input.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }));
            selecting = false;
            if (onSelect) onSelect(value);
        }
        const onInput = () => {
            if (selecting) return;
            clear(); const term = input.value.trim();
            if (term.length < 4 || term.length > 256 || !state.cabinet) { hint(term.length && term.length < 4 ? 'Escribe al menos 4 caracteres.' : ''); return; }
            const cabinet = state.cabinet, operation = sequence, field = currentField();
            if (options.requireField && !field) { hint('Selecciona un campo para ver sugerencias por inicio.'); return; }
            hint('Preparando sugerencias…');
            timer = setTimeout(async () => {
                if (sequence !== operation || state.cabinet !== cabinet || input.value.trim() !== term || currentField() !== field) return;
                // Delegated input handlers have now invalidated the draft for this same event.
                const generation = state.generation;
                active = new AbortController(); waiting = true; hint('Buscando sugerencias…');
                const current = () => sequence === operation && state.cabinet === cabinet && state.generation === generation && input.value.trim() === term && currentField() === field;
                try {
                    const request = { IdGabinete: cabinet.id, Termino: term, CampoTexto: field };
                    if (options.mode) request.ModoTexto = options.mode;
                    const response = await client.suggestions(request, active.signal);
                    if (!current()) { if (sequence === operation) { clear(); hint(''); } return; }
                    if (!response || !['Ready', 'Empty'].includes(response.Estado) || !Array.isArray(response.Sugerencias)) throw suggestionError(response);
                    const values = [...new Set(response.Sugerencias.map(String))].slice(0, 15);
                    list.replaceChildren();
                    values.forEach((value, index) => {
                        const option = document.createElement(custom ? 'div' : 'option'); option.value = value;
                        if (custom) { option.id = list.id + '_' + index; option.setAttribute('role', 'option'); option.setAttribute('aria-selected', 'false'); option.className = 'doc135-suggestion-option'; option.textContent = value; }
                        list.appendChild(option);
                    });
                    if (custom) {
                        list.hidden = !values.length; input.setAttribute('aria-expanded', String(!!values.length));
                        const box = input.getBoundingClientRect(), boundary = input.closest('.modal-body')?.getBoundingClientRect();
                        const below = Math.min(boundary?.bottom || root.innerHeight, root.innerHeight) - box.bottom - 8;
                        const above = box.top - Math.max(boundary?.top || 0, 0) - 8;
                        const upwards = below < Math.min(200, values.length * 38) && above > below;
                        list.style.maxHeight = Math.max(60, Math.min(220, upwards ? above : below)) + 'px';
                        list.style.top = upwards ? 'auto' : input.offsetTop + input.offsetHeight + 4 + 'px';
                        list.style.bottom = upwards ? input.parentElement.clientHeight - input.offsetTop + 4 + 'px' : 'auto';
                    }
                    hint(values.length ? values.length + ' sugerencias. Usa las flechas y Enter para elegir.' : 'Sin coincidencias. Puedes escribir el valor.');
                } catch (error) {
                    if (!current()) return;
                    if (error.name === 'AbortError') { hint(''); return; }
                    const failure = /^GAB_QUERY_[A-Z_]+$/.test(error.code || '') ? error : Object.assign(new Error('No fue posible cargar las sugerencias.'), { code: 'GAB_QUERY_UNAVAILABLE' });
                    hint(formatQueryError(failure, 'No fue posible cargar las sugerencias.') + ' Puedes escribir el valor.');
                } finally { if (current()) waiting = false; }
            }, 300);
        };
        const onChange = () => {
            if (custom || !onSelect || !Array.from(list.children).some(option => option.value === input.value)) return;
            // Native change can arrive on blur after Enter already applied this value.
            const criteria = state.criteria;
            const applied = ['loading', 'ready', 'empty'].includes(state.phase) && criteria?.TipoConsulta === 'General' && criteria.Termino === input.value && (criteria.CampoTexto || null) === currentField();
            clear();
            if (!applied) onSelect(input.value);
        };
        const onKey = event => {
            if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); clear(); hint(''); return; }
            if (event.key === 'Tab') { clear(); hint(''); return; }
            if (event.key === 'Enter') {
                // General search keeps the typed value until an option is explicitly highlighted.
                if (onSelect && (list.hidden || !list.children.length || activeIndex < 0)) return;
                event.preventDefault(); event.stopPropagation();
                if (!list.hidden && list.children.length) choose(list.children[Math.max(0, activeIndex)]);
                return;
            }
            if (!['ArrowDown', 'ArrowUp'].includes(event.key) || list.hidden || !list.children.length) return;
            event.preventDefault();
            const direction = event.key === 'ArrowDown' ? 1 : -1;
            activeIndex = activeIndex < 0 ? (direction > 0 ? 0 : list.children.length - 1) : (activeIndex + direction + list.children.length) % list.children.length;
            Array.from(list.children).forEach((option, index) => option.setAttribute('aria-selected', String(index === activeIndex)));
            const option = list.children[activeIndex]; input.setAttribute('aria-activedescendant', option.id); option.scrollIntoView?.({ block: 'nearest' });
        };
        const onPointer = event => { const option = event.target.closest('[role="option"]'); if (option && list.contains(option)) { event.preventDefault(); choose(option); } };
        // Keep the status geometry while pointer focus moves to Buscar/Cerrar.
        const onBlur = () => { const wasWaiting = waiting; clear(); if (wasWaiting) hint(''); };
        input.addEventListener('input', onInput); input.addEventListener('change', onChange);
        scopeElements.forEach(element => element.addEventListener('change', onInput));
        if (custom) { input.addEventListener('keydown', onKey, true); input.addEventListener('blur', onBlur); list.addEventListener('pointerdown', onPointer); }
        const dispose = () => {
            clear(); input.removeEventListener('input', onInput); input.removeEventListener('change', onChange);
            scopeElements.forEach(element => element.removeEventListener('change', onInput));
            input.removeAttribute('list'); list.remove(); status.remove();
            if (custom) {
                input.removeEventListener('keydown', onKey, true); input.removeEventListener('blur', onBlur); list.removeEventListener('pointerdown', onPointer);
                ['role', 'aria-autocomplete', 'aria-controls', 'aria-expanded', 'aria-activedescendant'].forEach(name => input.removeAttribute(name));
                if (autocomplete == null) input.removeAttribute('autocomplete'); else input.setAttribute('autocomplete', autocomplete);
            }
            if (description == null) input.removeAttribute('aria-describedby'); else input.setAttribute('aria-describedby', description);
            bindings.delete(input);
            const cancels = stateBindings.get(state); cancels?.delete(cancel);
            if (!cancels?.size) stateBindings.delete(state);
        };
        bindings.set(input, dispose);
        return dispose;
    }
    namespace.cancelAutocomplete = state => { for (const cancel of stateBindings.get(state) || []) cancel(); };
    namespace.formatQueryError = formatQueryError;
    namespace.QueryClient = QueryClient;
    namespace.bindAutocomplete = bindAutocomplete;
    if (typeof module !== 'undefined' && module.exports) module.exports = { QueryClient, bindAutocomplete, formatQueryError, cancelAutocomplete: namespace.cancelAutocomplete };
}(typeof window !== 'undefined' ? window : globalThis));
