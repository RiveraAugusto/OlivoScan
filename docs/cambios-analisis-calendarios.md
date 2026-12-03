# Restauración de análisis y calendarios de plagas

## Qué se recuperó

La captura corresponde a una muestra desplegada en **Historial**. La tarjeta vuelve a presentar la fotografía, el diagnóstico, fecha, severidad y confianza; debajo aparecen los botones para desplegar, exportar PDF, compartir y retirar. Al desplegarla se muestran, en este orden:

1. **Descripción del diagnóstico** (`descripcion`).
2. **Notas de campo registradas** (`notas`); si están vacías aparece «No se registraron notas de campo para esta evaluación».
3. **Recomendaciones de tratamiento generadas por IA** (`recomendacion`), conservando el texto guardado completo, con desplazamiento si es largo.

La parcela y el olivo se añaden al encabezado. La misma lectura de tres secciones aparece en el detalle del análisis. Los encabezados se presentan en mayúsculas mediante CSS. El Markdown del tratamiento se convierte en títulos, listas y negritas legibles.

En **Catálogo de plagas**, cada ficha recupera las pestañas General, Síntomas y entorno y Tratamiento. General contiene un calendario de doce meses. Se marcan únicamente los meses que ya están registrados en `meses_riesgo`, y se distingue el mes actual. No se calcula una predicción nueva ni se alteran los datos agronómicos.

## Código modificado en este cambio

| Archivo                                        | Responsabilidad y explicación para exponer                                                                                                                                                                                                           |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/historial/HistoryAnalysisCard.jsx` | Nueva tarjeta desplegable. `expanded` controla la lectura; `onSelect` mantiene la comparación. `download()` utiliza el generador PDF existente. `withdraw()` llama a la retirada lógica existente. Compartir y retirar sólo aparecen al propietario. |
| `components/historial/HistoryBrowser.jsx`      | Sustituye la lista de resúmenes por las tarjetas anteriores. Conserva consultas, filtros, paginación y selección.                                                                                                                                    |
| `components/analisis/AnalysisDetails.jsx`      | Componente reutilizable para las tres secciones. Recibe `analysis`, muestra los campos persistidos y resuelve los textos vacíos. En vistas compartidas respeta los campos que el servidor autorizó.                                                  |
| `components/analisis/ResultContent.jsx`        | Integra `AnalysisDetails` en el resultado. Mantiene foto, confianza, parcela, estado de revisión y metadatos existentes.                                                                                                                             |
| `components/catalogo/CatalogoFichaPlaga.jsx`   | Organiza cada plaga en tres pestañas. La pestaña activa se guarda con `useState`; admite teclado y relaciones ARIA. Las acciones de edición conservan `canEdit`.                                                                                     |
| `components/catalogo/PlagaCalendar.jsx`        | Dibuja los doce meses y sus estados marcado/actual, además de la leyenda y el caso sin meses registrados.                                                                                                                                            |
| `lib/catalog-calendar.js`                      | `calendarMonths()` normaliza mayúsculas, tildes y espacios, elimina duplicaciones en la selección de meses y conserva el orden anual. No añade meses por inferencia.                                                                                 |
| `app/catalogo/page.jsx`                        | Integra las fichas recuperadas; mantiene buscador, aviso estacional, editor y permisos existentes.                                                                                                                                                   |
| `app/globals.css`                              | Estilos de tarjetas, campos, herramientas, pestañas y calendario. Incluye adaptación móvil y estados de foco/oculto.                                                                                                                                 |
| `tests/catalog-calendar.test.mjs`              | Verifica los doce meses, normalización, meses inválidos y entrada vacía.                                                                                                                                                                             |
| `tests/browser/restored-analysis.spec.mjs`     | Comprueba expansión, campos, selección, descarga PDF, parcela, doce meses, pestañas por teclado y accesibilidad; genera capturas con datos de prueba.                                                                                                |

## Cómo encaja el módulo de parcelas ya implementado

Estos archivos ya existían; el cambio visual los conserva y muestra su información:

| Archivo existente                         | Papel en el flujo                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `components/parcelas/SelectorParcela.jsx` | Consulta parcelas activas y después los olivos de la parcela elegida; cambia la selección de olivo al cambiar de parcela.            |
| `components/analisis/AnalysisForm.jsx`    | Incluye la parcela y el olivo opcional en el formulario del análisis junto con la fotografía.                                        |
| `app/api/analisis/route.js`               | Valida identificadores y acceso a la parcela; verifica que el olivo pertenezca a ella antes de guardar el análisis.                  |
| `lib/server/analisis.js`                  | Recupera y serializa los campos del análisis y sus relaciones de parcela/olivo; mantiene la dirección de acceso privado a la imagen. |
| `app/api/historial/route.js`              | Devuelve el historial filtrado y permite la retirada lógica autorizada.                                                              |
| `app/analisis/[id]/page.jsx`              | Conserva la asociación de parcela/olivo, observaciones y revisión del análisis.                                                      |
| `app/api/catalogo/route.js`               | Conserva la validación del catálogo y los permisos de edición existentes.                                                            |

No se añade una migración ni tablas para esta restauración de interfaz. El diagnóstico y el tratamiento recuperados proceden de los campos existentes; mostrar una muestra histórica no vuelve a llamar a Gemini.

## Recorrido de los datos

- **Nuevo análisis:** formulario → selección de parcela/olivo → API valida pertenencia y procesa la imagen → persistencia → resultado con las tres secciones.
- **Historial:** API devuelve muestras con parcela/olivo → `HistoryBrowser` → `HistoryAnalysisCard` → botón de desplegar → `AnalysisDetails` → contenido guardado.
- **Plagas:** API del catálogo → ficha → `PlagaCalendar` → `calendarMonths(meses_riesgo, mesActual)` → doce casillas con sólo los meses registrados resaltados.

`RecommendationContent` y su analizador existente presentan Markdown sin insertar HTML arbitrario. La imagen mantiene la descarga autenticada. Compartir sigue utilizando enlaces revocables. Retirar conserva la trazabilidad de la muestra.

## Guion para la exposición

«Restauré la lectura del análisis que ya conocía el usuario: descripción, notas de campo y tratamiento generado por IA. Extraje esas tres secciones a `AnalysisDetails`, de manera que historial y resultado usan el mismo componente y no se desalinean. La tarjeta de historial controla únicamente su expansión y sus acciones; las consultas y permisos se mantienen en los servicios existentes.

La incorporación de parcelas es un dato de contexto del análisis. El formulario envía la parcela y, opcionalmente, el olivo. El servidor valida la pertenencia y el historial muestra la relación que recibió, sin duplicar entidades ni modificar el diagnóstico original.

En el catálogo recuperé las pestañas y el calendario anual de cada plaga. El calendario lee `meses_riesgo`: normaliza los nombres y marca los meses registrados; no inventa una predicción. Separé el cálculo de meses del componente visual para poder comprobarlo con pruebas unitarias. Las pruebas de navegador revisan la vista móvil, el tratamiento, el PDF, la selección y la navegación por teclado.»

## Validación y alcance

Las capturas automatizadas usan datos de prueba identificables, sin crear muestras ni modificar tratamientos de producción. La validación de interfaz no reemplaza la comprobación de disponibilidad de Supabase, Cloudinary y Gemini. Los resultados concretos de calidad y navegador quedan en la ejecución de GitHub Actions de la rama de este cambio.
