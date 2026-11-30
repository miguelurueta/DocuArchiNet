# DOC-130 — Servicios y reglas

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)
- Corte: planificación revisada por Codex el 2026-11-30; producto aún sin implementar.

## Servicios y reglas

Consultar/Corregir se componen en los parciales existentes con autoridad de servidor. RECIBIDO/NO_INICIADO, expediente confirmado, original disponible, revisiones vigentes y ausencia de escritores/incertidumbre son precondiciones. Historial y diario distinguen reserva sin inicio de efectos posibles. No usar edad ni escritorVivo como prueba de finalización.

Corrección y reserva comparten lote→raíz→archivo. Historial, CAS y evento son atómicos; fallo de auditoría revierte todo. Repetición idéntica devuelve su resultado duradero; clave con otro payload se rechaza. Validar sintaxis/capacidad/charset antes de reservar y revalidar el contrato al guardar. Nombre efectivo no modifica plan ni nombres históricos.

La proyección documental conserva tipología/índices y sustituye únicamente NOMBRE automático comprobado. El vínculo del intento fija versión, nombre, proyección y sus huellas para guardar, verificar y recuperar. El original retenido sigue siendo la prueba de bytes. [Diseño](../../../../openspec/changes/doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/design.md).

## Funciones previstas

| Función/contrato | Ruta | Ubicación | Parámetros | Responsabilidad/retorno |
| --- | --- | --- | --- | --- |
| ConsultarCorreccionNombre (propuesta) | webservice/WebServiceImportacionCarpetas.asmx.vb | Entrada operativa | loteId, archivoId, clave opcional | Sobre público con nombres, revisiones, elegibilidad y resultado de clave. |
| CorregirNombreArchivo (propuesta) | mismo ASMX | Entrada operativa | IDs, revisiones, versión, clave, nombre y motivo | Una corrección autorizada; nunca guarda ni reanuda. |
| Consultar/Corregir (propuestas) | CoordinadorImportacionCarpetas.CorreccionNombre.vb (nuevo) | Parcial del coordinador existente | Contexto obtenido en servidor y solicitud tipada | Elegibilidad, reautorización y resultado duradero. |
| GuardarCorreccionNombre (propuesta) | MySqlImportacionCarpetasRepository.CorreccionNombre.vb (nuevo) | Transacción del repositorio | Contexto, vista/revisiones esperadas, nombre/proyección y clave | CAS, historial y auditoría atómicos. |
| ReservarIntentoDocumental (existente a ampliar) | MySqlImportacionCarpetasRepository.Control.vb | Reserva bajo mutex | Contexto y reclamación | Crea intento y vínculo corregido en la misma transacción. |
| NombreEfectivo/ValoresAlmacenamiento (propuestos) | ComandoAlmacenamientoCarpetas.vb | Comando interno inmutable | Vínculo verificado del intento y archivo original | Proyección documental fijada, separada del original histórico. |
| PrepararDatosAlmacenamiento/LeerAlmacenamiento (existentes a ampliar) | PerfilImportacionCatalogAdapter.Documento.vb | Catálogo/comprobación | Comando, datos y resultado conocido | Valida mapeo/capacidad; contrasta destinos por ID y nombre fijado. |
| PrepararRecuperacionV2 (existente a ampliar) | ComandoAlmacenamientoCarpetas.vb | Recuperación | Contexto, raíz, archivo, snapshot, intento y evidencia | Reconstruye la versión del intento sin heredar la corrección actual. |
