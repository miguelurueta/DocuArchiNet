(function (root) {
    'use strict';
    const namespace = root.DocuArchiGabinete = root.DocuArchiGabinete || {};
    namespace.showDetail = function (state, row) {
        if (!state.owns(row)) return;
        const modal = root.document.getElementById('doc135_detail');
        const body = modal.querySelector('tbody');
        body.replaceChildren();
        state.columns.filter(column => column.viisble_sql === 1 && column.visible && column.field !== 'operate').forEach(column => {
            const tr = root.document.createElement('tr');
            const title = root.document.createElement('th');
            const value = root.document.createElement('td');
            title.textContent = column.title || column.field;
            value.textContent = row[column.field] == null ? '' : String(row[column.field]);
            tr.append(title, value);
            body.appendChild(tr);
        });
        modal.querySelector('[data-doc135-detail-title]').textContent = state.cabinet.name + ' — documento ' + row.ID;
        root.jQuery(modal).off('shown.bs.modal.doc135Dismiss').modal('show');
    };
}(typeof window !== 'undefined' ? window : globalThis));
