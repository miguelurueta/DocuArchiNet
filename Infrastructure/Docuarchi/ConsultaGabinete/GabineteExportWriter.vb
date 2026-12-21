Imports System.Collections.Generic
Imports System.Globalization
Imports System.IO
Imports System.IO.Compression
Imports System.Linq
Imports System.Text
Imports System.Xml

' Writes one worksheet at a time without keeping document rows in memory.
Public NotInheritable Class GabineteExportWriter
    Implements IDisposable
    Private Const MainNs As String = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    Private ReadOnly archive As ZipArchive
    Private ReadOnly headers As String()
    Private ReadOnly fields As String()
    Private sheet As XmlWriter
    Private sheetNumber As Integer
    Private rowNumber As Integer
    Private disposed As Boolean
    Private failed As Boolean
    Private totalRows As Long
    Public ReadOnly Property RowCount As Long
        Get
            Return totalRows
        End Get
    End Property

    Public Sub New(output As Stream, columns As IEnumerable(Of class_campos_table_bostra_table))
        Dim selected = columns.Where(Function(c) c.visible AndAlso c.viisble_sql = 1).ToArray()
        If selected.Length = 0 OrElse selected.Length > 1024 Then Throw New GabineteQueryException("GAB_EXPORT_LIMIT")
        fields = selected.Select(Function(c) c.field).ToArray()
        headers = selected.Select(Function(c) If(String.IsNullOrEmpty(c.title), c.field, c.title)).ToArray()
        archive = New ZipArchive(output, ZipArchiveMode.Create, True)
        OpenSheet()
    End Sub

    Private Function XmlEntry(name As String) As XmlWriter
        Return XmlWriter.Create(archive.CreateEntry(name, CompressionLevel.Fastest).Open(), New XmlWriterSettings With {.Encoding = New UTF8Encoding(False), .CloseOutput = True, .CheckCharacters = True})
    End Function

    Private Sub OpenSheet()
        sheetNumber += 1
        rowNumber = 1
        sheet = XmlEntry("xl/worksheets/sheet" & sheetNumber & ".xml")
        sheet.WriteStartElement("worksheet", MainNs)
        sheet.WriteStartElement("sheetData", MainNs)
        sheet.WriteStartElement("row", MainNs)
        sheet.WriteAttributeString("r", "1")
        For index = 0 To headers.Length - 1
            WriteCell(index, headers(index))
        Next
        sheet.WriteEndElement()
    End Sub

    Private Sub CloseSheet()
        sheet.WriteEndElement()
        sheet.WriteEndElement()
        sheet.Dispose()
    End Sub

    Public Sub WriteRow(row As Dictionary(Of String, Object))
        Try
            WriteRowCore(row)
        Catch
            failed = True
            Throw
        End Try
    End Sub

    Private Sub WriteRowCore(row As Dictionary(Of String, Object))
        If disposed Then Throw New ObjectDisposedException(NameOf(GabineteExportWriter))
        If rowNumber >= 1048576 Then
            CloseSheet()
            OpenSheet()
        End If
        rowNumber += 1
        sheet.WriteStartElement("row", MainNs)
        sheet.WriteAttributeString("r", rowNumber.ToString(CultureInfo.InvariantCulture))
        For index = 0 To fields.Length - 1
            Dim value As Object = Nothing
            row.TryGetValue(fields(index), value)
            WriteCell(index, value)
        Next
        sheet.WriteEndElement()
        totalRows += 1
    End Sub

    Private Sub WriteCell(index As Integer, value As Object)
        Dim column = index + 1
        Dim letters As String = ""
        While column > 0
            column -= 1
            letters = ChrW(65 + column Mod 26) & letters
            column = column \ 26
        End While
        sheet.WriteStartElement("c", MainNs)
        sheet.WriteAttributeString("r", letters & rowNumber)
        If value IsNot Nothing AndAlso value IsNot DBNull.Value Then
            If TypeOf value Is DateTime AndAlso DirectCast(value, DateTime).Year >= 1900 Then
                Dim dateValue = DirectCast(value, DateTime)
                Dim serial = dateValue.ToOADate()
                ' Excel's 1900 calendar starts one day after OLE until its fictitious leap day.
                If dateValue < New DateTime(1900, 3, 1) Then serial -= 1
                sheet.WriteAttributeString("s", "1")
                sheet.WriteElementString("v", MainNs, serial.ToString("R", CultureInfo.InvariantCulture))
            ElseIf TypeOf value Is Boolean Then
                sheet.WriteAttributeString("t", "b")
                sheet.WriteElementString("v", MainNs, If(CBool(value), "1", "0"))
            Else
                Dim text = If(TypeOf value Is DateTime, Convert.ToDateTime(value).ToString("yyyy-MM-ddTHH:mm:ss", CultureInfo.InvariantCulture), Convert.ToString(value, CultureInfo.InvariantCulture))
                Dim numeric = TypeOf value Is Byte OrElse TypeOf value Is SByte OrElse TypeOf value Is Short OrElse TypeOf value Is UShort OrElse TypeOf value Is Integer OrElse TypeOf value Is UInteger OrElse TypeOf value Is Long OrElse TypeOf value Is ULong OrElse TypeOf value Is Decimal OrElse TypeOf value Is Single OrElse TypeOf value Is Double
                Dim precise = text.Replace("-", "").Replace(".", "").TrimStart("0"c).Length <= 15 AndAlso text <> "NaN" AndAlso text <> "Infinity" AndAlso text <> "-Infinity"
                If numeric AndAlso precise Then
                    sheet.WriteElementString("v", MainNs, text)
                Else
                    If text.Length > 32767 Then Throw New GabineteQueryException("GAB_EXPORT_LIMIT")
                    sheet.WriteAttributeString("t", "inlineStr")
                    sheet.WriteStartElement("is", MainNs)
                    sheet.WriteStartElement("t", MainNs)
                    sheet.WriteAttributeString("xml", "space", "http://www.w3.org/XML/1998/namespace", "preserve")
                    sheet.WriteString(text)
                    sheet.WriteEndElement()
                    sheet.WriteEndElement()
                End If
            End If
        End If
        sheet.WriteEndElement()
    End Sub

    Private Sub WriteTextEntry(name As String, text As String)
        Using writer As New StreamWriter(archive.CreateEntry(name).Open(), New UTF8Encoding(False))
            writer.Write(text)
        End Using
    End Sub

    Public Sub Dispose() Implements IDisposable.Dispose
        If disposed Then Return
        disposed = True
        Try
            If failed Then
                Try
                    sheet.Dispose()
                Catch
                    ' The incomplete workbook is never offered for download.
                End Try
                Return
            End If
            CloseSheet()
            WriteTextEntry("_rels/.rels", "<Relationships xmlns=""http://schemas.openxmlformats.org/package/2006/relationships""><Relationship Id=""workbook"" Type=""http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument"" Target=""xl/workbook.xml""/></Relationships>")
            WriteTextEntry("xl/styles.xml", "<styleSheet xmlns=""" & MainNs & """><numFmts count=""1""><numFmt numFmtId=""164"" formatCode=""yyyy-mm-dd hh:mm:ss""/></numFmts><fonts count=""1""><font><sz val=""11""/><name val=""Calibri""/></font></fonts><fills count=""2""><fill><patternFill patternType=""none""/></fill><fill><patternFill patternType=""gray125""/></fill></fills><borders count=""1""><border/></borders><cellStyleXfs count=""1""><xf/></cellStyleXfs><cellXfs count=""2""><xf/><xf numFmtId=""164"" applyNumberFormat=""1""/></cellXfs></styleSheet>")
            Using workbook = XmlEntry("xl/workbook.xml")
                workbook.WriteStartElement("workbook", MainNs)
                workbook.WriteStartElement("sheets", MainNs)
                For number = 1 To sheetNumber
                    workbook.WriteStartElement("sheet", MainNs)
                    workbook.WriteAttributeString("name", "Resultados " & number)
                    workbook.WriteAttributeString("sheetId", number.ToString(CultureInfo.InvariantCulture))
                    workbook.WriteAttributeString("r", "id", "http://schemas.openxmlformats.org/officeDocument/2006/relationships", "sheet" & number)
                    workbook.WriteEndElement()
                Next
                workbook.WriteEndElement()
                workbook.WriteEndElement()
            End Using
            Dim relationships As New StringBuilder("<Relationships xmlns=""http://schemas.openxmlformats.org/package/2006/relationships""><Relationship Id=""styles"" Type=""http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles"" Target=""styles.xml""/>")
            Dim types As New StringBuilder("<Types xmlns=""http://schemas.openxmlformats.org/package/2006/content-types""><Default Extension=""rels"" ContentType=""application/vnd.openxmlformats-package.relationships+xml""/><Default Extension=""xml"" ContentType=""application/xml""/><Override PartName=""/xl/workbook.xml"" ContentType=""application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml""/><Override PartName=""/xl/styles.xml"" ContentType=""application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml""/>")
            For number = 1 To sheetNumber
                relationships.Append("<Relationship Id=""sheet" & number & """ Type=""http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"" Target=""worksheets/sheet" & number & ".xml""/>")
                types.Append("<Override PartName=""/xl/worksheets/sheet" & number & ".xml"" ContentType=""application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml""/>")
            Next
            WriteTextEntry("xl/_rels/workbook.xml.rels", relationships.Append("</Relationships>").ToString())
            WriteTextEntry("[Content_Types].xml", types.Append("</Types>").ToString())
        Finally
            archive.Dispose()
        End Try
    End Sub
End Class
