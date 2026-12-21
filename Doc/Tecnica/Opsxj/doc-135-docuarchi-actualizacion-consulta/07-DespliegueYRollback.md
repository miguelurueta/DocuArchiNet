# DOC-135 — Despliegue y rollback

> Estado vigente 2026-12-21: cierre local del alcance probado aceptado por el usuario; [38-CierreDoc135.md](38-CierreDoc135.md). Las siete verificaciones integrales no ejecutadas se conservan en [37](37-VerificacionesFueraDelCierre.md) y la recuperacion SII aplazada en [36](36-RecuperacionSiiAplazada.md). Los cortes historicos no acreditan una nueva E2E integral, piloto/retorno productivo o despliegue.

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Preparacion del candidato

Registrar nuevos .vb como Compile y assets/handlers como Content una sola vez. Compilar con referencias efectivas del proyecto .NET Framework 4.6.1; no actualizar dependencias globales para esconder una incompatibilidad. El paquete aislado incluye DLL, nuevos endpoints/scripts y versiones coherentes; excluye perfiles, pruebas, cookies, credenciales y evidencia privada. Medir compatibilidad del driver y servidor real en integracion.

## Piloto y verificaciones

Con B-03 resuelto, desplegar solo el candidato identificado por commit y hashes en el ambiente acordado. Conservar las rutas antiguas y validar clientes anteriores. Ejecutar smoke de carga de pagina, consulta/vacio, cursor, acciones sobre fixtures y archivo exportado. No habilitar exportacion grande sin cuotas, prueba de sesion y validacion de consumo. Los resultados de E2E y carga deben corresponder a esos binarios/assets, no a otra compilacion.

## Reversion segura

Conservar paquete anterior y configuracion por capacidad documentada, sin listas de usuarios/grupos. Retirar el wiring nuevo o aplicar contencion si el piloto falla; no redirigir automaticamente a un endpoint vulnerable. Si la version previa conserva SQL inseguro, parchearla o deshabilitar temporalmente el recorrido antes de usarla como retorno. La reversion de consulta no borra ni restaura documentos/estados de negocio. Los indices tienen script inverso separado, impacto y autorizacion del destino; no ejecutarlo por inferencia de rollback de DLL.

## Estado

El refinamiento original no compilo ni publico producto. En la continuacion del 2026-12-15 se compila la implementacion local con MSBuild, usando OutputPath e IntermediateOutputPath dentro de una carpeta unica .tmp/doc135-behavior-*. El test C# referencia esa DLL y la evidencia registra entradas estables y hashes de ensamblado/ejecutor/dependencias. No se instala sobre bin ni se altera IIS.

La segunda continuacion prepara un paquete local de actualizacion en .tmp/doc135-candidate-* a partir de la evidencia compilada vigente. El script tools/e2e/scripts/package-doc135-consulta-gabinete.cjs verifica once Compile/17 Content y versiones de cache; copia solo la lista permitida de paginas/JS/ASMX/ASHX y DLL verificadas. No incluye configuracion local, datos, pruebas, logs ni evidencia privada en el payload. Requiere conservar una instalacion WebForms compatible y sus configuraciones/archivos existentes; no es un instalador de sitio completo ni propone actualizar dependencias en el destino.

```powershell
node tools/e2e/scripts/package-doc135-consulta-gabinete.cjs --create
node tools/e2e/scripts/package-doc135-consulta-gabinete.cjs --check
```

La suite local ya llama a --create mediante el modulo y comprueba los negativos de integridad. Para revisar el paquete existente usar --check: verifica hashes del manifiesto/payload, relacion con evidencia y entradas de fuente vigentes, sin conexiones externas. Una fuente/asset o SHA base cambiado exige nueva compilacion/prueba; no reutilizar el paquete previo por su nombre. Cada --create genera un directorio nuevo y conserva los anteriores.

El puntero a la evidencia esta en [05-PruebasEvidencia.md](05-PruebasEvidencia.md); el paquete se localiza mediante .tmp/doc135-implementation/latest-candidate.json. El manifiesto distingue baseCommit/workingTreeDirty de la huella de fuentes: no afirma un SHA final mientras haya cambios sin commit. 9.1 queda acreditada localmente; 9.2/9.3 siguen abiertas. No existe despliegue autorizado, piloto, DDL ni retorno ensayado para este candidato. La sincronizacion de Git, el build y el paquete local no equivalen a desplegar la aplicacion.


## Candidato tras pruebas con efectos — 2026-12-17

Incluir el JSIndiceGabinete corregido con referencia 20261217-doc135-5 en WebFormDaPrincipal.aspx; package-doc135-consulta-gabinete.cjs exige esa version exacta. Las demas versiones locales permanecen en el corte responsive anterior. Compilar/empaquetar en ubicacion aislada vinculada al SHA final; no instalar DLL, modificar Web.config o publicar como consecuencia de estas pruebas.

El rollback de assets no revierte datos de prueba ya editados ni una exportacion emitida. Se conservan tres DESCRIPCION de prueba (5001/5002/5003), archivos autorizados solo en salida privada y el rechazo de eliminacion de 5004. No hay restauracion de negocio por SQL. La eliminacion efectiva sigue pendiente de sesion del propietario, y la aceptacion integral mantiene los gates de 05/06.

## Candidato SII-DIAG-01 y reversa — 2026-12-17

