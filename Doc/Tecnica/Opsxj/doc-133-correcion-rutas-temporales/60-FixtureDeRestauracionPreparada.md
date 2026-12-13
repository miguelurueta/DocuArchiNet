# DOC-133: fixture de restauración y conductor preparados offline

Fecha: 2026-12-12, America/Bogota. Continuación de14.3 tras «continua». Se prepara una ventana nueva con productor de diferencia textual, provisionador DOC111, sellado y conductor RESTORE. **77/80 tareas**: 14.3, 14.4 y 15.3 siguen abiertas. No hay instalación IIS, conexiones SQL, login de aplicación, provisión documental o reparación reales en este corte.

## Preparación concreta

| Elemento | Resultado observado |
|---|---|
| Ventana nueva | `4f9b6c59891e4ef08c17605a5dc6c6e9` |
| Estado | `PREPARED_NOT_AUTHORIZED` |
| Propósito / fixtureRunId | `RESTORATION_INTEGRATION` / `bb31c0d08cc640459c4a7d32116db425` |
| Copia offline | `.tmp/doc133-lab-4f9b6c59891e4ef08c17605a5dc6c6e9/site/`, 8494 contenidos, sin copiar App_Data operativo |
| Sitio/pool y URL propuestos | `DOC133Lab-4f9b6c59891e4ef08c17605a5dc6c6e9`; `http://localhost:8136/GestionDocumental-Docuarchi.net/` |
| Manifiesto | `.tmp/doc133-lab-4f9b6c59891e4ef08c17605a5dc6c6e9/laboratory.json` |
| SHA256 del manifiesto | `3f77b9eb06fbc5e9c8e8b8c61d31805a3955fbb51553a42036dfd14222d9a99e` |
| Candidato de laboratorio | `659005bc484f2d62dcc0a443835c3266aa78fd79551e90c192382e32d1cb7b9a` |
| Retorno compatible preparado | `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |
| DLL principal conservada | `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |
| Bindings de ejecución | 1304 fuentes/entradas y17 archivos nativos, configuración local por hash y destino por huella |
| Vigencia del fallo de laboratorio | Hasta `2026-12-13T11:04:15.3830261Z`; no extender silenciosamente la compilación o concesión |

La copia del sitio comienza con el retorno compatible; el candidato permanece fuera de su bin activo, en el paquete propio. Cinco lectores acreditados para ambas DLL, seis assets ligados por el lease y marcadores de protocolos posibles conservados antes de cualquier efecto futuro. El laboratorio anterior4e55ed21 queda offline e intacto. Las ventanas567aa542/fcca8c4a y las restantes consumidas no se reutilizan.

`fixture-authorization.proposal.json` declara authorized=false. No existen `fixture-authorization.json`, `restoration-authorization.json`, `window.claim.json`, `installation.json`, `console-state.json`, `fixture.json` o `e2e-result.json` ejecutivos. Configuración, fuentes generadas, build, hashes y propuestas quedan excluidos en .tmp. La lectura local de metadatos del DSN obtiene únicamente la huella de origen; no lee UID/PWD ni abre conexiones.

## Cómo se producirá la diferencia

La fixture PREPARADO antigua no sirve para certificar una reparación textual de un documento existente. La ampliación genera únicamente bajo .tmp un overlay del parcial del adaptador Legacy: sustituye una sola expresión del argumento NombreDocumento en la llamada al escritor por `Doc133RestorationFixtureBinding.NombreDocumento(comando)`. No modifica `workflow/ClassAlmacenamiento.vb`, el código productivo del parcial, el original retenido, la ruta/nombre de su copia de trabajo, snapshots, reglas o estados de intento mediante SQL.

El helper sólo selecciona el nombre fijo `DOC133 Diferencia controlada.pdf` para la raíz DOC120 del fixtureRunId propio y el archivo a1 `DOC111 Órdenes 0007.pdf`, con hash/677bytes, contexto141/empresa2/nivel7/perfil24/versión38, runtime propio, IDs positivos y vigencia. Consume un marcador CreateNew antes de entrar al escritor. El marcador dice ARGUMENT_SELECTED/writerCompleted=false: no acredita que la llamada terminara ni que exista documento alguno. El hermano conserva su nombre y recorrido. El fallo sólo existe en la compilación de laboratorio; el vbproj productivo no registra este helper ni un mecanismo de activación.

El objetivo futuro es que el propio escritor cree una diferencia controlada en el documento de prueba, dejando el retorno V2 y resultado incierto por el recorrido normal. No se fabrica ese diario o su causalidad con UPDATE de preparación. Si el almacenamiento no devuelve el resultado esperado, se detiene la ventana; no se fuerza el estado para hacer pasar la prueba.

## Provisión, autoridad y reparación previstas

`doc133-restoration-fixture.cjs` reutiliza `prepareFileReservationFixture` de DOC111: comprueba ausencia de la raíz única, prepara/confirma un plan, recibe los dos PDF, crea un expediente y materializa sus valores. Después almacena una vez el hermano y una vez el seleccionado con el fallo acotado, solicita una sola detención y sella IDs/revisiones desde controles SELECT y el marcador. Correlaciona propietario, perfil, raíz, archivo, intento activo, resultado incierto con documento/inventario positivos y hermano confirmado. El sellado sólo produce un scope que aún requiere calificación nativa; no concede elegibilidad por sí mismo.

