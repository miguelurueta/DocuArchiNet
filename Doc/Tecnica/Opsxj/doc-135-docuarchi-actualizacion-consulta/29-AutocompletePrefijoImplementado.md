# Autocomplete por prefijo implementado — DOC-135 / 16.3 y 16.41

Fecha: 2026-12-19. Continuacion autorizada por el usuario despues del informe 28: reutilizar 16.4 y corregir el timeout persistente de sugerencias. Implementacion en candidato de fuentes/build privado; sin instalar DLL ni publicar. Los tiempos corresponden al laboratorio sintetico y no certifican produccion.

## Comportamiento final

General y avanzada solicitan ModoTexto=Prefijo desde sus opciones locales. General espera un campo elegido antes de consultar sugerencias; el aviso y hint explican que buscan por inicio. Se conservan cuatro caracteres, 300 ms y 15 valores. La coincidencia de documentos continua independiente, con Es igual a inicial y sus tres modos disponibles. Los clientes anteriores que no envian modo conservan Contiene. Prefijo/Exacto de sugerencias requieren campo autorizado tambien en servidor.

En texto se filtra, proyecta y ordena por la columna nativa en los nuevos modos. Eso permite el rango BTREE y evita que un CAST de presentacion fuerce ordenar todas las coincidencias. Contiene anterior conserva su fallback convertido cuando collation de campo y conexion no coinciden. No se eliminan CAST de todos los tipos indiscriminadamente.

En numeros con metadatos/indice aptos se reutiliza IntegerPrefix de 16.4. Suggestions selecciona candidatos del indice con esos rangos, deduplica y verifica DBT mediante EXISTS. El plan inicial que combinaba rangos con DBT/sort por fila fallo en la matricula frecuente: la cobertura anterior de Contiene se adapta al rango y ese caso queda corregido en el candidato final. Tipos desconocidos/BIGINT/ZEROFILL y signos Unicode que no permiten esos rangos conservan prefijo literal sobre su representacion; nunca se convierten silenciosamente en Contiene.

Al iniciar QueryTable.loading se invoca cancelAutocomplete para el QueryState de esa instancia: cancela timer/fetch, lista y aviso, sin quitar listeners. Un WeakMap agrupa canceladores y dispose elimina cada registro. Otra instancia conserva su solicitud. Una respuesta tardia no repinta el error; el error de la consulta documental conserva su codigo, mensaje y referencia. Cancelar fetch no demuestra cancelar SQL ya iniciado en servidor.

## Verificacion

- 1474 comprobaciones compiladas de Gabinetes, incluidas 229 GAB; 175 SII aparte, sin importaciones nuevas. Candidato y paquete de 203 archivos PASS.
- 113 pruebas Node/Chromium PASS, cero omitidas; incluyen general/avanzada, contratos de tabla, runner, ciclo de vida y nuevas regresiones de transporte/prefijo/cancelacion aislada. Dos casos dirigidos fallaron antes del cambio y pasan despues.
- 117 comprobaciones Chrome con zoom nativo 200 % PASS, 15 combinaciones Versiones/tamano, sin errores JS/alerts inesperados. Siguen siendo componentes con transportes controlados, sin login/IIS real.
- 216 oraculos MySQL reales PASS: dos tablas existentes utf8_general_ci/utf8_bin, tres campos, tres modos y doce terminos. Referencia numerica usa representacion CAST+LIKE frente a los rangos, no replica el algoritmo IntegerPrefix. Se verifican autorizacion/DBT, nulos/inactivos, ceros, negativos, limites, Unicode, acentos y signos literales; las comprobaciones de permiso usan contexto de fixture, no login real.
- 24 muestras sobre MERCANTIL de 7.100.000 filas sinteticas: ocho casos, tres repeticiones. Se invoca Service/Builder/Repository compilados con MySql.Data real y autorizacion/metadatos pre-resueltos, fuera del cronometro. EXPLAIN se obtiene despues de la primera muestra, fuera del tiempo medido; no se limpia cache del SO ni se denomina fria/caliente. No se estima p95 con tres muestras.

