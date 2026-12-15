# Reglas y fronteras de consulta SII

Evidencia final adicional: los laboratorios IIS de08/09 ejecutaron clientes productivos autenticados frente a stub, controles SELECT y fallback observable. El smoke real07 comprobó escritura SQL de intentos. Estas corridas son distintas del harness nativo descrito después; no amplían reintentos al flujo ENLASE.

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

D-01 / RQ-01 clasifica el contrato en SiiQueryResultClassifier compartido: 9999 solo es vacío con mensaje aprobado y array realmente vacío; 0000 vacío también es válido. Código/mensaje contradictorio, propiedades ausentes o tipos inválidos son error. Se conserva filtro505 y se rechaza falta/ambigüedad.

D-02 / RQ-02 coloca la renovación en el listado, una vez tras9998. Máximo2 tokens/2 consultas, correlación compartida, cancelación y deadline total de dos veces el timeout configurado. Preview, descarga y ExecuteImportIntent no reciben reintentos accidentales.

D-03 / RQ-03 aplica catálogo público y respuesta aditiva. D-05 / RQ-05 conserva código original SII y resultado normalizado; ausencia válida es Exitoso=True, CodigoError nulo, CodigoDependencia original y diagnóstico controlado. Un fallo SQL activa sink seguro9601/Trace sin repetir negocio ni HTTP.

D-06 / RQ-06 conserva autorización, contexto confiable, identidad externa y flujos vecinos. Las consultas de control de esta fase son SELECT. No se cambia ClassAlmacenamiento para resolver mensajes; la tabla de telemetría vacía exige diagnóstico de ambiente propio.

## Estado implementado

Clasificador, catálogo y sink son tres fuentes Compile nuevas. El cliente contiene renovación exclusiva del listado y presupuesto compartido; descarga/preview conservan su comportamiento explícito sin retry. La integración loopback ejecuta el transporte productivo hacia el stub; el harness acredita101 aserciones, incluyendo HTTP403/500, formato/JSON, cancelación, deadline y recorder/sink fallidos. No hay SQL ni llamadas SII reales de estas corridas.
