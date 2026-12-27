(function (root) {
    "use strict";
    function text(value) { return value == null ? "" : String(value).trim(); }
    function create(options) {
        options = options || {}; var api = options.api, pending = null, prepared = null, storage = options.storage || null;
        if (!storage && root.location) { try { storage = root.sessionStorage; } catch (_) {} }
        if (!api || typeof api.preflightImport !== "function" || typeof api.createImportIntent !== "function") { throw new Error("INTENT_CLIENT_DEPENDENCY_REQUIRED"); }
        function key(context) { return "docuarchi-import-reference-v1:" + text(root.location && root.location.pathname).toLowerCase() + ":" + Number(context && context.TaskId) + ":" + text(context && context.ProviderId) + ":" + text(context && context.Capability); }
        function reference(context) {
            try {
                var value = storage && JSON.parse(storage.getItem(key(context)) || "null");
                return value && /^[a-f0-9]{32}$/i.test(value.IntentId) && Number(value.TaskId) === Number(context.TaskId) && value.ProviderId === text(context.ProviderId) && value.Capability === text(context.Capability) ? value : null;
            } catch (_) { return null; }
        }
        function remember(context, response) {
            if (!storage || !response || !/^[a-f0-9]{32}$/i.test(text(response.IntentId))) { return; }
            try { storage.setItem(key(context), JSON.stringify({ IntentId: text(response.IntentId), TaskId: Number(context.TaskId), ProviderId: text(context.ProviderId), Capability: text(context.Capability) })); } catch (_) {}
        }
        function clearReference(context) { try { if (storage) { storage.removeItem(key(context)); } } catch (_) {} }
        function readPending(context) {
            var value = reference(context);
            if (!value) { return Promise.resolve(null); }
            if (typeof api.getImportIntent !== "function") { return Promise.reject(new Error("IMPORT_RESULT_REVIEW_REQUIRED")); }
            return Promise.resolve(api.getImportIntent(Object.assign({}, context, { IntentId: value.IntentId }))).then(function (response) {
                if (!response || response.Error) { throw (root.ImportarServicioWebApi || require("./importar-servicio-web-api.js")).errorFromResponse(response, "IMPORT_RESULT_REVIEW_REQUIRED"); }
                if (response.Status === "Completada" || response.Status === "Completado") { clearReference(context); }
                return response;
            });
        }
        function preflight(context, items) {
            prepared = null;
            return Promise.resolve(api.preflightImport(Object.assign({}, context || {}, { Items: items || [] }))).then(function (response) {
                if (!response || response.Error || response.Executable !== true || !text(response.ContextFingerprint) || !Array.isArray(response.Requirements) || !Array.isArray(response.EffectPlans)) { throw (root.ImportarServicioWebApi || (typeof require === "function" ? require("./importar-servicio-web-api.js") : null)).errorFromResponse(response, "PREFLIGHT_NOT_EXECUTABLE"); }
                prepared = { context: Object.assign({}, context || {}), items: (items || []).slice(0), response: response };
                return response;
            });
        }
        function confirm(extra) {
            if (pending) { return pending; }
            if (!prepared) { return Promise.reject(new Error("PREFLIGHT_REQUIRED")); }
            if (reference(prepared.context)) { return Promise.reject(new Error("IMPORT_RESULT_REVIEW_REQUIRED")); }
            var request = Object.assign({}, prepared.context, extra || {}, { Items: prepared.items, Requirements: prepared.response.Requirements, ContextFingerprint: prepared.response.ContextFingerprint });
            pending = Promise.resolve(api.createImportIntent(request)).then(function (response) {
                if (!response || response.Error) { var code = response && response.Error ? text(response.Error.Codigo) : "INTENT_RESPONSE_INVALID"; if (code === "PREFLIGHT_STALE") { prepared = null; } throw (root.ImportarServicioWebApi || (typeof require === "function" ? require("./importar-servicio-web-api.js") : null)).errorFromResponse(response, code); }
                remember(prepared.context, response);
                return response;
            }).finally(function () { pending = null; });
            return pending;
        }
        return { preflight: preflight, confirm: confirm, hasPrepared: function () { return !!prepared; }, pendingReference: reference, readPending: readPending, clearReference: clearReference };
    }
    var api = { create: create };
    root.ImportarServicioWebIntentClient = api;
    if (typeof module !== "undefined" && module.exports) { module.exports = api; }
}(typeof window !== "undefined" ? window : globalThis));
