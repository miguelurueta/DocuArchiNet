Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Linq

Public NotInheritable Class ProyeccionValoresAlmacenamientoImportacion
    Private Sub New()
    End Sub

    Public Shared Function Valores(archivo As ArchivoImportacionCarpetas) As List(Of ValorReglaPerfilImportacion)
        Dim resultado = CorreccionNombreImportacion.ValoresAlmacenamiento(archivo)
        If archivo.IndicesAlmacenamiento Is Nothing Then Return resultado
        CorreccionIndicesImportacion.Validar(archivo, archivo.IndicesAlmacenamiento)
        For Each cambio In archivo.IndicesAlmacenamiento.Valores
            resultado.Single(Function(v) v.DestinoTipo = "INDICE_GABINETE" AndAlso v.DestinoRef = cambio.DestinoRef).Valor = cambio.Valor
        Next
        Return resultado
    End Function
End Class
