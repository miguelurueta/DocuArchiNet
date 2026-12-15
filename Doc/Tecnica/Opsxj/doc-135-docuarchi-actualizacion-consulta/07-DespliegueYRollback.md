# DOC-135 — Despliegue y rollback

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

Este es un plan de despliegue; no se compilo ni publico producto durante el refinamiento. La sincronizacion de Git y los commits documentales no equivalen a desplegar la aplicacion.
