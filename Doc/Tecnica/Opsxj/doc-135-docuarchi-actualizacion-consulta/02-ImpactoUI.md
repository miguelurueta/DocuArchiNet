# DOC-135 — Impacto UI

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Superficies UI

WebFormDaPrincipal mantiene tabla table_consulta_gabinete, consulta general/avanzada, modales, visor, iframe, versiones y acciones. Cambios visibles: modos de texto explicitos, siguiente/anterior con paginas 50/100, seleccion de pagina y alcance de exportacion. Mostrar estados loading/ready/empty/error y fin de resultados sin inventar totales. Limpiar seleccion al cambiar consulta/pagina/orden/gabinete y preservar foco/teclado.

Controles sensibles: textBox_buequeda_general_gabinete, consulta_gabinete, modal_option_search_gabinete, botones de actualizar/eliminar, btn_dow_load_gabonete y clases de operateEvents. Confirmar IDs del HTML renderizado; los 74 IDs unicos del ASPX estatico no certifican controles dinamicos.

## Validacion visual

La evidencia de aceptacion requiere navegador real, capturas saneadas y version candidata identificada: carga, modales, respuestas tardias, paginacion, errores, detalle, descarga XLSX y acciones de fixtures. No ejecutada en este refinamiento. Un DOM simulado solo acredita reproduccion complementaria. Revisar consola, red, Enter/postback parcial, resize, foco, limpieza de spinner y fallos de dependencias externas.

## Consumidores compartidos

ASMXClient: Gabinetes, Radicacion Entrante y Workflow. BootstrapTable: 13 ASPX; table_boot_config: 14. La lista completa se genera desde Git y cargas dinamicas al implementar. Familias: Gabinetes, Produccion, Correspondencia, dos paginas de Migracion, Consulta Publica, Radicacion Simplificada, RUES, tres paginas de Radicacion y Workflow. WorkflowConsultaTareas es consumidor adicional del exportador. Cambiar un helper exige probar sus consumidores; el enfoque preferido usa adaptadores locales. Doble inclusion de general_code_java y varias versiones jQuery UI se retiran solo con caracterizacion, no por limpieza cosmetica.
