(function (root) {
    'use strict';
    const namespace = root.DocuArchiGabinete = root.DocuArchiGabinete || {};
    class QueryClient {
        constructor(baseUrl, fetchImplementation) {
            this.baseUrl = baseUrl || '../webservice/WebServiceDocuarchi.asmx/';
            this.fetch = fetchImplementation || root.fetch.bind(root);
        }
        async call(method, body, signal, parameterName = 'request') {
            const controller = new AbortController();
            let expired = false;
            const abort = () => controller.abort();
            if (signal && signal.aborted) { const error = new Error('Cancelada'); error.name = 'AbortError'; throw error; }
            if (signal) signal.addEventListener('abort', abort, { once: true });
            const deadline = setTimeout(() => { expired = true; controller.abort(); }, 15000);
            try {
                const response = await this.fetch(this.baseUrl + method, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ [parameterName]: body }), signal: controller.signal });
                if (response.status === 401 || response.redirected) throw Object.assign(new Error('Su sesión ha terminado. Inicie sesión nuevamente.'), { code: 'GAB_QUERY_SESSION_EXPIRED' });
                if (response.status === 403) throw Object.assign(new Error('No tiene permiso para consultar este gabinete.'), { code: 'GAB_QUERY_FORBIDDEN' });
                if (!response.ok) throw Object.assign(new Error('No fue posible completar la consulta. Intente nuevamente.'), { code: 'GAB_QUERY_UNAVAILABLE' });
                let envelope;
                try { envelope = await response.json(); } catch (_) { throw Object.assign(new Error('No fue posible interpretar los resultados.'), { code: 'GAB_QUERY_INVALID_RESPONSE' }); }
                if (!envelope || !envelope.d || typeof envelope.d !== 'object' || Array.isArray(envelope.d)) throw Object.assign(new Error('No fue posible interpretar los resultados.'), { code: 'GAB_QUERY_INVALID_RESPONSE' });
                return envelope.d;
            } catch (error) {
                if (expired) throw Object.assign(new Error('La consulta superó el tiempo permitido. Use un criterio más preciso o un rango menor.'), { code: 'GAB_QUERY_TIMEOUT' });
                if (error.name === 'AbortError' || error.code) throw error;
                throw Object.assign(new Error('No fue posible conectar con el servicio. Revise su conexión e intente nuevamente.'), { code: 'GAB_QUERY_UNAVAILABLE' });
            } finally {
                clearTimeout(deadline);
                if (signal) signal.removeEventListener('abort', abort);
            }
        }
        query(request, signal) { return this.call('ServiceConsultaGabinetePaginada', request, signal); }
        suggestions(request, signal) { return this.call('ServiceAutoCompleteGabinetePaginado', request, signal); }
        prepareExport(request, signal) { return this.call('ServicePreparaExportacionGabinete', request, signal); }
        exportStatus(id, signal) { return this.call('ServiceEstadoExportacionGabinete', id, signal, 'exportId'); }
    }
    const bindings = new WeakMap();
    function bindAutocomplete(input, client, state, onSelect, options = {}) {
        const old = bindings.get(input);
        if (old) old();
        let timer = null, active = null, sequence = 0;
        const list = input.ownerDocument.createElement('datalist');
        list.id = input.id + '_doc135_suggestions';
        input.insertAdjacentElement('afterend', list);
        input.setAttribute('list', list.id);
        function clear() {
            sequence++;
            clearTimeout(timer);
            if (active) active.abort();
            active = null;
            list.replaceChildren();
        }
        const onInput = () => {
            clear();
            const term = input.value.trim();
            if (term.length < 4 || term.length > 256 || !state.cabinet) return;
            const cabinet = state.cabinet, generation = state.generation, operation = sequence;
            timer = setTimeout(async () => {
                active = new AbortController();
                try {
                    const response = await client.suggestions({ IdGabinete: cabinet.id, Termino: term, CampoTexto: options.field || null }, active.signal);
                    if (sequence !== operation || state.cabinet !== cabinet || state.generation !== generation || input.value.trim() !== term) return;
                    if (!response || response.Estado === 'Error' || !Array.isArray(response.Sugerencias)) return;
                    list.replaceChildren();
                    response.Sugerencias.slice(0, 15).forEach(value => { const option = input.ownerDocument.createElement('option'); option.value = String(value); list.appendChild(option); });
                } catch (_) { /* Suggestions do not replace the result or its public error. */ }
            }, 300);
        };
        const onChange = () => {
            if (Array.from(list.children).some(option => option.value === input.value) && onSelect) { clear(); onSelect(input.value); }
        };
        input.addEventListener('input', onInput);
        input.addEventListener('change', onChange);
        const dispose = () => { clear(); input.removeEventListener('input', onInput); input.removeEventListener('change', onChange); input.removeAttribute('list'); list.remove(); bindings.delete(input); };
        bindings.set(input, dispose);
        return dispose;
    }
    namespace.QueryClient = QueryClient;
    namespace.bindAutocomplete = bindAutocomplete;
    if (typeof module !== 'undefined' && module.exports) module.exports = { QueryClient, bindAutocomplete };
}(typeof window !== 'undefined' ? window : globalThis));
