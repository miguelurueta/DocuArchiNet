using System;
using System.Data;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Web;
using System.Web.Hosting;
using System.Web.SessionState;
using System.Web.UI;
using System.Web.UI.HtmlControls;
using System.Web.UI.WebControls;

// Compila el método de listado extraído del fuente actual y la página de descarga
// completa. Solo conexión SQL, diseñador y utilidades visuales se sustituyen.
internal static class ImportacionCarpetasNombreListadoConsumerTests {
    static void Check(bool ok,string message){if(!ok)throw new Exception(message);}
    public static int Main(){try{Listado();Descarga();Console.WriteLine("DOC132 real list binding and download handler: passed; synthetic SQL/HTTP, no IIS");return 0;}catch(Exception e){Console.Error.WriteLine(e);return 1;}}
    static HttpContext Context(){
        var context=new HttpContext(new HttpRequest("","http://localhost/fixture.aspx",""),new HttpResponse(new StringWriter()));
        SessionStateUtility.AddHttpSessionStateToContext(context,new HttpSessionStateContainer("synthetic",new SessionStateItemCollection(),new HttpStaticObjectsCollection(),10,true,HttpCookieMode.UseCookies,SessionStateMode.InProc,false));HttpContext.Current=context;return context;
    }
    static void Listado(){
        Context();var data=new DataTable();foreach(var column in new[]{"ID_REGISTRO_PRODUCION_DOCUMENTAL","ESTADO_FIRMA_DIGITAL","ID_DOCUMENTO_DOCUARCHI_ALMACEN","RADICADO_DOCUMENTO","NOMBRE","FECHA","TIPODOCUMENTAL","GABINETE","EXPEDIENTE","FORMATO"})data.Columns.Add(column,typeof(string));
        data.Rows.Add("100","0","90","","FACTURA-CLIENTE","2026-12-02","Factura","gab_fixture","EXPEDIENTE",".PDF");conect.Dbase_Conction_Mysql_RA.Data=data;
        var page=new Page();var grid=new GridView{ID="data_grid",AutoGenerateColumns=true};grid.Columns.Add(new TemplateField());page.Controls.Add(grid);
        foreach(var id in new[]{"UpdateGeneral_documentos","UpdatePanel_label_resultado","UpdatePanel_botones_unidad"})page.Controls.Add(new UpdatePanel{ID=id,UpdateMode=UpdatePanelUpdateMode.Conditional});
        page.Controls.Add(new Label{ID="titulo_label_grid"});page.Controls.Add(new HtmlInputHidden{ID="hdnEmailID"});page.Controls.Add(new HtmlInputHidden{ID="Hidden_nureg"});
        var service=new Doc132ListadoReal();string columnName="NOMBRE",order="ASC";var result=service.Lista_documentos_relacionados_expediente_producion(60,ref page,1,"",ref columnName,ref order);
        Check(result=="YES","Real list boundary failed: "+result);Check(grid.Rows.Count==1&&grid.Rows[0].Cells[5].Text=="FACTURA-CLIENTE","List caption was altered or required extension");
        Check(grid.Rows[0].Attributes["id"]=="100"&&grid.Rows[0].Cells[3].Text=="90"&&grid.Rows[0].Cells[10].Text==".PDF","List selection IDs/format changed");
        var links=grid.Rows[0].Cells[0].Controls.Cast<Control>().SelectMany(c=>c.Controls.Cast<Control>()).OfType<HtmlGenericControl>().Where(c=>c.TagName=="a").ToArray();
        Check(links.Any(c=>c.Attributes["onclick"].Contains("'vis'"))&&links.Any(c=>c.Attributes["onclick"].Contains("'dow'"))&&links.All(c=>c.Attributes["idd"]=="100"),"List actions use caption as identity");
        Check(conect.Dbase_Conction_Mysql_RA.LastSql.Contains("SEGUNDO_NOMBRE_DOCUMENTO as NOMBRE")&&conect.Dbase_Conction_Mysql_RA.LastSql.Contains("EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=60"),"Real list query contract changed");
        data.Rows[0]["NOMBRE"]="<b>FACTURA</b>";result=service.Lista_documentos_relacionados_expediente_producion(60,ref page,2,"",ref columnName,ref order);Check(result=="YES"&&grid.Rows[0].Cells[5].Text=="&lt;b&gt;FACTURA&lt;/b&gt;","List caption is not escaped");HttpContext.Current=null;
    }
    static void Descarga(){
        var dir=Path.Combine(Path.GetTempPath(),"doc132-download-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(dir);var path=Path.Combine(dir,"original.pdf");var bytes=new byte[]{37,80,68,70,45,49,46,52};File.WriteAllBytes(path,bytes);
        try{
            var worker=new DownloadWorker(dir);var context=new HttpContext(worker);HttpContext.Current=context;var page=new WebFormDaDescarga();page.Hidden_ruta_archivo.Value=path;
            typeof(Page).GetMethod("SetIntrinsics",BindingFlags.NonPublic|BindingFlags.Instance,null,new[]{typeof(HttpContext)},null).Invoke(page,new object[]{context});
            typeof(WebFormDaDescarga).GetMethod("Button_descarga_Click",BindingFlags.NonPublic|BindingFlags.Instance).Invoke(page,new object[]{null,EventArgs.Empty});
            context.Response.Flush();
            Check(worker.Disposition=="attachment; filename=original.pdf","Download header missing/changed: "+worker.Disposition+"; bytes="+worker.Body.Length);
            Check(worker.Body.ToArray().SequenceEqual(bytes),"Download did not return original bytes");
            Check(File.ReadAllBytes(path).SequenceEqual(bytes),"Download modified original bytes");
        }finally{HttpContext.Current=null;Directory.Delete(dir,true);}
    }
    sealed class DownloadWorker:SimpleWorkerRequest {
        public string Disposition;public MemoryStream Body=new MemoryStream();
        public DownloadWorker(string dir):base("/",dir+Path.DirectorySeparatorChar,"fixture.aspx","",new StringWriter()){}
        public override void SendKnownResponseHeader(int index,string value){if(GetKnownResponseHeaderName(index).Equals("Content-Disposition",StringComparison.OrdinalIgnoreCase))Disposition=value;}
        public override void SendUnknownResponseHeader(string name,string value){if(name.Equals("Content-Disposition",StringComparison.OrdinalIgnoreCase))Disposition=value;}
        public override void SendResponseFromMemory(byte[] bytes,int length){Body.Write(bytes,0,length);}
        public override void SendResponseFromFile(string filename,long offset,long length){var bytes=File.ReadAllBytes(filename);Body.Write(bytes,(int)offset,(int)length);}
        public override void SendResponseFromFile(IntPtr handle,long offset,long length){using(var stream=new FileStream(new Microsoft.Win32.SafeHandles.SafeFileHandle(handle,false),FileAccess.Read)){stream.Position=offset;var bytes=new byte[length];var count=stream.Read(bytes,0,bytes.Length);Body.Write(bytes,0,count);}}
    }
}
