Option Strict On
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq
Imports System.Security.Cryptography
Imports System.Text

'Configuración específica del listado; no es una regla de índice del gabinete.
Public Class ConfiguracionNombreListadoDocumental
    Public Property Modo As String
    Public Property Separador As String
    Public Property Posiciones As List(Of Integer)
    Public Property QuitarExtension As Boolean
End Class

Public Class ObjetivoNombreListadoDocumental
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property PlanId As String
    Public Property PlanHash As String
    Public Property ContextoHash As String
    Public Property SnapshotHash As String
    Public Property SnapshotDocumentoHash As String
    Public Property RaizId As String
    Public Property ArchivoId As String
    Public Property ClienteRaizId As String
    Public Property ClienteArchivoId As String
    Public Property OrigenArchivoHash As String
    Public Property Valor As String
    Public Property Huella As String
End Class

Public Class IntencionNombreListadoDocumental
    Public Property Version As Integer = 1
    Public Property IntentoId As String
    Public Property SolicitudHash As String
    Public Property TokenHash As String
    Public Property Objetivo As ObjetivoNombreListadoDocumental
    Public Property DocumentoId As String
    Public Property InventarioId As String
    Public Property Anterior As String
    Public Property RetornoHash As String
    Public Property SelloOrigen As String
    Public Property Huella As String
End Class

Public Class RetornoNombreListadoDocumental
    Public Property Version As Integer = 1
    Public Property IntentoId As String
    Public Property SolicitudHash As String
    Public Property TokenHash As String
    Public Property ObjetivoHash As String
    Public Property RetornoHash As String
    Public Property ResultadoOriginal As ResultadoEfectoImportacion
End Class

