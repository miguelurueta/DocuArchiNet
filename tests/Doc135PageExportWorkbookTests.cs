using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Xml.Linq;
using ExcelDataReader;

internal static class Doc135PageExportWorkbookTests
{
    private static int assertions;
    private static void Check(bool value,string message) { assertions++;if(!value)throw new Exception(message); }
    private static void Read(string file,int page)
    {
        using(var input=File.OpenRead(file))using(var zip=new ZipArchive(input,ZipArchiveMode.Read,true)) {
            Check(zip.GetEntry("xl/workbook.xml")!=null,"workbook part exists");
            var sheet=zip.GetEntry("xl/worksheets/sheet1.xml");Check(sheet!=null,"worksheet exists");
            using(var xml=sheet.Open()) {
                var document=XDocument.Load(xml);XNamespace ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
                Check(!document.Descendants(ns+"f").Any(),"values cannot become executable formulas");
            }
        }
        using(var input=File.OpenRead(file))using(var reader=ExcelReaderFactory.CreateOpenXmlReader(input)) {
            Check(reader.Name=="Página actual"&&reader.ResultsCount==1,"single current-page worksheet");
            Check(reader.FieldCount==6&&reader.Read(),"only six authorized visible columns");
            var headers=new[]{"Nombre","Código","Monto","Fecha","Activo","Vacío"};
            for(var i=0;i<headers.Length;i++)Check(reader.GetString(i)==headers[i],"header matches visible metadata");
            var names=page==1?new[]{"=1+1","O'BRIEN CONSTITUCIÓN 🙂"}:new[]{"=HYPERLINK(\"https://example.invalid\",\"x\")"};
            var codes=page==1?new[]{"000123","001234"}:new[]{"000003"};
            for(var row=0;row<names.Length;row++) {
                Check(reader.Read(),"expected current-page row");
                Check(reader.GetFieldType(0)==typeof(string)&&reader.GetString(0)==names[row],"literal formula or Unicode text preserved");
                Check(reader.GetFieldType(1)==typeof(string)&&reader.GetString(1)==codes[row],"leading zeros remain text");
                Check(reader.GetFieldType(2)==typeof(double)&&reader.GetDouble(2)==(page==1?(row==0?123.5:0):3),"numeric value remains numeric");
                Check(reader.GetString(3)==(page==1?(row==0?"2026-12-16":"2026-12-17"):"2026-12-18"),"date text retains its exact representation");
                Check(reader.GetBoolean(4)==(page==1&&row==0),"boolean remains boolean");
                Check(Convert.ToString(reader.GetValue(5))=="","null or absent values export as blank");
            }
            Check(!reader.Read()&&!reader.NextResult(),"no previous page or hidden rows appended");
        }
    }
    public static int Main(string[] files)
    {
        try {Check(files.Length==2,"two real browser downloads required");for(var i=0;i<files.Length;i++)Read(files[i],i+1);Console.WriteLine("DOC135_PAGE_XLSX_PASS assertions="+assertions);return 0;}
        catch(Exception error){Console.Error.WriteLine(error);return 1;}
    }
}
