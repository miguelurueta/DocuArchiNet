# Autocomplete controlado en búsqueda general — DOC-135 / 16.43

Fecha: 2026-12-19. Corrección autorizada tras analizar la grabación 120243-pruebas-mojoradas. Solo presentación de Gabinetes y pruebas locales; no despliegue ni nueva ejecución autenticada.

## Diagnóstico y cambio

El video muestra ofertas incompatibles con el campo y el mínimo: razón social bajo Matrícula (7–9 s), 500210 al escribir 501 mientras el aviso pide cuatro caracteres (15–17 s). El origen más probable es el historial/popup nativo: general usaba datalist y no desactivaba autocomplete, mientras avanzada ya tenía listbox controlado. No hubo captura de Network/DOM productiva para atribuir cada oferta definitivamente.

WebFormDaPrincipal.js configura presentation=listbox en el binder general existente. El ASPX desactiva autocomplete desde el HTML inicial, conserva firma UTF-8 y directiva ResponseEncoding; estilos limitados a #consulta_gabinete dan anclaje, scroll, ajuste de línea y selección visible. El datalist sigue disponible para consumidores anteriores del binder; esta pantalla ya no lo crea. No se agregan librerías o controles de servidor.

El aviso pasa inmediatamente a «Preparando sugerencias…» cuando el término cumple los requisitos; después de los 300 ms pasa a «Buscando sugerencias…». Así no conserva «Escribe al menos 4 caracteres» o un resultado anterior durante la espera. Se conservan campo obligatorio, cuatro caracteres, 15 opciones, Prefijo, cancelación y comprobaciones de gabinete/generación/secuencia/campo/término. Los modos documentales permanecen independientes.

## Teclado y selección

- General: flechas destacan una opción; Enter la confirma y ejecuta una consulta. El manejador del listbox se registra en captura y consume ese evento antes del manejador general que ya existía.
- Sin opción destacada, incluso con lista visible, Enter consulta el texto escrito mediante el manejador general. Nunca reemplaza silenciosamente ese criterio por la primera oferta.
- Puntero confirma la opción; Tab/blur cierran sin elegir ni consultar. Escape cierra sugerencias sin cerrar la consulta. Buscar usa el criterio escrito y el loading documental cancela las sugerencias.
- Avanzada conserva su comportamiento: elegir rellena el campo y Buscar aplica los filtros; Enter del listbox no genera postback.
- Contraer/cerrar retira el binder; expandir lo recrea una vez. Dispose conserva el atributo autocomplete previo, incluido off definido por el ASPX.

Las versiones del client y WebFormDaPrincipal cambian a 20261219-doc135-listbox1; el validador de paquete exige esas referencias.

## Evidencia

Pasada final: 104 pruebas Node/Chromium PASS, cero fallos y cero omitidas, con este comando:

```text
node --test --test-concurrency=1 tests/doc135-consulta-gabinete-ui.test.cjs tests/doc135-gabinete-lifecycle.browser.test.cjs tests/doc135-advanced-search.browser.test.cjs
```

Las cinco pruebas dirigidas finales son un subconjunto y no se suman a las 104. La corrida intermedia de 88 pruebas se conserva como antecedente, tampoco se suma. Syntax check de ambos JS y git diff --check pasan. validateProject verifica 13 Compile/18 Content y las versiones nuevas. El ASPX conserva firma EF BB BF. No se recompilo ni genero un nuevo paquete binario para este cambio de presentacion.

Las cinco regresiones nuevas están en las suites UI/ciclo de vida existentes. El fixture abre mediante EventSolicitiaFormularioConsulta real y utiliza sus manejadores/estado/tabla/modal; solo autorización, esquema y transporte son sintéticos. Verifica mínimo, aviso inmediato, campo actual/respuesta anterior, prefijo, flechas/Enter sin duplicados, texto libre con lista sin destacar y sin resultados, puntero, Tab/Escape, Buscar y colapso repetido a 1280x900 y 390x844. Las pruebas nativas anteriores del binder se conservan como compatibilidad, no como evidencia de presentación general final.

Las regresiones se reprodujeron antes de corregir. Una corrida intermedia detectó que el fixture nuevo no inicializaba los eventos del botón Buscar; se completó con InitEventPage real y límites visuales de progreso, sin sustituir la búsqueda. Este fallo del arnés se distingue del producto.

Se revisaron visualmente dos capturas sintéticas locales en C:/Users/maum_/source/repos/.tmp/doc135-suggestions-1280.png y doc135-suggestions-390.png. Los assets externos están bloqueados: sus iconos ausentes no acreditan fidelidad productiva. No se midieron SQL, carga, zoom nativo nuevo, login/IIS ni producción. Sin cambios de SQL, tablas, almacenamiento, framework, configuración global o instalación de DLL. Los pendientes integrales anteriores de DOC-135 conservan su estado.
