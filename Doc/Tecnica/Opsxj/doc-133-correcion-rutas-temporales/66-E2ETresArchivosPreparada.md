# DOC-133: E2E de tres archivos preparada

Fecha: 2026-12-12, America/Bogota. Tras «continua» se prepara el recorrido pendiente14.4. **78/80 tareas**;14.3 conserva su PASS real65,14.4/15.3 siguen abiertas. Estado **PREPARED_NOT_AUTHORIZED**, sin instalación IIS, conexiones SQL, sesiones de aplicación o datos nuevos.

## Recorrido preparado

El conductor `doc133-three-file-e2e.cjs` reutiliza el spec, consola privada, login, transporte, consultas SELECT, presupuesto y lease existentes. El provisionador DOC111 admite un escenario explícito de tres archivos; el escenario de dos archivos sigue siendo el valor por defecto. Se compila el overlay de laboratorio ya probado para generar una diferencia textual sólo en a1, con los mismos bytes y nombre distinto de la copia adicional. No hay cambios de producto o escritor.

1. Crear una fixture propia de un plan/lote/expediente y tres recepciones/materializaciones. Almacenar a2 confirmado y a1 incierto; conservar a3 pendiente. Solicitar una pausa y acreditar las identidades/diario de los tres estados.
2. Reiniciar únicamente el pool propio y autenticar la segunda sesión. Consultar la misma fixture desde la UI oficial y comprobar que el reinicio conserva el snapshot.
3. Consultar continuidad focal de a3 y levantar la pausa una vez, manteniendo a1 apartado. Comprobar que ningún archivo o intento cambió y que no hubo almacenamiento automático.
4. Suprimir el acuse de esa continuidad sólo después de verificar respuesta exitosa del servidor. Recargar y recuperar su resultado durable desde la UI, sin repetir el comando o modificar el snapshot.
5. Renovar la capacidad de a3 y almacenar únicamente ese archivo una vez. Conservar a1/a2 y toda la historia previa.
6. Revisar a1 en la UI, comprobar su reparación y restaurar el mismo documento. Suprimir también ese acuse tras éxito del servidor; recargar y consultar el resultado durable, conservando documento/inventario y ambos hermanos.

La puerta del navegador admite sólo tres decisiones explícitas, con payload cerrado y revisiones/IDs del recurso: ContinuarPendientesSeguros, AvanzarLote/ALMACENAR de a3 y RestaurarMetadatosDocumento de a1. El interceptor usa un único route.fetch, sin redirecciones/reintentos, y aborta únicamente la entrega del acuse después de comprobar éxito e identidad. No inventa respuestas o estados. La clave opaca permanece en memoria del conductor y en el mecanismo de referencia de la UI; la evidencia pública no guarda cuerpos HTTP, tokens o textos privados.

Los controles comparan filas/diarios previos íntegros, excluyen cambios de los hermanos, exigen exactamente un intento de almacenamiento por archivo y conservan el documento de a1 al reparar. Al finalizar se restaura el paquete propio de seis assets al retorno compatible, conservando datos y evidencia. Un fallo detiene la ventana sin reintentos, reprovisión o limpieza automática.

## Paquete revisable

| Elemento | Valor |
|---|---|
| Propósito | RECOVERY_THREE_FILE_E2E |
| Ventana | `0da7050729fed5a29f84637116f43f09` |
| FixtureRunId | `fa21b101dad3db0eeb07eaba11cfc259` |
| Manifiesto | `.tmp/doc133-lab-0da7050729fed5a29f84637116f43f09/laboratory.json` |
| SHA256 final del manifiesto | `6a1d72b596ce419e56114db03aa6e8edf6d60c6d0bc38c5cd0bf191bcc3d73d8` |
| Candidato aislado | `5050a8cb1157c8578342e128550071d9920bf6e205f02efca9d1de5558103d05` |
| Retorno compatible | `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |
| Sitio/pool propuestos | `DOC133Lab-0da7050729fed5a29f84637116f43f09`, localhost8138, `/GestionDocumental-Docuarchi.net/` |
| Ambiente/cuenta | LOCAL/usuario141/empresa2/nivel7, perfil24/versión38; base compartida configurada, fixture nueva |
| Contenidos y vínculos |8494contenidos,1312fuentes/proyecto y17nativos; perfil/configuración ligados por hash |
| Vigencia del helper | Hasta `2026-12-13T15:10:14.0060000Z`; no ampliar o modificar silenciosamente |

La preparación intermedia e6b427eb, con límite600HTTP, se sustituyó **antes de autorización o consumo** para incluir las recargas completas de la UI. Su hash y razón se conservan en offline-preparation-superseded.json; no usarlo para ejecutar. El manifiesto/concesión propuestos finales son los de la tabla.

## Verificación local

**78 pruebas locales PASS**, sin omisiones, en una corrida conjunta de nueve suites: conductor de tres archivos, restauración/continuidad/coordinación de UI, fixture, preparación/laboratorio y driver V2/retorno incierto. Incluyen navegador real con respuestas sintéticas, selección/exclusión, acuse perdido, guardas de mutaciones y ausencia de reintentos. Las corridas focales previas se solapan y no se suman. No equivalen a IIS/MySQL reales.

MSBuild aislado: **0 errores,309advertencias,1022entradas de proyecto**. Cinco lectores del candidato y del retorno acreditados: preparado, causal, continuidad, restauración y cierre; guardas nativas sin conexión PASS. No se modifica el escritor/baseline o la excepción histórica D-12 aceptada.

Verificación offline independiente `2026-12-12T15:15:33.341Z`: **PASS_THREE_FILE_OFFLINE_PREPARATION**. Fuentes/nativos/perfil/configuración y seis assets conformes; sin instalación, autorización ejecutiva, claim, journal, respaldos activados o resultado real. La consola rechaza autorización ausente antes de entrada privada o procesos hijos. CeroSQL/sesiones de aplicación; DLL principal `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179`, edición preexistente del vbproj y evidencia real65 conservadas.

## Alcance que requiere autorización

Instalar sitio/pool propios8138 y ejecutar una vez la nueva fixture: máximos **un plan, un lote, un expediente, tres recepciones, tres llamadas de almacenamiento/tres documentos, una detención, una continuidad y una restauración**. Un reinicio del pool propio, dos sesiones de aplicación,1800HTTP,180SELECT de control instrumentados y900s. El límite HTTP incluye recursos estáticos de las recargas; los otros ensayos mantienen600 por defecto. No se aumenta su presupuesto ni se cuenta cada SELECT interno de IIS como consulta de control instrumentada.

Se reutiliza `install-doc133-laboratory.ps1 -WindowId 0da7050729fed5a29f84637116f43f09` y el recolector privado `run-doc133-restoration-laboratory.cjs <laboratory.json>` después de una concesión ejecutiva ligada al hash final. No se han ejecutado. Credenciales sólo en consola privada y memoria; binarios, configuración, staging y datos de ejecución excluidos de Git.

El runbook exige autorización propia para estos efectos nuevos; la continuación sobre83 del65 no concedió crear tres documentos u otro sitio.83 reparada/pausada y82 confirmado se conservan; no se repite14.3 o una ventana consumida. Sólo un resultado real de este recorrido permite cerrar14.4 y vincular el acta integral15.3. Esta preparación no cierra o archiva DOC-133.
