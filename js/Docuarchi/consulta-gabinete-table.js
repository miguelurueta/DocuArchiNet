(function (root) {
    'use strict';
    const api = root.DocuArchiGabinete = root.DocuArchiGabinete || {};
    class QueryTable {
        constructor(state, client) {
            this.state = state;
            this.client = client;
            this.generalQueryHint = root.document.getElementById('doc135_query_hint')?.textContent || '';
            this.$table = root.jQuery('#table_consulta_gabinete');
            this.cleanups = [];
            this.exportTicket = null;
            this.rowMenus = new Map();
            const panel = root.document.getElementById('consulta_gabinete');
            const closeDropdownFirst = event => {
                if (event.key !== 'Escape') return;
                const target = event.target, menu = target.closest?.('.dropdown-menu');
                let toggle = target.closest?.('[data-toggle="dropdown"]');
                if (!toggle && menu) {
                    const home = this.rowMenus.size && Array.from(this.rowMenus).find(([, candidate]) => candidate === menu)?.[0];
                    toggle = (home || menu.parentElement)?.querySelector('[data-toggle="dropdown"]');
                }
                if (!toggle || toggle.getAttribute('aria-expanded') !== 'true') return;
                event.preventDefault(); event.stopPropagation();
                root.jQuery(toggle).dropdown('toggle');
                if (toggle.isConnected) toggle.focus();
            };
            panel?.addEventListener('keydown', closeDropdownFirst, true);
            this.cleanups.push(() => panel?.removeEventListener('keydown', closeDropdownFirst, true));
            if (panel) {
            root.jQuery(panel).on('show.bs.dropdown.doc135Menus', '.dropdown', event => {
                const home = event.currentTarget, menu = home.querySelector('.dropdown-menu');
                const parent = root.document.getElementById('consulta_gabinete');
                if (menu && parent) {
                    this.rowMenus.set(home, menu); menu.classList.add('doc135-row-menu'); parent.appendChild(menu); this.positionMenu(home, menu);
                    root.jQuery(menu).off('.doc135Menu').on('keydown.doc135Menu', key => {
                        if (!['Escape','Tab','ArrowDown','ArrowUp','Home','End'].includes(key.key)) return;
                        key.stopPropagation();
                        const toggle = home.querySelector('[data-toggle="dropdown"]');
                        if (key.key === 'Escape' || key.key === 'Tab') {
                            if (key.key === 'Escape') key.preventDefault();
                            root.jQuery(toggle).dropdown('toggle');
                            if (key.key === 'Escape' && toggle.isConnected) toggle.focus();
                            return;
                        }
                        key.preventDefault();
                        const items = Array.from(menu.querySelectorAll('button:not([disabled])'));
                        const index = items.indexOf(root.document.activeElement);
                        const next = key.key === 'Home' ? 0 : key.key === 'End' ? items.length - 1 : (index + (key.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
                        items[next]?.focus();
                    });
                }
            }).on('hidden.bs.dropdown.doc135Menus', '.dropdown', event => {
                const home = event.currentTarget, menu = this.rowMenus.get(home);
                if (menu) { root.jQuery(menu).off('.doc135Menu'); home.appendChild(menu); menu.classList.remove('doc135-row-menu'); this.rowMenus.delete(home); ['position','transform','left','top','max-height','max-width','overflow-y','--doc135-menu-left','--doc135-menu-top'].forEach(property => menu.style.removeProperty(property)); }
            });
                this.cleanups.push(() => root.jQuery(panel).off('.doc135Menus'));
            }

            this.resizeHandler = () => {
                if (this.resizeFrame) return;
                if (typeof root.requestAnimationFrame !== 'function') { this.resize(); return; }
                this.resizeFrame = root.requestAnimationFrame(() => { this.resizeFrame = null; this.resize(); });
            };
            root.addEventListener('resize', this.resizeHandler);
            this.cleanups.push(() => { root.removeEventListener('resize', this.resizeHandler); if (this.resizeFrame) root.cancelAnimationFrame(this.resizeFrame); });
            // The host can shrink after criteria, selection or messages change without a window resize.
            const host = root.document.getElementById('contenido_table_boot_migracion');
            if (host && typeof root.ResizeObserver === 'function') {
                const observer = new root.ResizeObserver(() => this.resizeHandler());
                observer.observe(host);
                this.cleanups.push(() => observer.disconnect());
            }
            this.hooks = {
                loading: () => {
                    api.cancelAutocomplete?.(this.state);
                    if (this.exportTicket) this.exportTicket.controller.abort();
                    const app = root.DocuArchiGabineteApp;
                    if (app && app.state === this.state && typeof app.clearRelatedViews === 'function') app.clearRelatedViews();
                    this.clear(); this.message('Consultando…'); this.updateControls();
                },
                render: (current, response) => { this.render(current); this.message(current.rows.length ? 'Página ' + (current.page + 1) + ': ' + current.rows.length + ' registros. ' + (current.nextCursor ? 'Hay más resultados.' : 'Fin de los resultados.') : 'No se encontraron registros para el criterio indicado.'); this.updateControls(); this.resizeHandler(); },
                error: (message, error) => { this.clear(); this.message(api.formatQueryError(error, message), error.name !== 'AbortError'); this.updateControls(); },
                finished: () => this.updateControls()
            };
            this.bind('doc135_next', 'click', () => this.state.next(this.client, this.hooks));
            this.bind('doc135_previous', 'click', () => this.state.previous(this.client, this.hooks));
            this.bind('doc135_first', 'click', () => { if (this.state.criteria) this.run(this.state.criteria); });
            this.bind('doc135_page_size', 'change', event => { if (this.state.criteria) this.run(Object.assign({}, this.state.criteria, { TamanoPagina: Number(event.target.value) })); });
            this.bind('doc135_export_page', 'click', () => this.exportPage());
            this.bind('btn_dow_load_gabonete', 'click', () => this.exportFiltered());
            this.bind('doc135_select_page', 'change', event => { this.$table.bootstrapTable(event.target.checked ? 'checkAll' : 'uncheckAll'); this.updateControls(); });
            this.bind('doc135_clear_selection', 'click', () => { this.$table.bootstrapTable('uncheckAll'); this.updateControls(); });
            this.bind('doc135_mobile_sort', 'change', () => this.sortFromControls());
            this.bind('doc135_mobile_direction', 'change', () => this.sortFromControls());
        }
        bind(id, event, action) {
            const element = root.document.getElementById(id);
            if (!element) return;
            const handler = e => { e.preventDefault(); Promise.resolve(action(e)).catch(() => this.message('No fue posible completar la operación.', true)); };
            element.addEventListener(event, handler);
            this.cleanups.push(() => element.removeEventListener(event, handler));
        }
        selectedRows() {
            if (!this.$table.data('bootstrap.table')) return [];
            const rows = this.$table.bootstrapTable('getSelections');
            return Array.isArray(rows) ? rows.filter(row => this.state.owns(row)) : [];
        }
        positionMenu(home, menu) {
            const panel = root.document.getElementById('consulta_gabinete');
            const available = parseFloat(panel?.style.getPropertyValue('--doc135-visible-height'));
            const height = Number.isFinite(available) ? available : root.innerHeight;
            menu.style.maxHeight = Math.max(40, height - 16) + 'px';
            menu.style.overflowY = 'auto'; menu.style.maxWidth = 'calc(100vw - 16px)';
            menu.style.visibility = 'hidden'; menu.classList.add('show');
            const bounds = home.querySelector('[data-toggle="dropdown"]').getBoundingClientRect();
            const size = menu.getBoundingClientRect();
            const left = Math.max(8, Math.min(bounds.right - size.width, root.innerWidth - size.width - 8));
            const preferred = bounds.bottom + size.height + 4 <= height - 8 ? bounds.bottom + 4 : bounds.top - size.height - 4;
            const top = Math.max(8, Math.min(preferred, height - size.height - 8));
            menu.classList.remove('show'); menu.style.visibility = '';
            menu.style.setProperty('--doc135-menu-left', left + 'px');
            menu.style.setProperty('--doc135-menu-top', top + 'px');
        }
        mobile() { return root.innerWidth <= 680; }
        height() {
            const host = root.document.getElementById('contenido_table_boot_migracion');
            return Math.max(1, Math.floor(host?.clientHeight || 200));
        }
        resize() {
            this.closeMenus();
            const instance = this.$table.data('bootstrap.table');
            if (!instance || typeof this.$table.bootstrapTable !== 'function') return;
            if (!!instance.options?.cardView !== this.mobile()) this.$table.bootstrapTable('toggleView');
            this.$table.bootstrapTable('resetView', { height: this.height() });
            this.updateControls();
        }
        syncSortFields() {
            const select = root.document.getElementById('doc135_mobile_sort');
            const direction = root.document.getElementById('doc135_mobile_direction');
            if (!select || !direction) return;
            const current = this.state.criteria?.Orden;
            select.replaceChildren();
            const fields = this.state.columns.filter(column => column.visible && column.viisble_sql === 1 && (column.data_sortable === true || column.sortable === true || String(column.sortable).toLowerCase() === 'true'));
            if (current && !fields.some(column => column.field === current.Campo)) {
                const option = root.document.createElement('option'); option.value = current.Campo; option.textContent = 'Orden actual'; select.appendChild(option);
            }
            fields.forEach(column => { const option = root.document.createElement('option'); option.value = column.field; option.textContent = column.title || column.field; select.appendChild(option); });
            if (current) { select.value = current.Campo; direction.value = current.Direccion; }
        }
        sortFromControls() {
            const field = root.document.getElementById('doc135_mobile_sort')?.value;
            const direction = root.document.getElementById('doc135_mobile_direction')?.value;
            const state = this.state;
            if (!field || !state.criteria || state.phase !== 'ready' || state.actionInFlight || !['ASC', 'DESC'].includes(direction)) return;
            const allowed = state.columns.some(column => column.field === field && column.visible && column.viisble_sql === 1 && (column.data_sortable === true || column.sortable === true || String(column.sortable).toLowerCase() === 'true'));
            if (!allowed && state.criteria.Orden.Campo !== field) return;
            return this.run(Object.assign({}, state.criteria, { Orden: { Campo: field, Direccion: direction } }));
        }
        closeMenus() {
            for (const [home, menu] of this.rowMenus) {
                const toggle = home.querySelector('[data-toggle="dropdown"]');
                if (toggle && typeof root.jQuery(toggle).dropdown === 'function') { if (home.classList.contains('show')) root.jQuery(toggle).dropdown('toggle'); root.jQuery(toggle).dropdown('dispose'); }
                if (home.isConnected) home.appendChild(menu); else menu.remove();
            }
            this.rowMenus.clear();
        }
        clear() {
            this.closeMenus();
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
            set('doc135_export_options', busy || !!this.exportTicket || !this.state.rows.length);
            set('doc135_mobile_sort', busy || !this.state.criteria || !this.state.rows.length);
            set('doc135_mobile_direction', busy || !this.state.criteria || !this.state.rows.length);
            const selected = this.selectedRows().length;
            const all = root.document.getElementById('doc135_select_page');
            if (all) { all.disabled = busy || !this.state.rows.length; all.checked = selected > 0 && selected === this.state.rows.length; all.indeterminate = selected > 0 && selected < this.state.rows.length; }
            const summary = root.document.getElementById('doc135_criteria');
            const caption = root.document.getElementById('doc135_criteria_value');
            if (summary && caption) {
                const criteria = this.state.criteria;
                summary.hidden = !criteria || !['ready','empty'].includes(this.state.phase);
                const hint = root.document.getElementById('doc135_query_hint');
                const hintText = criteria?.TipoConsulta === 'Avanzada' && !summary.hidden ? 'Estos controles generales aún no se han aplicado. La lista corresponde a la búsqueda avanzada de «Consulta aplicada».' : this.generalQueryHint;
                if (hint && hint.textContent !== hintText) { hint.textContent = hintText; this.resizeHandler(); }
                const title = field => this.state.columns.find(column => column.field === field)?.title || field;
                if (criteria?.TipoConsulta === 'Avanzada') caption.textContent = 'Búsqueda avanzada · ' + (criteria.Filtros || []).map(filter => title(filter.Campo) + ' · ' + (filter.Operador === 'Rango' ? 'Entre' : filter.Operador) + ' · ' + (filter.Desde || '…') + (filter.Operador === 'Rango' ? ' — ' + (filter.Hasta || '…') : '')).join(' / ');
                else caption.textContent = criteria ? (criteria.CampoTexto ? title(criteria.CampoTexto) : 'Todos los campos') + ' · ' + ({ Exacto:'Es igual a', Prefijo:'Empieza por', Contiene:'Contiene' }[criteria.ModoTexto] || '') + ' · ' + criteria.Termino : '';
            }
            const count = root.document.getElementById('doc135_selection_count');
            if (count) count.textContent = selected + (selected === 1 ? ' seleccionado' : ' seleccionados');
            const selection = root.document.getElementById('doc135_selection');
            if (selection) selection.hidden = !selected;
            const results = root.document.getElementById('doc135_result_count');
            if (results) results.textContent = this.state.rows.length + ' documentos en esta página';
            set('Button_activa_elimina_registro_documento', busy || !selected);
            set('Button_active_update_index_bacth', busy || !selected);
            const table = root.document.getElementById('table_consulta_gabinete');
            if (table) table.setAttribute('aria-busy', String(busy));
        }
        render(state) {
            if (typeof this.$table.bootstrapTable !== 'function') throw new Error('No fue posible cargar la tabla de resultados. Recargue la página.');
            this.clear();
            const cabinet = state.cabinet, generation = state.generation;
            this.$table.on('check.bs.table.doc135 uncheck.bs.table.doc135 check-all.bs.table.doc135 uncheck-all.bs.table.doc135', () => this.updateControls());
            const columns = state.columns.map(metadata => {
                const column = Object.assign({}, metadata);
                column.sortable = metadata.data_sortable === true || metadata.sortable === true || String(metadata.sortable).toLowerCase() === 'true';
                column.escape = true;
                column.escapeTitle = true;
                if (metadata.field === 'operate') { column.formatter = root.operateFormattertablebootmig; column.events = root.operateEvents; column.escape = false; column.clickToSelect = false; }
                else {
                    delete column.formatter; delete column.events;
                    if (state.rows.some(row => ['date','datetime','timestamp'].includes(state.dates?.[String(row.ID)]?.[metadata.field]?.Tipo))) column.formatter = (_value, row) => api.formatDateValue(state.dates[String(row.ID)]?.[metadata.field]);
                }
                return column;
            });
            this.$table.bootstrapTable({ columns, data: state.rows, idField: 'ID', uniqueId: 'ID', pagination: false, search: false, showRefresh: false, clickToSelect: true, maintainMetaData: false, sidePagination: 'server', serverSort: true, sortName: state.criteria.Orden.Campo, sortOrder: state.criteria.Orden.Direccion.toLowerCase(), classes: 'table table-bordered', height: this.height(), cardView: this.mobile(),
                onSort: (field, direction) => {
                    if (state.cabinet !== cabinet || state.generation !== generation || !state.criteria || state.phase === 'loading' || state.actionInFlight) return;
                    this.run(Object.assign({}, state.criteria, { Orden: { Campo: field, Direccion: direction.toUpperCase() } }));
                }
            });
            this.syncSortFields();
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
