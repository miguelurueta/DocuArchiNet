(function (root) {
    'use strict';
    const api = root.DocuArchiGabinete = root.DocuArchiGabinete || {};
    class QueryTable {
        constructor(state, client) {
            this.state = state;
            this.client = client;
            this.$table = root.jQuery('#table_consulta_gabinete');
            this.cleanups = [];
            this.exportTicket = null;
            this.hooks = {
                loading: () => {
                    if (this.exportTicket) this.exportTicket.controller.abort();
                    const app = root.DocuArchiGabineteApp;
                    if (app && app.state === this.state && typeof app.clearRelatedViews === 'function') app.clearRelatedViews();
                    this.clear(); this.message('Consultando…'); this.updateControls();
                },
                render: (current, response) => { this.render(current); this.message(current.rows.length ? 'Página ' + (current.page + 1) + ': ' + current.rows.length + ' registros. ' + (current.nextCursor ? 'Hay más resultados.' : 'Fin de los resultados.') : 'No se encontraron registros para el criterio indicado.'); this.updateControls(); },
                error: (message, error) => { this.clear(); this.message(message + (error.correlation ? ' Referencia: ' + error.correlation : ''), true); this.updateControls(); },
                finished: () => this.updateControls()
            };
            this.bind('doc135_next', 'click', () => this.state.next(this.client, this.hooks));
            this.bind('doc135_previous', 'click', () => this.state.previous(this.client, this.hooks));
            this.bind('doc135_first', 'click', () => { if (this.state.criteria) this.run(this.state.criteria); });
            this.bind('doc135_page_size', 'change', event => { if (this.state.criteria) this.run(Object.assign({}, this.state.criteria, { TamanoPagina: Number(event.target.value) })); });
            this.bind('doc135_export_page', 'click', () => this.exportPage());
            this.bind('btn_dow_load_gabonete', 'click', () => this.exportFiltered());
        }
        bind(id, event, action) {
            const element = root.document.getElementById(id);
            if (!element) return;
            const handler = e => { e.preventDefault(); Promise.resolve(action(e)).catch(() => this.message('No fue posible completar la operación.', true)); };
            element.addEventListener(event, handler);
            this.cleanups.push(() => element.removeEventListener(event, handler));
        }
        clear() {
            this.$table.off('.doc135');
            if (this.$table.data('bootstrap.table')) this.$table.bootstrapTable('destroy');
            this.$table.empty();
        }
        message(message, error = false) {
            const element = root.document.getElementById('doc135_status');
            if (element) { element.textContent = message; element.classList.toggle('text-danger', error); }
        }
        updateControls() {
            const busy = this.state.phase === 'loading' || this.state.actionInFlight;
            const set = (id, disabled) => { const element = root.document.getElementById(id); if (element) element.disabled = disabled; };
            set('doc135_next', busy || !this.state.nextCursor);
            set('doc135_previous', busy || this.state.page < 1 || !this.state.history.has(this.state.page - 1));
            set('doc135_first', busy || !this.state.criteria);
            set('doc135_page_size', busy);
            set('doc135_export_page', busy || !this.state.rows.length);
            set('btn_dow_load_gabonete', busy || !!this.exportTicket || !this.state.rows.length);
            set('Button_activa_elimina_registro_documento', busy || !this.state.rows.length);
            set('Button_active_update_index_bacth', busy || !this.state.rows.length);
            const table = root.document.getElementById('table_consulta_gabinete');
            if (table) table.setAttribute('aria-busy', String(busy));
        }
        render(state) {
            if (typeof this.$table.bootstrapTable !== 'function') throw new Error('No fue posible cargar la tabla de resultados. Recargue la página.');
            this.clear();
            const cabinet = state.cabinet, generation = state.generation;
            const columns = state.columns.map(metadata => {
                const column = Object.assign({}, metadata);
                column.sortable = metadata.data_sortable === true || metadata.sortable === true || String(metadata.sortable).toLowerCase() === 'true';
                column.escape = true;
                if (metadata.field === 'operate') { column.formatter = root.operateFormattertablebootmig; column.events = root.operateEvents; column.escape = false; column.clickToSelect = false; }
                else { delete column.formatter; delete column.events; }
                return column;
            });
            this.$table.bootstrapTable({ columns, data: state.rows, idField: 'ID', uniqueId: 'ID', pagination: false, search: false, showRefresh: false, clickToSelect: true, maintainMetaData: false, sidePagination: 'server', serverSort: true, sortName: state.criteria.Orden.Campo, sortOrder: state.criteria.Orden.Direccion.toLowerCase(), classes: 'table table-bordered', height: Math.max(200, root.document.getElementById('contenido_table_boot_migracion').clientHeight - 70),
                onSort: (field, direction) => {
                    if (state.cabinet !== cabinet || state.generation !== generation || !state.criteria || state.phase === 'loading' || state.actionInFlight) return;
                    this.run(Object.assign({}, state.criteria, { Orden: { Campo: field, Direccion: direction.toUpperCase() } }));
                }
            });
            this.setSearchFields(state.columns.filter(column => column.visible_like_sql === 1).map(column => ({ name: column.field, title: column.title })));
        }
        setSearchFields(fields) {
            const select = root.document.getElementById('doc135_search_field');
            if (!select) return;
            const previous = select.value;
            select.replaceChildren();
            const all = root.document.createElement('option'); all.value = ''; all.textContent = 'Todos los campos'; select.appendChild(all);
            const used = new Set();
            fields.forEach(field => {
                if (!field.name || used.has(field.name)) return;
                used.add(field.name);
                const option = root.document.createElement('option'); option.value = field.name; option.textContent = field.title || field.name; select.appendChild(option);
            });
            if (used.has(previous)) select.value = previous;
        }
        async run(criteria) {
            const result = await this.state.query(this.client, criteria, this.hooks);
            return result.message || 'YES';
        }
        exportPage() {
            if (this.state.phase !== 'ready' || this.state.actionInFlight || !this.state.rows.length) return;
            if (!root.XLSX) { this.message('No fue posible cargar la herramienta de exportación. Recargue la página.', true); return; }
            const columns = this.state.columns.filter(column => column.visible && column.viisble_sql === 1);
            if (!columns.length) { this.message('No hay columnas visibles autorizadas para exportar.', true); return; }
            const rows = [columns.map(column => column.title || column.field), ...this.state.rows.map(row => columns.map(column => row[column.field] == null ? '' : row[column.field]))];
            const book = root.XLSX.utils.book_new();
            root.XLSX.utils.book_append_sheet(book, root.XLSX.utils.aoa_to_sheet(rows), 'Página actual');
            root.XLSX.writeFile(book, 'Gabinete-pagina-' + (this.state.page + 1) + '.xlsx');
        }
        async exportFiltered() {
            if (this.exportTicket || this.state.phase !== 'ready' || !this.state.criteria) return;
            const ticket = { cabinet: this.state.cabinet, generation: this.state.generation, controller: new AbortController() };
            const current = () => ticket.cabinet === this.state.cabinet && ticket.generation === this.state.generation;
            this.exportTicket = ticket;
            this.updateControls();
            this.message('Preparando la exportación de todos los resultados filtrados…');
            try {
                const request = Object.assign({}, this.state.criteria, { IdGabinete: ticket.cabinet.id, Cursor: null });
                let job = await this.client.prepareExport(request, ticket.controller.signal);
                const end = Date.now() + 150000;
                while (current() && job.Estado === 'Working' && Date.now() < end) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    if (ticket.controller.signal.aborted || !current()) return;
                    job = await this.client.exportStatus(job.ExportId, ticket.controller.signal);
                    if (current()) this.message('Exportando resultados filtrados: ' + Number(job.Filas || 0) + ' registros…');
                }
                if (!current()) return;
                if (job.Estado !== 'Ready' || !/^[a-f0-9]{32}$/.test(job.ExportId)) throw new Error(job.Error ? job.Error.MensajeVisible : 'La exportación no terminó. Intente con un filtro más preciso.');
                const url = '../webservice/GabineteQueryExport.ashx?id=' + job.ExportId;
                const check = await this.client.fetch(url, { method: 'HEAD', credentials: 'same-origin', signal: ticket.controller.signal });
                if (!current()) return;
                if (!check.ok || check.redirected) throw new Error('No fue posible descargar la exportación. Compruebe su sesión y permisos.');
                const frame = root.document.createElement('iframe');
                frame.hidden = true;
                frame.title = 'Descarga de resultados filtrados';
                frame.addEventListener('load', () => {
                    if (!current()) return;
                    try {
                        const failure = JSON.parse(frame.contentDocument.body.textContent);
                        if (failure.Error) this.message(failure.Error.MensajeVisible, true);
                    } catch (_) { /* Successful attachment transfers are checked by browser E2E. */ }
                });
                root.document.body.appendChild(frame);
                frame.src = url;
                setTimeout(() => frame.remove(), 60000);
                this.message('Descarga iniciada: ' + Number(job.Filas) + ' registros filtrados.');
            } catch (error) {
                if (current() && error.name !== 'AbortError') this.message(error.message || 'No fue posible exportar los resultados.', true);
            } finally {
                if (this.exportTicket === ticket) this.exportTicket = null;
                this.updateControls();
            }
        }
        dispose() { if (this.exportTicket) this.exportTicket.controller.abort(); this.cleanups.forEach(cleanup => cleanup()); this.clear(); }
    }
    api.QueryTable = QueryTable;
}(typeof window !== 'undefined' ? window : globalThis));
