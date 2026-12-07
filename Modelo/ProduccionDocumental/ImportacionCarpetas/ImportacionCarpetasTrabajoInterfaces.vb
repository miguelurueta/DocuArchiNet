Option Strict On
Imports System

'Capacidad propia de V2. No cambia el contrato de proveedores V1.
Friend Interface IAlmacenTrabajoPrivadoImportacion
    Sub ValidarRutaTrabajo(contexto As ContextoImportacionCarpetas, nombre As String)
    Function AbrirCopiaTrabajo(contexto As ContextoImportacionCarpetas, stagingRef As String, nombre As String) As ICopiaTrabajoImportacion
End Interface

Friend Interface ICopiaTrabajoImportacion
    Inherits IDisposable
    ReadOnly Property Ruta As String
    Sub Validar()
End Interface
