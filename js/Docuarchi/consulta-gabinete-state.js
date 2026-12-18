(function (root) {
    'use strict';
    const namespace = root.DocuArchiGabinete = root.DocuArchiGabinete || {};
    const clone = value => JSON.parse(JSON.stringify(value));
    // Calendar components come from the physical SQL type, before ASMX timezone serialization.
    function formatDateValue(date) {
        if (!date || !['date', 'datetime', 'timestamp'].includes(date.Tipo)) return 'Fecha no válida';
        if (date.Valor == null) return 'Sin dato';
        const match = typeof date.Valor === 'string' && /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(\.\d{1,7})?)?$/.exec(date.Valor);
        if (!match || (date.Tipo === 'date' ? !!match[4] : !match[4])) return 'Fecha no válida';
        const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
        const days = [31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        if (year < 1 || month < 1 || month > 12 || day < 1 || day > days[month - 1] || Number(match[4] || 0) > 23 || Number(match[5] || 0) > 59 || Number(match[6] || 0) > 59) return 'Fecha no válida';
        return match[3] + '/' + match[2] + '/' + match[1] + (match[4] ? ' ' + match[4] + ':' + match[5] + ':' + match[6] + (match[7] || '') : '');
    }
    class QueryState {
        constructor() {
            this.generation = 0;
            this.cabinet = null;
            this.phase = 'closed';
            this.rows = [];
            this.columns = [];
            this.dates = {};
            this.current = null;
            this.criteria = null;
            this.page = 0;
            this.history = new Map();
            this.nextCursor = null;
            this.suggestionsGeneration = 0;
            this.actionInFlight = false;
            this.activeAction = null;
        }
        open(cabinet) {
            this.close();
            this.cabinet = Object.freeze({ id: Number(cabinet.id), name: String(cabinet.name) });
            this.phase = 'idle';
        }
        invalidate() {
            this.generation++;
            this.suggestionsGeneration++;
            if (this.current) this.current.controller.abort();
            this.current = null;
            this.rows = [];
            this.columns = [];
            this.dates = {};
            this.nextCursor = null;
        }
        close() {
            this.invalidate();
            this.cabinet = null;
            this.criteria = null;
            this.history = new Map();
            this.page = 0;
            this.phase = 'closed';
        }
        isCurrent(ticket) {
            return this.current === ticket && this.phase !== 'closed' && this.cabinet && ticket.cabinet === this.cabinet && ticket.generation === this.generation;
        }
        owns(row) {
            return this.phase === 'ready' && row && row.__gabineteGeneration === this.generation && row.__gabineteId === this.cabinet.id && this.rows.some(current => String(current.ID) === String(row.ID));
        }
        startAction(rows) {
            if (this.actionInFlight || !rows.length || !rows.every(row => this.owns(row))) return null;
            const lease = Object.freeze({ generation: this.generation, cabinet: this.cabinet, ids: Object.freeze(rows.map(row => row.ID)) });
            this.actionInFlight = true;
            this.activeAction = lease;
            return lease;
        }
        actionCurrent(lease) {
            return !!lease && this.activeAction === lease && this.phase === 'ready' && lease.generation === this.generation && lease.cabinet === this.cabinet;
        }
        finishAction(lease = this.activeAction) {
            if (lease !== this.activeAction) return;
            this.activeAction = null;
            this.actionInFlight = false;
        }
        async query(client, criteria, hooks = {}, navigation = null) {
            if (!this.cabinet) return { message: 'Seleccione un gabinete para consultar.' };
            if (this.actionInFlight) return { message: 'Espere a que termine la operación en curso.' };
            this.invalidate();
            this.criteria = clone(criteria);
            if (!navigation) { this.page = 0; this.history = new Map([[0, null]]); }
            const request = Object.assign({}, clone(criteria), { IdGabinete: this.cabinet.id, Cursor: navigation ? navigation.cursor : null });
            const ticket = { generation: this.generation, cabinet: this.cabinet, controller: new AbortController(), request };
            this.current = ticket;
            this.phase = 'loading';
            if (hooks.loading) hooks.loading(ticket);
            try {
                const response = await client.query(request, ticket.controller.signal);
                if (!this.isCurrent(ticket)) return { stale: true };
                if (!response || response.Estado === 'Error') {
                    const detail = response?.Error;
                    const valid = typeof detail?.Codigo === 'string' && /^GAB_QUERY_[A-Z_]+$/.test(detail.Codigo) && typeof detail.MensajeVisible === 'string' && detail.MensajeVisible.length;
                    throw Object.assign(new Error(valid ? detail.MensajeVisible : 'No fue posible interpretar los resultados.'), { code: valid ? detail.Codigo : 'GAB_QUERY_INVALID_RESPONSE', correlation: response?.Correlacion });
                }
                if (!Array.isArray(response.Filas) || !Array.isArray(response.Columnas) || !['Ready', 'Empty'].includes(response.Estado) || response.Filas.length > request.TamanoPagina || (response.TieneMas && !response.CursorSiguiente)) throw Object.assign(new Error('No fue posible interpretar los resultados.'), { code: 'GAB_QUERY_INVALID_RESPONSE', correlation: response?.Correlacion });
                this.rows = response.Filas.map(row => Object.assign({}, row, { __gabineteGeneration: this.generation, __gabineteId: this.cabinet.id }));
                this.columns = response.Columnas;
                this.dates = response.Fechas && typeof response.Fechas === 'object' && !Array.isArray(response.Fechas) ? response.Fechas : {};
                this.nextCursor = response.TieneMas ? response.CursorSiguiente : null;
                this.phase = this.rows.length ? 'ready' : 'empty';
                if (navigation) this.page = navigation.page;
                if (this.nextCursor) this.history.set(this.page + 1, this.nextCursor);
                // Keep tokens, never an unbounded cache of previously downloaded rows.
                while (this.history.size > 130) this.history.delete(this.history.keys().next().value);
                if (hooks.render) hooks.render(this, response);
                return { ok: true };
            } catch (error) {
                if (!this.isCurrent(ticket)) return { stale: true };
                this.phase = 'error';
                this.rows = [];
                this.columns = [];
                this.dates = {};
                this.nextCursor = null;
                const message = error.name === 'AbortError' ? 'La consulta fue cancelada.' : (error.message || 'No fue posible completar la consulta.');
                if (hooks.error) hooks.error(message, error);
                return { message };
            } finally {
                if (this.isCurrent(ticket) && hooks.finished) hooks.finished(this);
            }
        }
        next(client, hooks) {
            if (!this.nextCursor || !['ready', 'empty'].includes(this.phase)) return Promise.resolve({ stale: true });
            return this.query(client, this.criteria, hooks, { cursor: this.nextCursor, page: this.page + 1 });
        }
        previous(client, hooks) {
            if (this.page < 1 || !this.history.has(this.page - 1) || this.phase === 'loading') return Promise.resolve({ stale: true });
            return this.query(client, this.criteria, hooks, { cursor: this.history.get(this.page - 1), page: this.page - 1 });
        }
    }
    namespace.formatDateValue = formatDateValue;
    namespace.QueryState = QueryState;
    if (typeof module !== 'undefined' && module.exports) module.exports = { QueryState, formatDateValue };
}(typeof window !== 'undefined' ? window : globalThis));
