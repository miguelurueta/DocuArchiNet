(function (root) {
    "use strict";

    var baseUrl = "../webservice/WebServiceImportarServicioWebModern.asmx/";
    var operations = [
        "ResolveCapabilities", "QueryItems", "GetPreview", "PreflightImport",
        "CreateImportIntent", "ExecuteImportIntent", "GetImportIntent", "ReconcileImportIntent"
    ];

    function isObject(value) {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }

    function unwrapAsmx(raw) {
        var value;
        if (!isObject(raw) || !Object.prototype.hasOwnProperty.call(raw, "d")) {
            throw new Error("IMPORT_RESPONSE_INVALID");
        }
        value = raw.d;
        if (typeof value === "string") {
            try { value = JSON.parse(value); } catch (error) { throw new Error("IMPORT_RESPONSE_INVALID"); }
        }
        if (!isObject(value)) {
            throw new Error("IMPORT_RESPONSE_INVALID");
        }
        return value;
    }

    function errorFromResponse(response, fallback) {
        var detail = response && response.Error || {}, error = new Error(detail.Codigo || fallback || "IMPORT_EXECUTION_RESPONSE_INVALID");
        ["Codigo", "MensajeVisible", "Significado", "ReferenciaTrazabilidad", "EsReintentable"].forEach(function (key) { error[key] = detail[key]; });
        ["IntentId", "VersionToken", "OperationId", "CorrelationId", "Status"].forEach(function (key) { error[key] = response && response[key]; });
        return error;
    }

    function describeError(error) {
        error = error || {};
        var code = error.Codigo || (/^[A-Z][A-Z0-9_]{2,80}$/.test(error.message || "") ? error.message : "IMPORT_UNAVAILABLE");
        var parts = [code, error.MensajeVisible || "No fue posible confirmar el resultado de la importación."];
        if (error.Significado) { parts.push(error.Significado); }
        var reference = error.ReferenciaTrazabilidad || error.CorrelationId || error.OperationId;
        if (reference) { parts.push("Referencia: " + reference); }
        if (error.IntentId) { parts.push("Intención: " + error.IntentId); }
        return parts.join(". ");
    }

    function defaultTransport(url, options) {
        if (!root || typeof root.fetch !== "function") {
            return Promise.reject(new Error("IMPORT_TRANSPORT_UNAVAILABLE"));
        }
        return root.fetch(url, options);
    }

    function notifySession(error) {
        try {
            var host = root;
            while (host) {
                if (host.DocuarchiSession) { host.DocuarchiSession.notify(error); return; }
                if (!host.parent || host === host.parent) { return; }
                host = host.parent;
            }
        } catch (_) { /* A foreign host cannot supply authentication. */ }
    }

    function create(options) {
        options = options || {};
        var transport = options.transport || defaultTransport;
        var endpoint = options.baseUrl || baseUrl;
        var client = {};

        function invoke(operation, request) {
            if (operations.indexOf(operation) < 0) {
                return Promise.reject(new Error("IMPORT_OPERATION_NOT_SUPPORTED"));
            }
            return Promise.resolve(transport(endpoint + operation, {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json; charset=utf-8" },
                body: JSON.stringify({ request: request || {} })
            })).then(function (response) {
                if (!response || typeof response.json !== "function") {
                    throw new Error("IMPORT_TRANSPORT_FAILED");
                }
                return response.json().catch(function () { return null; }).then(function (raw) {
                    if (response.status === 401) {
                        var dto;
                        try { dto = unwrapAsmx(raw); } catch (_) { dto = null; }
                        var error = errorFromResponse(dto, "SESSION_AUTHENTICATION_REQUIRED");
                        error.status = 401;
                        error.Codigo = "SESSION_AUTHENTICATION_REQUIRED";
                        error.MensajeVisible = error.MensajeVisible || "Su sesión ha terminado. Inicie sesión nuevamente para continuar.";
                        error.IntentId = error.IntentId || (request && request.IntentId);
                        error.CorrelationId = error.CorrelationId || (request && request.CorrelationId);
                        notifySession(error); throw error;
                    }
                    if (response.ok === false) {
                        var failure;
                        try { failure = errorFromResponse(unwrapAsmx(raw), "IMPORT_TRANSPORT_FAILED"); }
                        catch (_) { failure = new Error("IMPORT_TRANSPORT_FAILED"); }
                        failure.status = response.status; throw failure;
                    }
                    if (response.redirected && root && root.location && response.url) {
                        var destination = new URL(response.url, root.location.href), endpointUrl = new URL(endpoint, root.location.href);
                        var appPath = endpointUrl.pathname.replace(/\/webservice\/.*$/i, "/");
                        if (destination.origin === endpointUrl.origin && destination.pathname.toLowerCase() === (appPath + "gestor.aspx").toLowerCase()) {
                            var login = errorFromResponse(null, "SESSION_AUTHENTICATION_REQUIRED"); login.status = 401;
                            login.MensajeVisible = "Su sesión ha terminado. Inicie sesión nuevamente para continuar.";
                            login.IntentId = request && request.IntentId; login.CorrelationId = request && request.CorrelationId;
                            notifySession(login); throw login;
                        }
                    }
                    var value = unwrapAsmx(raw);
                    notifySession(value);
                    return value;
                });
            });
        }

        operations.forEach(function (operation) {
            var method = operation.charAt(0).toLowerCase() + operation.slice(1);
            client[method] = function (request) { return invoke(operation, request); };
        });
        client.invoke = invoke;
        return client;
    }

    var api = { create: create, unwrapAsmx: unwrapAsmx, errorFromResponse: errorFromResponse, describeError: describeError, operations: operations.slice(0) };
    root.ImportarServicioWebApi = api;
    if (typeof module !== "undefined" && module.exports) { module.exports = api; }
}(typeof window !== "undefined" ? window : globalThis));
