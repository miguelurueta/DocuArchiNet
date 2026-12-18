<%@ Application Language="C#" %>
<script runat="server">
void Application_PreRequestHandlerExecute(object sender, EventArgs e) {
 Context.Response.Headers["X-Lab-Start"] = DateTime.UtcNow.Ticks.ToString();
 Context.Response.Headers["X-Lab-ReadOnly"] = Context.Session == null ? "none" : Context.Session.IsReadOnly.ToString();
}
void Application_PostRequestHandlerExecute(object sender, EventArgs e) {
 Context.Response.Headers["X-Lab-End"] = DateTime.UtcNow.Ticks.ToString();
}
</script>
