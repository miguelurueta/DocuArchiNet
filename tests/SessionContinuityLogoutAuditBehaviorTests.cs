// Test fixture source only. The runner installs a temporary local .ashx outside the repository.
using System;
using System.Linq;
using System.Reflection;
using System.Web;
using System.Web.Script.Serialization;
using System.Web.Security;
using System.Web.SessionState;
using P = GestionDocumental_Docuarchi.net;

public sealed class Doc137LogoutAuditFixture : IHttpHandler, IRequiresSessionState
{
    const string Marker = "DOC137_INVALID_AUDIT_ID";
    const string Sentinel = "DOC137_LOGOUT_SENTINEL";
    public bool IsReusable { get { return false; } }

    public void ProcessRequest(HttpContext context)
    {
        context.Response.ContentType = "application/json";
        context.Response.Cache.SetNoStore();
        if (!context.Request.IsLocal || context.Request.Url.Port != 8140 ||
            context.Request.ApplicationPath != "/GestionDocumental-Docuarchi.net" ||
            context.Request.HttpMethod != "GET" || context.Request.IsAuthenticated)
        {
            context.Response.StatusCode = 404;
            return;
        }
        try
        {
            string operation = context.Request.QueryString["operation"];
            if (operation == "probe")
            {
                Write(context, new { operation, sentinelPresent = context.Session[Sentinel] != null,
                    identityValue = Convert.ToInt64(context.Session["Id_Usuario_Workflow"]),
                    authenticated = context.Request.IsAuthenticated });
                return;
            }
            if (operation != "audit" && operation != "asmx")
            {
                context.Response.StatusCode = 400;
                Write(context, new { code = "FIXTURE_OPERATION_REQUIRED" });
                return;
            }
            context.Session[Sentinel] = "disposable-anonymous-fixture";
            context.Session["Id_Usuario_Workflow"] = 1;
            context.Session["TIPOMODULO"] = "WORKFLOW DOCUMENTAL";
            context.Session["id_registro_sesion_log_wf"] = Marker;
            bool auditConversionRejected = false;
            bool statePreservedBeforeLogout = false;
            string returned = null;
            if (operation == "audit")
            {
                // update_log_sesion_usuario_workflow takes Integer. This marker must fail
                // argument conversion before its method body/SQL can execute.
                string auditResult = new P.ClassGestorSesion().Cerrar_sesion_aplicacion_web();
                auditConversionRejected = auditResult != "YES" &&
                    auditResult.IndexOf(Marker, StringComparison.Ordinal) >= 0;
                statePreservedBeforeLogout = context.Session[Sentinel] != null;
                if (!auditConversionRejected || !statePreservedBeforeLogout)
                    throw new InvalidOperationException("AUDIT_PRECONDITION_FAILED");
                MethodInfo logout = typeof(P.WebFormInicioDocuarchiGestion).GetMethod(
                    "ImageButtonSesion_Click", BindingFlags.Instance | BindingFlags.NonPublic);
                if (logout == null) throw new InvalidOperationException("LOGOUT_ENTRY_NOT_FOUND");
                logout.Invoke(new P.WebFormInicioDocuarchiGestion(),
                    new object[] { null, new System.Web.UI.ImageClickEventArgs(0, 0) });
            }
            else
            {
                returned = Convert.ToString(new P.WebServiceInicioGestor().web_service_sesion_end(""));
            }
            bool expiredCookie = false;
            string name = FormsAuthentication.FormsCookieName;
            if (context.Response.Cookies.AllKeys.Contains(name))
            {
                HttpCookie cookie = context.Response.Cookies[name];
                expiredCookie = cookie.Expires != DateTime.MinValue &&
                    cookie.Expires.ToUniversalTime() < DateTime.UtcNow;
            }
            FieldInfo field = typeof(HttpSessionState).GetField("_container",
                BindingFlags.Instance | BindingFlags.NonPublic);
            object container = field == null ? null : field.GetValue(context.Session);
            PropertyInfo abandoned = container == null ? null : container.GetType().GetProperty("IsAbandoned");
            bool sessionAbandoned = abandoned != null && (bool)abandoned.GetValue(container, null);
            Write(context, new { operation, auditConversionRejected, statePreservedBeforeLogout,
                sessionCleared = context.Session.Count == 0, sessionAbandoned,
                formsCookieDeletionEmitted = expiredCookie, returned,
                authenticatedFixture = false });
        }
        catch (Exception)
        {
            context.Response.StatusCode = 500;
            Write(context, new { code = "DOC137_FIXTURE_FAILED" });
        }
    }
    static void Write(HttpContext context, object value)
    {
        context.Response.Write(new JavaScriptSerializer().Serialize(value));
    }
}