El empaquetador verifica ahora once Compile (incluido Infrastructure/Workflow/ImportarServicioWeb/ImportExecutionDiagnostics.vb) y los 17 Content anteriores. Exige diagnosticAssertions y huella de las pruebas SII en la evidencia compilada; el conjunto se ejecuta contra la misma DLL que gabinete. El manifiesto privado registra SHA-256 de cada fuente/DLL y baseCommit, y rechaza entradas cambiadas o archivos adicionales. El payload de 202 archivos no incorpora App_Data, eventos, pruebas, secretos, configuracion ni artefactos privados. Latest-candidate.json y latest-evidence.json identifican el corte vigente; no usar un candidato previo al commit final.

Antes del piloto, preparar App_Data/SiiImportDiagnostics dentro del sitio con Modify para su pool y acceso solo de administradores/soporte. No agregar privilegios en carpetas de documentos ni cambiar Web.config para instalar un listener. Verificar en IIS que App_Data no pueda descargarse y que un Get autorizado con fallo controlado deje la misma referencia privada/publica y conserve SELECT de control. La tarea 15.10 queda acreditada en IIS Express privado: una sobrecapa de prueba preparo un unico fallo SELECT sobre intencion completada, capturado con la misma referencia; el log devolvio 404, los mismos tres IDs permanecieron y siete controles independientes no cambiaron. El host fue detenido. Detalle, hashes y diferencia entre DLL productiva/laboratorio en 10-ValidacionIisDiagnosticoSii.md. La DLL instalada y Web.config locales permanecen intactos; no se modifica produccion ni se consumen otra vez ventanas de importacion anteriores.

Reversa del diagnostico: restaurar el ensamblado del corte previamente verificado mediante el procedimiento habitual del destino autorizado; el helper esta compilado en esa DLL y no tiene interruptor de request o Web.config. No sustituir un ensamblado sin verificar compatibilidad con los otros cambios de DOC-135 que contiene. Conservar los eventos privados como antecedentes y conservar intenciones, documentos y caches; no hay tabla, migracion, rollback SQL ni deshacer de negocio. La rotacion opera solo al registrar errores y no equivale a respaldo ni al historial funcional. Preparar el candidato no autoriza instalarlo.

La aceptacion local del diagnostico no autoriza desplegar la sobrecapa de laboratorio: el paquete normal exige compilar sin Doc135ReadFault. Conserva el payload previo de 202 archivos y debe regenerarse ligado al commit final de esta validacion. El sitio activo y produccion no se actualizaron.


2026-12-18 / UI-DATE-PRESENTATION-01: candidato .tmp/doc135-candidate-jys6GF (203 archivos) validado antes de copiar solo la DLL de aplicacion a IIS LOCAL, ruta fisica D:/imagenesda/DocuachiNet/DocuArchiNet. SHA instalado b1c1ac8e51bc52a3ef85820437ece533d3c51a13ed6515cfecb25ec3f87e9492; anterior e8c8b0ef860074fc0cf58cc55f28a50028d15503a8ce7035aef1bc2826b871cc. Los assets state/table/detail ya presentes en esa carpeta usan v=20261218-doc135-dates1. El reciclado requirio login manual InProc, luego fechas/ambos XLSX pasaron en el alcance del informe 21. No se copiaron configuracion ni dependencias, ni se crearon respaldos de tablas, ni se modifico almacenamiento. Candidato ligado al SHA base y huellas de fuentes de su evidencia compilada; el cierre/gate del SHA final y despliegue productivo de 9.2/9.3 permanecen pendientes. Una reversion requiere un conjunto compatible validado; no se ejecuta rollback ni SQL automatico.

UI-TIF-HANDLER-01 / 16.45: incluir Docuarchi/WebFormDaVisorVersionPublico.aspx, WebFormDaVisorDocuarchi.aspx y WebFormDaVisorVersion.aspx con HttpHandlerName=../ImageGenerator.axd. Sus Content ya existen en el proyecto y productAssets los incorpora al candidato. Esta correccion de ruta no requiere instalar una DLL nueva ni cambiar Web.config; comprobar el handler existente en la raiz virtual del destino y una imagen realmente decodificada. Reversa: restaurar esos tres ASPX de la version anterior, teniendo presente el 404 reproducido. La captura local no constituye autorizacion ni evidencia de publicacion productiva. Detalle en informe 33.

UI-SHELL-TOGGLE-01 / 16.46: incluir Defaul/WebFormInicioDocuarchiGestion.aspx, Styles/menu-vertical-responsivo.css y js/inicio/menu-vertical-responsivo.js juntos, con version 20261220-shell-click1 en ambas referencias. Esta correccion de frontend no requiere una DLL nueva. Candidato incluye los tres assets y valida referencias/Content unicos. En el destino autorizado, comprobar centro/bordes/tactil/teclado y continuidad del iframe; la evidencia de fixture local no certifica produccion. Reversa: restaurar pagina, CSS y JS anteriores conjuntamente. Informe 34 detalla causa, recorrido y limites.


## Conciliacion del alcance y verificacion funcional — 2026-12-21

Estado vigente y evidencia nueva en [35-CierreAlcanceActual.md](35-CierreAlcanceActual.md): 1599 comprobaciones/23 casos IIS-ASMX-ASHX-MySQL sinteticos, 125 pruebas UI y siete del arnes PASS. Ocho tareas tecnicas completadas; siete de aceptacion/piloto/cierre siguen abiertas. Rendimiento aceptado y fuera de alcance; recuperacion SII trasladada integra al seguimiento aplazado [36](36-RecuperacionSiiAplazada.md). Los cortes historicos anteriores no representan nuevas corridas o despliegues. No se modifica la aplicacion instalada ni se atribuye una E2E autenticada integral al laboratorio.
