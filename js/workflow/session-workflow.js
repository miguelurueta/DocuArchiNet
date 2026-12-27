(function (root, factory) {
    "use strict";
    var exported = factory();
    if (typeof module !== "undefined" && module.exports) { module.exports = exported; }
    if (!root || !root.document || root.DocuarchiSession) { return; }
    var script = root.document.querySelector("script[data-docuarchi-session]");
    var settings = script ? { refreshUrl: script.getAttribute("data-refresh-url"), loginUrl: script.getAttribute("data-login-url"), appRoot: script.getAttribute("data-app-root") } : {};
    root.DocuarchiSession = exported.create(root, settings);
    root.mostrarErrorWorkflow = function (error) {
        if (!root.DocuarchiSession.notify(error)) {
            root.alert(typeof error === "string" ? error : "No fue posible completar la operación. Revise su conexión o los permisos de la acción.");
        }
    };
    if (root.document.readyState === "loading") { root.document.addEventListener("DOMContentLoaded", function () { root.DocuarchiSession.start(); }); }
    else { root.DocuarchiSession.start(); }
}(typeof window !== "undefined" ? window : null, function () {
    "use strict";
    function detail(error) {
        if (!error) { return {}; }
        var value = error.d === undefined ? error : error.d;
        if (typeof value === "string") { try { value = JSON.parse(value); } catch (_) { return {}; } }
        return value && value.Error ? value.Error : value || {};
    }
    function isSessionError(error) {
        var status = Number(error && (error.status || error.httpStatusCode || error.statusCode));
        if (status === 403) { return false; }
        var value = detail(error), code = value.Codigo || value.code;
        return status === 401 || code === "SESSION_AUTHENTICATION_REQUIRED";
    }
    function create(w, options) {
        options = options || {};
        var refreshUrl = options.refreshUrl || "../workflow/refresh_session.ashx", loginUrl = options.loginUrl || "../gestor.aspx";
        var interval = options.interval || 60000, retry = options.retry || 15000, timeout = options.timeout || 15000;
        var app = new w.URL(options.appRoot || "../", w.location.href), timer = null, inFlight = null, phase = "idle";
        var suspended = false, started = false, ended = false, lastCheck = -Infinity, snapshot = null, channel = null, boundManager = null;
        var now = options.now || function () { return Date.now(); };
        function ancestor() {
            try {
                var parent = w.parent;
                while (parent && parent !== w) {
                    if (parent.DocuarchiSession) { return parent.DocuarchiSession; }
                    if (parent === parent.parent) { break; }
                    parent = parent.parent;
                }
            } catch (_) { /* Public/cross-origin hosts do not grant access. */ }
            return null;
        }
        function ownsRenewal() { return w.parent === w && options.role !== "delegate"; }
        function stopTimer() { if (timer !== null) { w.clearTimeout(timer); timer = null; } }
        function schedule(delay) {
            stopTimer();
            if (!ended && !suspended && ownsRenewal()) { timer = w.setTimeout(function () { timer = null; check(); }, delay); }
        }
        function showExpired() {
            var jq = w.jQuery, popup = w.document.getElementById("modal_alert_sesion_time_out");
            if (popup && jq && jq.fn && jq.fn.modal) {
                var title = w.document.getElementById("title_lert_sesion_time_out");
                if (title) { title.textContent = "Su sesión ha caducado o fue cerrada. Inicie sesión nuevamente para continuar."; }
                jq(popup).modal({ backdrop: "static", keyboard: false }); return;
            }
            if (w.document.getElementById("doc137-session-notice")) { return; }
            var overlay = w.document.createElement("div"), box = w.document.createElement("div"), message = w.document.createElement("p"), button = w.document.createElement("button");
            overlay.id = "doc137-session-notice"; overlay.setAttribute("role", "alertdialog"); overlay.setAttribute("aria-modal", "true"); overlay.setAttribute("aria-labelledby", "doc137-session-message");
            overlay.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px";
            box.style.cssText = "background:white;color:#222;padding:24px;border-radius:8px;max-width:480px;width:100%;box-sizing:border-box";
            message.id = "doc137-session-message"; message.textContent = "Su sesión ha caducado o fue cerrada. Inicie sesión nuevamente. Una operación ya iniciada debe consultarse antes de repetirla.";
            button.type = "button"; button.textContent = "Volver a iniciar sesión";
            button.addEventListener("click", function () { w.location.replace(new w.URL(loginUrl, w.location.href).href); });
            overlay.addEventListener("keydown", function (e) { if (e.key === "Tab") { e.preventDefault(); button.focus(); } });
            box.appendChild(message); box.appendChild(button); overlay.appendChild(box); w.document.body.appendChild(overlay); button.focus();
        }
        function expire() { if (ended) { return; } ended = true; phase = "expired"; stopTimer(); showExpired(); }
        function notify(error) {
            var owner = ancestor(); if (owner) { return owner.notify(error); }
            var value = detail(error);
            if ((value.Codigo || value.code) === "GAB_QUERY_SESSION_EXPIRED" && !isSessionError(error)) {
                // This legacy code also means missing Docuarchi identity/group.
                // Verify general authentication before closing the whole application.
                check(true); return false;
            }
            if (!isSessionError(error)) { return false; }
            expire(); return true;
        }
        function loginRedirect(response) {
            if (!response || !response.redirected || !response.url) { return false; }
            try { var actual = new w.URL(response.url, w.location.href), expected = new w.URL(loginUrl, w.location.href); return actual.origin === expected.origin && actual.pathname.toLowerCase() === expected.pathname.toLowerCase(); }
            catch (_) { return false; }
        }
        function request() {
            if (options.request) { return options.request(refreshUrl); }
            var controller = new w.AbortController(), deadline = w.setTimeout(function () { controller.abort(); }, timeout);
            return w.fetch(refreshUrl, { method: "GET", credentials: "same-origin", cache: "no-store", signal: controller.signal }).then(function (r) {
                return r.json().catch(function () { return null; }).then(function (data) { return { status: r.status, data: data, redirected: r.redirected, url: r.url }; });
            }).finally(function () { w.clearTimeout(deadline); });
        }
        function check(force) {
            var owner = ancestor(); if (owner) { return owner.check(force); }
            if (ended || suspended || !ownsRenewal()) { return Promise.resolve(snapshot); }
            if (inFlight) { return inFlight; }
            if (force !== true && now() - lastCheck < 1000) {
                if (timer === null) { schedule(Math.max(1000, (phase === "unavailable" ? retry : interval) - (now() - lastCheck))); }
                return Promise.resolve(snapshot);
            }
            stopTimer(); phase = "checking";
            inFlight = Promise.resolve().then(request).then(function (response) {
                snapshot = response;
                if (ended) { return response; }
                if (response.status === 401 || loginRedirect(response)) { expire(); }
                else if (response.status === 200 && response.data && response.data.active === true) { phase = "active"; }
                else { phase = "unavailable"; }
                return response;
            }).catch(function () { if (!ended) { phase = "unavailable"; } return null; }).finally(function () {
                inFlight = null; lastCheck = now(); schedule(phase === "unavailable" ? retry : interval);
            });
            return inFlight;
        }
        function sameApplication(url) {
            try { var value = new w.URL(url, w.location.href); return value.origin === app.origin && value.pathname.indexOf(app.pathname) === 0; }
            catch (_) { return false; }
        }
        function bindAjax() {
            if (!w.jQuery) { return; }
            w.jQuery(w.document).off(".doc137Session").on("ajaxError.doc137Session", function (_event, xhr, settings) {
                if (sameApplication(settings && settings.url || w.location.href)) { notify(xhr); }
            }).on("ajaxSuccess.doc137Session", function (_event, _xhr, settings, data) {
                if (sameApplication(settings && settings.url || w.location.href)) { notify(data); }
            });
        }
        function bindPostback() {
            if (!w.Sys || !w.Sys.WebForms || !w.Sys.WebForms.PageRequestManager) { return; }
            var manager = w.Sys.WebForms.PageRequestManager.getInstance(); if (!manager || manager === boundManager) { return; }
            boundManager = manager;
            manager.add_endRequest(function (_sender, args) { var error = args.get_error(); if (isSessionError(error)) { args.set_errorHandled(true); notify(error); } });
        }
        function start() {
            if (ended) { return; }
            suspended = false;
            if (!started) {
                started = true; bindAjax(); bindPostback();
                if (w.Sys && w.Sys.Application && w.Sys.Application.add_load) { w.Sys.Application.add_load(bindPostback); }
                if (ownsRenewal() && w.BroadcastChannel) {
                    channel = new w.BroadcastChannel("docuarchi-session-logout:" + app.origin + app.pathname);
                    channel.onmessage = function (event) { if (event.data && event.data.type === "logout" && event.data.version === 1) { expire(); } };
                }
            }
            if (ownsRenewal() && !inFlight && timer === null) { schedule(0); }
        }
        function announceLogout() {
            var owner = ancestor(); if (owner) { owner.announceLogout(); return; }
            if (channel) { channel.postMessage({ type: "logout", version: 1 }); }
            expire();
        }
        w.addEventListener("pagehide", function () { suspended = true; stopTimer(); });
        w.addEventListener("pageshow", function () { if (started) { start(); } });
        w.addEventListener("focus", function () { if (started && !suspended && ownsRenewal()) { check(); } });
        w.addEventListener("online", function () { if (started && !suspended && ownsRenewal()) { check(); } });
        w.addEventListener("load", bindPostback);
        w.document.addEventListener("visibilitychange", function () { if (w.document.visibilityState === "visible" && started && !suspended && ownsRenewal()) { check(); } });
        return { start: start, check: check, notify: notify, announceLogout: announceLogout, ownsRenewal: ownsRenewal, isSessionError: isSessionError,
            state: function () { return { phase: phase, owner: ownsRenewal(), pending: !!inFlight }; } };
    }
    return { create: create, isSessionError: isSessionError };
}));
