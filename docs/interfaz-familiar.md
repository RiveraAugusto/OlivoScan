# Interfaz familiar, funcionalidad actual

## Cambios de presentación

- Navegación superior en escritorio; menú y accesos inferiores en móvil.
- Resultado con fotografía y tarjeta de diagnóstico en dos columnas desde 800 px; una columna en pantallas menores.
- Confianza visible como porcentaje y barra, sin presentarla como exactitud validada. No se muestra para resultados no reconocidos.
- Severidad con texto y etiqueta; recomendaciones interpretadas como títulos, párrafos y listas sin insertar HTML.
- Acceso directo a analizar otra imagen, PDF y compartición.
- Observaciones del agricultor, ubicación y revisión profesional con autoría/versiones se conservan separadas.
- Datos técnicos de procesamiento bajo un desplegable; advertencias relevantes siguen visibles.

## Catálogo y Supabase

Las cinco fichas del catálogo configurado ya tienen `imagen_referencia_url`: mosca, prays, cochinilla, repilo y hoja sana. Esta actualización muestra las imágenes y habilita su selección en el editor; no duplica fichas ni modifica tratamientos. Solo se admiten referencias locales conocidas. Hoja sana es una referencia comparativa, no una plaga.

Los archivos públicos del catálogo son distintos de las fotografías privadas de muestras. No se revela ninguna URL permanente de una muestra. Las referencias son ilustrativas y deben validarse agronómicamente.

## Ejemplos

`/ejemplos` permite consultar tres presentaciones ficticias: posible afección, sin signos visibles y no reconocido, además de las cinco referencias visuales. Los porcentajes son ejemplos, no mediciones. No crea usuarios, parcelas ni diagnósticos ni envía fotografías a proveedores.

## Ejecución y publicación

La aplicación completa se ejecuta con Next.js y requiere servidor y las variables de `.env.example` en `.env.local`. GitHub aloja el código y sus comprobaciones; GitHub Pages no ejecuta las rutas de servidor de esta aplicación. Para publicar la aplicación completa fuera del equipo se necesita un alojamiento compatible y su configuración, sin cambiar las reglas de acceso.