Public NotInheritable Class NombreListadoDocumentalImportacion
    Public Const AccionObjetivo As String = "OBJETIVO_NOMBRE_LISTADO_V1"
    Public Const AccionRetornoV1 As String = "NOMBRE_LISTADO_RETORNO_V1"
    Public Const AccionIntencion As String = "NOMBRE_LISTADO_INTENCION_V1"
    Public Const AccionResultado As String = "NOMBRE_LISTADO_RESULTADO_V1"
    Private Sub New()
    End Sub

    Public Shared Function CrearObjetivo(plan As PlanImportacionCarpetas, loteId As String, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas) As ObjetivoNombreListadoDocumental
        If plan Is Nothing OrElse plan.Snapshot Is Nothing OrElse plan.Snapshot.Configuracion Is Nothing OrElse plan.Resultado Is Nothing OrElse plan.Manifiesto Is Nothing OrElse raiz Is Nothing OrElse archivo Is Nothing Then Throw Conflicto()
        If plan.Snapshot.Configuracion.NombreListadoDocumental Is Nothing Then Return Nothing
        Dim huellaPlan = BitConverter.ToString(If(plan.EsquemaDoc = 2US, PlanSegmentadoImportacionJson.HuellaPlan(plan), PerfilImportacionJson.HuellaPlan(plan))).Replace("-", "").ToLowerInvariant()
        If plan.Huella <> huellaPlan OrElse raiz.LoteId <> loteId OrElse archivo.RaizId <> raiz.RaizId Then Throw Conflicto()
        Dim originales = plan.Manifiesto.Archivos.Where(Function(a) a.IdCliente = archivo.ClienteArchivoId AndAlso a.RaizIdCliente = raiz.ClienteRaizId).ToList()
        Dim valores = plan.Resultado.Elementos.Where(Function(e) e.Ambito = "ARCHIVO" AndAlso e.ArchivoIdCliente = archivo.ClienteArchivoId AndAlso e.RaizIdCliente = raiz.ClienteRaizId).ToList()
        If originales.Count <> 1 OrElse valores.Count <> 1 Then Throw Conflicto()
        Return CrearObjetivoSellado(plan, loteId, raiz, archivo, originales(0), valores(0))
    End Function

    'Confirmación valida el plan una vez e indexa sus resultados; no lo vuelve
    'a serializar ni reconstruir por cada archivo del inventario.
    Friend Shared Function CrearObjetivoSellado(plan As PlanImportacionCarpetas, loteId As String, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas, original As ArchivoManifiestoImportacion, valor As ValoresElementoImportacion) As ObjetivoNombreListadoDocumental
        If original Is Nothing OrElse valor Is Nothing OrElse original.IdCliente <> archivo.ClienteArchivoId OrElse original.RaizIdCliente <> raiz.ClienteRaizId OrElse valor.ArchivoIdCliente <> original.IdCliente OrElse valor.RaizIdCliente <> original.RaizIdCliente OrElse valor.Ambito <> "ARCHIVO" OrElse original.Nombre <> archivo.NombreOriginal OrElse original.RutaRelativa <> archivo.RutaRelativa OrElse original.Bytes <> archivo.BytesPrevistos OrElse original.UltimaModificacionLocal <> archivo.UltimaModificacionLocal OrElse String.IsNullOrWhiteSpace(valor.NombreListadoDocumental) Then Throw Conflicto()
        Dim p As New ObjetivoNombreListadoDocumental With {.LoteId = loteId, .PlanId = plan.PlanId, .PlanHash = plan.Huella, .ContextoHash = Hash(PerfilImportacionJson.Escribir(plan.Contexto)), .SnapshotHash = plan.Snapshot.Huella, .SnapshotDocumentoHash = Hash(PerfilImportacionJson.Escribir(plan.Snapshot)), .RaizId = raiz.RaizId, .ArchivoId = archivo.ArchivoId, .ClienteRaizId = raiz.ClienteRaizId, .ClienteArchivoId = archivo.ClienteArchivoId, .OrigenArchivoHash = OrigenArchivo(archivo), .Valor = valor.NombreListadoDocumental}
        p.Huella = HuellaObjetivo(p)
        Return p
    End Function

    Public Shared Sub ValidarObjetivo(prueba As ObjetivoNombreListadoDocumental, lote As LoteImportacionCarpetas, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas)
        If lote Is Nothing Then Throw Conflicto()
        ValidarVinculo(prueba, lote.Contexto, lote.Snapshot, raiz, archivo)
        If prueba IsNot Nothing AndAlso (prueba.PlanId <> lote.PlanId OrElse prueba.LoteId <> lote.LoteId) Then Throw Conflicto()
    End Sub

    Public Shared Sub ValidarVinculo(prueba As ObjetivoNombreListadoDocumental, contexto As ContextoImportacionCarpetas, snapshot As SnapshotPerfilImportacionOperativa, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas)
        If contexto Is Nothing OrElse snapshot Is Nothing OrElse snapshot.Configuracion Is Nothing OrElse raiz Is Nothing OrElse archivo Is Nothing Then Throw Conflicto()
        If snapshot.Configuracion.NombreListadoDocumental Is Nothing Then
            If prueba IsNot Nothing Then Throw Conflicto()
            Return
        End If
        If prueba Is Nothing OrElse prueba.Version <> 1 OrElse String.IsNullOrWhiteSpace(prueba.Valor) OrElse prueba.Huella <> HuellaObjetivo(prueba) Then Throw Conflicto()
        For Each id In New String() {prueba.LoteId, prueba.PlanId, prueba.RaizId, prueba.ArchivoId}
            If Not ValidadorPerfilImportacion.ReferenciaValida(id) Then Throw Conflicto()
        Next
        If Not ControlArchivoIndependienteImportacion.EsHash(prueba.PlanHash) OrElse prueba.LoteId <> raiz.LoteId OrElse prueba.RaizId <> raiz.RaizId OrElse prueba.ArchivoId <> archivo.ArchivoId OrElse archivo.RaizId <> raiz.RaizId OrElse prueba.ClienteRaizId <> raiz.ClienteRaizId OrElse prueba.ClienteArchivoId <> archivo.ClienteArchivoId OrElse prueba.OrigenArchivoHash <> OrigenArchivo(archivo) Then Throw Conflicto()
        If prueba.ContextoHash <> Hash(PerfilImportacionJson.Escribir(contexto)) OrElse prueba.SnapshotHash <> snapshot.Huella OrElse prueba.SnapshotDocumentoHash <> Hash(PerfilImportacionJson.Escribir(snapshot)) Then Throw Conflicto()
    End Sub

    Public Shared Function MismoObjetivo(a As ObjetivoNombreListadoDocumental, b As ObjetivoNombreListadoDocumental) As Boolean
        If a Is Nothing OrElse b Is Nothing Then Return a Is Nothing AndAlso b Is Nothing
        Return PerfilImportacionJson.Escribir(a) = PerfilImportacionJson.Escribir(b)
    End Function

    Public Shared Function ClonarArchivo(archivo As ArchivoImportacionCarpetas) As ArchivoImportacionCarpetas
        Dim copia = CorreccionNombreImportacion.ClonarArchivo(archivo)
        If copia IsNot Nothing AndAlso archivo.ObjetivoNombreListado IsNot Nothing Then copia.ObjetivoNombreListado = PerfilImportacionJson.Leer(Of ObjetivoNombreListadoDocumental)(PerfilImportacionJson.Escribir(archivo.ObjetivoNombreListado))
        Return copia
    End Function

    Public Shared Function HashReclamacion(archivo As ArchivoImportacionCarpetas, baseHash As String) As String
        If archivo Is Nothing OrElse archivo.ObjetivoNombreListado Is Nothing OrElse Not ControlArchivoIndependienteImportacion.EsHash(baseHash) Then Throw Conflicto()
        Return Hash(PerfilImportacionJson.Escribir(New With {.dominio = "DOC132_NOMBRE_LISTADO_V1", .solicitud = baseHash, .archivo = archivo.ArchivoId, .objetivo = archivo.ObjetivoNombreListado.Huella}))
    End Function

    Public Shared Function CrearIntencion(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion, selloOrigen As String) As IntencionNombreListadoDocumental
        If comando Is Nothing OrElse comando.NombreListadoDocumental Is Nothing OrElse Not ControlArchivoIndependienteImportacion.EsHash(selloOrigen) Then Throw Conflicto()
        Dim retorno = HuellaRetorno(comando, resultado)
        Dim p As New IntencionNombreListadoDocumental With {.IntentoId = comando.Intento.IntentoId, .SolicitudHash = comando.Intento.SolicitudHash, .TokenHash = Hash(comando.Intento.TokenReclamacion), .Objetivo = comando.Archivo.ObjetivoNombreListado, .DocumentoId = resultado.DocumentoId, .InventarioId = resultado.InventarioId, .Anterior = comando.NombreEfectivo, .RetornoHash = retorno, .SelloOrigen = selloOrigen}
        p.Huella = HuellaIntencion(p)
        Return p
    End Function

    Public Shared Sub ValidarIntencion(p As IntencionNombreListadoDocumental, comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion)
        If p Is Nothing OrElse comando Is Nothing OrElse p.Version <> 1 OrElse Not ControlArchivoIndependienteImportacion.EsHash(p.SelloOrigen) OrElse p.Huella <> HuellaIntencion(p) Then Throw Conflicto()
        If p.IntentoId <> comando.Intento.IntentoId OrElse p.SolicitudHash <> comando.Intento.SolicitudHash OrElse p.TokenHash <> Hash(comando.Intento.TokenReclamacion) OrElse Not MismoObjetivo(p.Objetivo, comando.Archivo.ObjetivoNombreListado) OrElse p.Anterior <> comando.NombreEfectivo OrElse p.RetornoHash <> HuellaRetorno(comando, resultado) OrElse p.DocumentoId <> resultado.DocumentoId OrElse p.InventarioId <> resultado.InventarioId Then Throw Conflicto()
    End Sub

    Public Shared Function HuellaRetorno(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion) As String
        If comando Is Nothing OrElse resultado Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.DocumentoId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.InventarioId) OrElse resultado.OrigenGabinete <> comando.Snapshot.Configuracion.OrigenGabinete OrElse resultado.GabineteId <> comando.Snapshot.Configuracion.GabineteId.Value.ToString(CultureInfo.InvariantCulture) OrElse PerfilImportacionJson.Escribir(resultado.Expediente) <> PerfilImportacionJson.Escribir(comando.Raiz.IdentidadExpediente) OrElse PerfilImportacionJson.Escribir(resultado.ValoresEfectivos) <> PerfilImportacionJson.Escribir(comando.ValoresAlmacenamiento) Then Throw Conflicto()
        Return Hash(PerfilImportacionJson.Escribir(New With {.documento = resultado.DocumentoId, .inventario = resultado.InventarioId, .expediente = resultado.Expediente, .origen = resultado.OrigenGabinete, .gabinete = resultado.GabineteId, .valores = resultado.ValoresEfectivos}))
    End Function

    Private Shared Function HuellaIntencion(p As IntencionNombreListadoDocumental) As String
        Return Hash(PerfilImportacionJson.Escribir(New With {.version = p.Version, .intento = p.IntentoId, .solicitud = p.SolicitudHash, .token = p.TokenHash, .objetivo = p.Objetivo, .documento = p.DocumentoId, .inventario = p.InventarioId, .anterior = p.Anterior, .retorno = p.RetornoHash, .origen = p.SelloOrigen}))
    End Function

    Public Shared Function Hash(texto As String) As String
        Using sha = SHA256.Create()
            Return BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(texto))).Replace("-", "").ToLowerInvariant()
        End Using
    End Function
    Private Shared Function OrigenArchivo(a As ArchivoImportacionCarpetas) As String
        Return Hash(PerfilImportacionJson.Escribir(New With {.cliente = a.ClienteArchivoId, .nombre = a.NombreOriginal, .ruta = a.RutaRelativa, .bytes = a.BytesPrevistos, .modificacion = a.UltimaModificacionLocal}))
    End Function
    Private Shared Function HuellaObjetivo(p As ObjetivoNombreListadoDocumental) As String
        Return Hash(PerfilImportacionJson.Escribir(New With {.version = p.Version, .lote = p.LoteId, .plan = p.PlanId, .planHash = p.PlanHash, .contexto = p.ContextoHash, .snapshot = p.SnapshotHash, .snapshotDocumento = p.SnapshotDocumentoHash, .raiz = p.RaizId, .archivo = p.ArchivoId, .clienteRaiz = p.ClienteRaizId, .clienteArchivo = p.ClienteArchivoId, .origen = p.OrigenArchivoHash, .valor = p.Valor}))
    End Function
    Private Shared Function Conflicto() As PerfilImportacionException
        Return New PerfilImportacionException("CONFLICTO_REVISION", "El nombre del listado ya no coincide con el plan confirmado.")
    End Function
End Class
