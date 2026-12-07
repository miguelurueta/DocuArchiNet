Option Strict On
Imports System
Imports System.Collections.Generic
Imports System.Linq
Imports System.Security.Cryptography
Imports System.Text
Imports System.Text.RegularExpressions

'Sólo evidencia producida/releída por el servidor. No es un contrato HTTP.
Friend Class CausaConsolidacionImportacion
    Public Property IntentoId As String
    Public Property RaizId As String
    Public Property ArchivoId As String
    Public Property SolicitudHash As String
    Public Property ReclamacionHash As String
    Public Property ResultadoInicialHash As String
    Public Property IdentidadHash As String
End Class

Friend Class AntecedenteConsolidacionImportacion
    Public Property Version As Integer
    Public Property LoteId As String
    Public Property RecursoTipo As String
    Public Property RecursoId As String
    Public Property Revision As UInteger
    Public Property ContextoHash As String
    Public Property SnapshotHash As String
    Public Property PlanId As String
    Public Property PlanHash As String
    Public Property Causas As New List(Of CausaConsolidacionImportacion)()
End Class

Friend NotInheritable Class CausasConsolidacionImportacion
    Friend Const Accion As String = "CONSOLIDAR_CAUSAS_V1"
    Friend Const MaximoCausas As Integer = 128
    Friend Const MaximoDocumento As Integer = 131072
    Friend Shared Function Huella(valor As Object) As String
        Using algoritmo = SHA256.Create()
            Return BitConverter.ToString(algoritmo.ComputeHash(Encoding.UTF8.GetBytes(PerfilImportacionJson.Escribir(valor)))).Replace("-", "").ToLowerInvariant()
        End Using
    End Function
    Friend Shared Function Leer(texto As String) As AntecedenteConsolidacionImportacion
        If texto Is Nothing OrElse texto.Length > MaximoDocumento Then Throw Invalida()
        Dim a = PerfilImportacionJson.Leer(Of AntecedenteConsolidacionImportacion)(texto)
        If a Is Nothing OrElse a.Version <> 1 OrElse Not Id(a.LoteId) OrElse Not Id(a.RecursoId) OrElse Not {"RAIZ", "LOTE"}.Contains(a.RecursoTipo) OrElse a.Revision = 0 OrElse Not Id(a.PlanId) OrElse Not Hash(a.PlanHash) OrElse Not Hash(a.ContextoHash) OrElse Not Hash(a.SnapshotHash) OrElse a.Causas Is Nothing OrElse a.Causas.Count = 0 OrElse a.Causas.Count > MaximoCausas Then Throw Invalida()
        If a.RecursoTipo = "LOTE" AndAlso a.RecursoId <> a.LoteId Then Throw Invalida()
        Dim ids As New HashSet(Of String)(StringComparer.Ordinal)
        For Each c In a.Causas
            If c Is Nothing OrElse Not Id(c.IntentoId) OrElse Not ids.Add(c.IntentoId) OrElse Not Id(c.RaizId) OrElse Not Id(c.ArchivoId) OrElse Not Hash(c.SolicitudHash) OrElse Not Hash(c.ReclamacionHash) OrElse Not Hash(c.ResultadoInicialHash) OrElse Not Hash(c.IdentidadHash) OrElse (a.RecursoTipo = "RAIZ" AndAlso c.RaizId <> a.RecursoId) Then Throw Invalida()
        Next
        If PerfilImportacionJson.Escribir(a) <> texto Then Throw Invalida()
        Return a
    End Function
    Private Shared Function Id(valor As String) As Boolean
        Return ValidadorPerfilImportacion.ReferenciaValida(valor)
    End Function
    Private Shared Function Hash(valor As String) As Boolean
        Return Regex.IsMatch(If(valor, ""), "\A[0-9a-f]{64}\z")
    End Function
    Private Shared Function Invalida() As PerfilImportacionException
        Return New PerfilImportacionException("EVIDENCIA_DOCUMENTAL_V2_INVALIDA", "La procedencia de la incertidumbre no está acreditada.")
    End Function
End Class
