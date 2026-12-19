# Codificacion del ASPX publicado — DOC-135 / 16.42

Fecha: 2026-12-19. El usuario indica que el defecto sigue visible en https://gestorccv.com/Gestor/Workflow/WebFormContenedorPageWF.aspx. Este corte confirma lo servido y corrige la proteccion de codificacion del ASPX local, sin publicar cambios o acceder a datos de produccion.

## Observacion directa del sitio activo

Cuatro GET HTTPS sin credenciales, cookies o POST; no se sigue login ni se guardan cuerpos HTML/ViewState/filas. El contenedor y Docuarchi/WebFormDaPrincipal.aspx devuelven 200/text/html; charset=utf-8. El segundo contiene BÃºsqueda avanzada y el equivalente corrupto de Indice dentro del propio texto UTF-8. Por tanto el defecto observado ya existe antes de que el navegador lo represente.

Los dos scripts publicos revisados no tienen esas secuencias. Main JS tiene SHA cb9fb9f400bc8d2a249dfa8a2c60b8e2e5e4d554fd093fcc58dd3ca01e8954e0 y tabla JS 1bc4508b133c997835dae7697298aaa4635b61ef59568f44607af6aceb7a0c36; son los del corte 22 y difieren del checkout actual. Los tags aun usan versiones 20261218-doc135-versions1/context1, no 20261219-doc135-prefix1. Esto acredita frontend anterior; no identifica la DLL remota.

No se ha leido el archivo ASPX fisico ni la configuracion del servidor: no se afirma que fileEncoding remoto sea windows-1252 ni que no tenga BOM. El campo sourceBom del registro privado original mide solo el cuerpo HTTP, no el archivo fisico. El HTML generado no se compara byte a byte con un ASPX fuente.

## Correccion localizada

Las fuentes locales tienen Búsqueda, Página, Índice y × correctos. Se agrega la firma UTF-8 EF BB BF al archivo y ResponseEncoding="utf-8" a Page. El contenido restante, controles, scripts, cultura y consultas permanecen iguales. No se aplican conversiones masivas Latin1/UTF-8 ni se corrigen datos de BD por sustitucion de cadenas.

La firma permite a ASP.NET reconocer la codificacion del archivo independientemente de fileEncoding heredado, segun [Microsoft: GlobalizationSection.FileEncoding](https://learn.microsoft.com/dotnet/api/System.Web.Configuration.GlobalizationSection.FileEncoding). La cabecera/meta por si solas no reparan texto que ASP.NET ya interpreto mal. Esta proteccion requiere publicar el archivo limpio conservando sus bytes; si el origen remoto ya contiene caracteres corruptos literales, hay que reemplazarlo por ese archivo limpio. No se modifica Web.config ni la codificacion de otras paginas.

## Reproduccion y verificacion

verify-encoding.ps1 crea un sitio/pool temporal propios en loopback con la pagina real y DLL privadas previas; usa configuracion propia de fileEncoding/responseEncoding windows-1252. No copia configuracion/credenciales de la aplicacion. Chrome tiene JavaScript deshabilitado y el guardian admite solo GET a tres paginas de fixture: no se ejecuta login, AJAX, SQL o scripts externos. Se detiene solo el IIS Express propio en finally.

| Variante de la pagina | Cabecera/DOM | Texto |
|---|---|---|
| UTF-8 sin firma y sin directiva explicita | Windows-1252 | BÃºsqueda |
| Solo ResponseEncoding=utf-8, sin firma | UTF-8 | BÃºsqueda |
| Candidato: firma UTF-8 + directiva | UTF-8 | Búsqueda, Página, Índice, × correctos |

Diez comprobaciones PASS de HTTP/cabecera/DOM, incluidos titulo, boton, exportacion, indice, ayuda y etiquetas accesibles. La variante original falla antes de la correccion; el candidato pasa despues. La configuracion adversa reproduce un mecanismo compatible con el defecto remoto, sin demostrar que sea la configuracion efectiva de ese servidor. Es verificacion del render de texto, no un recorrido funcional autenticado o una aceptacion visual completa.

57 pruebas existentes/build/paquete PASS, cero omitidas: incluye 1474 comprobaciones compiladas Gabinetes, 175 SII sin importaciones y paquete aislado. No se repiten las 113 UI/117 zoom/216 SQL anteriores: JS/SQL no cambiaron en este corte. La prueba UTF-8 existente ahora exige tambien firma/directiva.

Evidencia publica saneada: C:/Users/maum_/source/repos/_build/doc135-encoding-fix/production-read.json. Rojo: .tmp/doc135-encoding-726d2013e49345adb081e2b5ff19c4b6/result.json. Verde: D:\imagenesda\DocuachiNet\DocuArchiNet\.tmp\doc135-encoding-a0525f7832634d1f8252c97c2b6b6fd6/result.json y .tmp/doc135-encoding-latest.json; Chrome 158.0.8127.108, fuente 01fd7870f42b9f952b809cac2a43750f75002d1f38b59cf32a120870ad8ae5c7. El host HTTP uso el assembly privado 194881117a2e25966bb05701ed73a083643cf7a02633354a0a33bd135a7e4ad7 para el code-behind sin cambios; prueba el archivo ASPX candidato actual. Build/paquete renovados: .tmp\doc135-behavior-TiahmX\evidence.json, SHA 5d23c24d68faddaabab212800e7923ab9cfefd69c10a679dd836ceb4d5089696; assembly 9bf1cca498a2290e292437b828c850e2bdfbab61f6419db0be6139bb1d75e798. Logs privados red.log/green.log/regression.log en la misma carpeta C:.

La DLL principal permanece 3E2538088F88342876BFDD276A329A483251B13B1A6742A082AC8E58A3A4CFA3. No se instalo/publico el candidato ni se alteraron almacenamiento, helpers compartidos, framework, indices, configuracion global o datos. La reparacion efectiva del sitio activo sigue pendiente de publicar el ASPX limpio y verificar el HTML resultante; para el autocomplete tambien hacen falta DLL y assets del commit b5ca6c48. El paquete de esta corrida es previo al commit final y no acredita ese despliegue por SHA. 16.18 y gates productivos mantienen su estado.
