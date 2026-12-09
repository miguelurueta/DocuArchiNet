# Propuesta de ampliación: recuperación operativa desde la interfaz

Estado: **propuesta arquitectónica pendiente de promoción a requisitos/tareas normativos**. Solicitud del usuario: analizar quirúrgicamente y plantear una solución completa tras los casos10213 y9678. No es implementación, cierre de8.6 ni autorización para modificar recursos existentes.

Fuente de diseño y plan de trabajo: [30-PropuestaRecuperacionOperativa.md](../../../Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales/30-PropuestaRecuperacionOperativa.md).

## Problema que debe resolver

El procesamiento independiente ya admite reservar un pendiente seguro aunque otro documento quede incierto, pero el control de reanudación impide levantar la pausa en ese estado. El editor de nombres exige NO_INICIADO y sólo reconoce el cierre antiguo sin inicio. El documento ya creado no dispone de una reparación de metadatos con comparación actual/esperado desde la interfaz. La recuperación completa no queda cubierta por el despliegue A.

## Capacidades propuestas

1. Diagnóstico de producto sólo lectura, completo por campo y con observación protegida; reutilizar comparador/proyección nativos, sin mutaciones previas de listado.
2. Continuidad independiente con exclusión acreditada: levantar sólo la pausa mediante CAS y auditoría, conservar incertidumbre y omitir recursos no elegibles.
3. Reparación explícita de metadatos textuales del mismo documento, con original/identidad acreditados, allowlist y una transacción de reparación/verificación/confirmación A.
4. Editor conjunto existente que reconozca ambos protocolos canónicos de cierre sin invocación y use capacidad por recurso.
5. Contratos/versiones/lectores/retorno y aceptación integral por interfaz sobre laboratorio autorizado, antes de intervenir76.

## Invariantes que se mantienen

- D-06 estricto: no borrar/atribuir123447 ni declarar COMPLETADO el lote por permitir trabajo o reparar un documento.
- Un intento AUTORIZADO sin retorno, un diario no acreditado, creación desconocida o escritor vivo no se vuelven elegibles por antigüedad.
- La reparación carece de puerto writer; no genera otro documento ni cambia PDF, IDs, origen_doc, manifiesto o huellas históricas.
- Nada de texto libre SQL/tabla/ruta/expected suministrado por el navegador; permisos/sesión/CSRF/contexto y revisiones se revalidan.
- No asumir transacción distribuida o InnoDB de tablas existentes; resolver temprano capacidad y lector físico estable.
- Los cambios manuales reportados por el usuario requieren una nueva observación; no reutilizar ventanas consumidas ni observaciones anteriores como estado actual.

## Implementación y verificación futuras

El documento técnico define P01–P18 con dependencias, alcance y complejidad, y A01–A13 con aceptación observable. Primero se implementa la continuidad para revisión local; la misma entrega integra reparación, codec/auditoría y pruebas reales. No se marcan estas18 tareas como parte de los46/47 ya verificados ni se da por cumplida8.6 mediante una expectativa nueva.

Antes de implementar, promover la decisión a requisitos/escenarios/tareas del cambio con su trazabilidad, revisando especialmente política de pausa independiente, permisos de reparación y protocolos nuevos. Este paso conserva lo desplegado y no altera la aceptación histórica. El trabajo de este turno es el análisis/propuesta que pidió el usuario.