`doc133-restoration-laboratory.cjs` reutiliza sesión, transporte, presupuesto, lifecycle y lease existentes. Valida manifiesto, proyecto, fuentes, configuración y nativos; comprueba el mapeo IIS propio y la cuenta141. El spec DOC111 selecciona este host por propósito, manteniendo el recorrido PREPARADO anterior. Una concesión ejecutiva inicial de esta misma ventana debe autorizar expresamente provisión **y** reparación nativa. Sólo después de provisionar y sellar se deriva la concesión RESTORE con los hashes del manifiesto, del scope y de la aprobación de origen. No se transfiere una autorización histórica.

El puente PowerShell vuelve a comprobar la cápsula mediante `--check-native` antes del claim/conexiones RESTORE. La entrada `RunDoc133RestorationRepositoryIntegration` conserva sus relecturas de autoridad, origen, capacidad, diferencias, guardas y transacciones. El conductor exige su PASS completo: rollback de los puntos observados, un ganador, misma identidad, cero writer durante reparación, pausa/hermano/original conservados y dos consultas de resultado durable. Ante fallo, se conserva evidencia y se restaura el runtime propio con lector compatible, sin borrar datos o repetir efectos.

La consola nueva reutiliza el recolector privado y el spec existentes; no crea login, .env, endpoint o plataforma alternativos. Rechaza una concesión ausente antes de entrada privada, HTTP o proceso hijo. Las credenciales de aplicación y de controles SQL se recogen enmascaradas y se liberan al terminar; la entrada nativa reutiliza la resolución de conexión del laboratorio existente, sin publicar ni persistir sus valores.

## Alcance que requiere aprobación nueva

La autorización conservada permite preparación LOCAL/141/empresa2/nivel7. Esta nueva ventana **no está autorizada para instalar o ejecutar**. Propuesta revisable:

- Instalar sólo sitio/pool propios en8136 y ACL sobre su nueva carpeta; activar/restaurar seis assets mediante el lease y retorno compatible. Sin instalar el candidato o reiniciar el pool principal.
- Crear como máximo un plan, un lote, un expediente, dos recepciones y dos documentos de prueba mediante dos llamadas de almacenamiento. Conservar la fixture y sus originales.
- Solicitar una detención y ejecutar una sola entrada de integración de reparación sobre esa fixture nueva, con rollbacks y carrera; máximo un commit ganador de reparación, cero documentos/recepciones/writer adicionales durante esa entrada.
- Orquestador: una sesión, máximo600HTTP/180SELECT de controles/900segundos. Entrada nativa: máximo48transacciones/2048SELECT instrumentados/900segundos. El transporte actual impone además timeout120s a esa llamada nativa; un agotamiento detiene y requiere revisión. Los SELECT internos del repositorio y la resolución del catálogo no se presentan como cubiertos por el contador instrumentado.
- Cero acciones del agente sobre76/99/9678/10213 o sus documentos, cero repetición de matrices/ventanas consumidas y cero limpieza automática de recursos.

La instalación conserva el sitio/pool de laboratorio y sus datos para revisión; el lease restaura sus assets compatibles. No supone deshacer datos ya confirmados. Tras aprobar, revalidar la cápsula y su vigencia antes de instalar; una diferencia obliga a una nueva preparación revisable. Las entradas previstas son `install-doc133-laboratory.ps1 -WindowId 4f9b6c59891e4ef08c17605a5dc6c6e9` y, desde consola privada, `run-doc133-restoration-laboratory.cjs <laboratory.json>`. No ejecutarlas por este documento.

## Verificación realizada

Build MSBuild Debug aislado mediante `build-doc133-restoration-fixture.cjs`: **0errores/309advertencias**,1022 inputs del proyecto, salida `.tmp/doc133-restoration-fixture-build-4f9b6c59891e4ef08c17605a5dc6c6e9/`. Se utiliza CustomAfterMicrosoftCommonTargets para sustituir sólo el parcial y añadir el helper. DLL activa y fuentes productivas preservadas. Pruebas compiladas sobre candidato/retorno verifican los cinco lectores y rechazo de auditoría desconocida; usan SQL doblado y no autentican o conectan.

```powershell
node --test tests/doc133-restoration-fixture.test.cjs tests/doc133-restoration-integration-guards.test.cjs tests/doc133-laboratory-preparation.test.cjs tests/doc133-laboratory-native-bridge.test.cjs tests/doc133-laboratory.test.cjs tests/doc133-laboratory-continuation.test.cjs tests/doc133-laboratory-csrf.test.cjs tests/doc133-text-matrix.test.cjs
```

**47 PASS, cero omisiones**. Diez pruebas del productor/conductor incluyen helper VB compilado, selección única frente a dos competidores locales, preservación del comando, rechazo de runtime/actor/hash/vigencia ajenos, provisión con transporte simulado, parada sin retry y cápsula nativa/consola sin autoridad. Incluye los20 casos de restauración existentes con SQL doblado/NTFS local; no sumar corridas superpuestas. No son un ensayo IIS/MySQL de esta fixture. Un primer envoltorio local de calificación esperaba otra redacción del log de guardas; se ajustó la aserción a connections=0, conservando ese log y calificando después los lectores completos.

Sintaxis CJS, parser PowerShell, diff --check y OpenSpec estricto comprobados. D-RI-07 conserva su FAIL histórico y sólo la disposición exacta D-12-EXC-DOC132-01; baseline/resto de fuentes intactos. La edición preexistente del vbproj queda fuera del commit. El build y esta copia offline no conceden permiso de instalación o efectos.

La matriz textual real59 permanece acreditada y no se repite.14.3 requiere todavía observar esta reparación integral real;14.4 requiere el recorrido automatizado específico de tres archivos, recarga/acuse perdido, distinto de esta fixture de dos;15.3 requiere el vínculo integral del acta con esas evidencias. No se declara DOC-133 terminado, archivado o cerrado en Jira.