| Caso Prefijo | Mediana ms | Min..max ms | Valores |
|---|---|---|---|
| Nombre frecuente | 20.471 | 19.960..21.853 | 15 |
| Nombre inexistente | 3.397 | 2.617..3.585 | 0 |
| Texto solo en medio del nombre | 2.783 | 2.615..3.836 | 0 |
| NIT frecuente | 7.619 | 7.467..8.502 | 15 |
| NIT inexistente | 2.999 | 2.776..3.718 | 0 |
| Matricula poco frecuente | 4.406 | 3.692..5.473 | 1 |
| Matricula frecuente | 50.697 | 50.169..55.432 | 15 |
| Prefijo numerico con ceros no canonicos | 2.913 | 2.578..3.160 | 0 |

Texto usa range sobre razonsocial_01/nit_01; numero usa range cubierto sobre matricula_01 y ref para elegibilidad. Puede aparecer un filesort exterior sobre los candidatos limitados; no se declara que todo filesort desaparecio. Los ceros no canonicos de INT producen conjunto vacio sin confundirlos con identificadores de texto. Los 24 resultados conservaron digest entre sus tres repeticiones.

Esta medicion prueba el modo nuevo solicitado. No se afirma que Prefijo devuelva las mismas sugerencias que Contiene: el caso de texto solo en medio del nombre ahora es Empty por la decision funcional. Tampoco se presenta el probe Node anterior y esta medicion .NET como tiempos de un mismo conjunto/entorno HTTP. Ningun nuevo indice, cache, tabla, motor o configuracion global fue necesario para estos casos.

## Evidencia, fallos conservados y entrega

Build final: .tmp\doc135-behavior-olPZQs\evidence.json, SHA 9c490d2c74a22d7654361c2f1dc52002b58f13e5ba6705539af1c508a9a03e79; assembly 194881117a2e25966bb05701ed73a083643cf7a02633354a0a33bd135a7e4ad7. Paquete: .tmp/doc135-candidate-2BgCBG, verificado antes del commit final; no es un despliegue por SHA final.

Proveedor: D:\imagenesda\DocuachiNet\DocuArchiNet\.tmp\doc135-query-lab\suggestion-prefix-00273783dd594454a93ce20044c9e7c0.json, SHA 85FF3AD83948301F331149DDA40469173180946728A58710E9AB7B9175FE5697; misma assembly que el build final. Fuentes/runner: SuggestionPrefixMeasurement.cs y verify-suggestion-prefix.ps1, SHA ED96D35B8742BAF47081D049963175B54E717056E52A7112AF8EB80E7372633D / BE3426CCE3A5A83DCE53FFE702CF20910C318D6EFA28D3D45EE91628619EC8AB. Puntero privado: .tmp/doc135-query-lab/suggestion-prefix-latest.json.

Chrome nativo: D:\imagenesda\DocuachiNet\DocuArchiNet\.tmp\doc135-native-1797694793159\result.json. Logs privados de esta implementacion: C:/Users/maum_/source/repos/_build/doc135-prefix-implementation/compiled-accepted.log, ui-accepted.log, native.log y sql-accepted.log. El primer verification.log fue detenido al detectar fixtures que dependian del antiguo default Contiene y una fixture C# sin DBT; esos intentos no son PASS. La fixture de navegador ahora declara explicitamente su criterio Contiene precargado; el selector productivo conserva Exacto inicial. ui-final.log conserva 112 PASS/1 fallo de una expectativa antigua de mantener sugerencias despues de Buscar: se actualiza para exigir su cancelacion, conservando las aserciones de consulta unica/seleccion diferente/detalle. sql.log conserva el fallo del primer plan numerico frecuente; sql-final.log pertenece al build anterior a la ultima precision de fallback Unicode y no sustituye sql-accepted.log.

Scripts locales afectados tienen version 20261219-doc135-prefix1 en ASPX y validador de paquete. Para usar esta correccion hay que compilar/publicar el backend y los assets correspondientes; actualizar solo el selector o JS no transforma el SQL de una DLL anterior. La DLL instalada permanece 3E2538088F88342876BFDD276A329A483251B13B1A6742A082AC8E58A3A4CFA3. Almacenamiento, helpers globales, bibliotecas, CSS compartido, framework y Web.config intactos. Sesion de inspeccion anterior conservada.

Se cierran 16.3 y 16.41 a estos niveles. 16.1 conserva cache/contrato pendiente; 16.16 conserva su cobertura de aislamiento de cache; 16.18 y 8/14 conservan sus gates de aceptacion autenticada/escala/produccion. No se acredita la reparacion de codificacion productiva mostrada en el video ni tiempos de metadatos, espera de sesion o red productivos.
