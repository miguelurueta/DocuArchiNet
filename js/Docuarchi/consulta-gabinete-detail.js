(function (root) {
    'use strict';
    const namespace = root.DocuArchiGabinete = root.DocuArchiGabinete || {};
    const bindings = new WeakMap();
    namespace.showDetail = function (state, row, trigger) {
        if (!state.owns(row)) return;
        const modal = root.document.getElementById('doc135_detail');
        const $modal = root.jQuery(modal);
        let binding = bindings.get(modal);
        if (!binding) {
            binding = {};
            bindings.set(modal, binding);
            $modal.on('shown.bs.modal.doc135Detail', () => {
                if (!binding.state.owns(binding.row)) { $modal.modal('hide'); return; }
                modal.querySelector('[data-dismiss="modal"]')?.focus();
            }).on('hidden.bs.modal.doc135Detail', () => {
                const parent = root.document.getElementById('consulta_gabinete');
                if (!parent?.classList.contains('show')) return;
                const other = Array.from(root.document.querySelectorAll('.modal.show')).some(element => element !== parent && element !== modal);
                if (other) return;
                root.document.body.classList.add('modal-open');
                const owner = root.jQuery(parent).data('bs.modal');
                if (owner && typeof owner._enforceFocus === 'function') owner._enforceFocus();
                const target = binding.trigger;
                if (binding.state.owns(binding.row) && target?.isConnected && !target.disabled && target.getClientRects().length) target.focus();
            });
            modal.addEventListener('keydown', event => {
                if (event.key === 'Escape') event.stopPropagation();
                if (event.key !== 'Tab') return;
                const stops = Array.from(modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]')).filter(element => element.tabIndex >= 0 && element.getClientRects().length);
                if (!stops.length) { event.preventDefault(); modal.focus(); return; }
                const first = stops[0], last = stops[stops.length - 1], active = root.document.activeElement;
                if (event.shiftKey && (active === first || active === modal || !modal.contains(active))) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && (active === last || active === modal || !modal.contains(active))) { event.preventDefault(); first.focus(); }
            });
        }
        binding.state = state;
        binding.row = row;
        binding.trigger = trigger || root.document.activeElement;
        const body = modal.querySelector('tbody');
        body.replaceChildren();
        state.columns.filter(column => column.viisble_sql === 1 && column.visible && column.field !== 'operate').forEach(column => {
            const tr = root.document.createElement('tr');
            const title = root.document.createElement('th');
            const value = root.document.createElement('td');
            title.scope = 'row';
            title.textContent = column.title || column.field;
            const date = state.dates?.[String(row.ID)]?.[column.field];
            value.textContent = date ? namespace.formatDateValue(date) : row[column.field] == null || row[column.field] === '' ? 'Sin dato' : String(row[column.field]);
            tr.append(title, value);
            body.appendChild(tr);
        });
        modal.querySelector('[data-doc135-detail-title]').textContent = state.cabinet.name + ' — documento ' + row.ID;
        $modal.off('shown.bs.modal.doc135Dismiss').modal({ backdrop: false, show: true });
    };
}(typeof window !== 'undefined' ? window : globalThis));
