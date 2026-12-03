# Arranque local de OlivoScan

El lanzador compila la rama local que esté seleccionada. No se necesita hacer merge para ejecutarla.

## Un comando para iniciar

Desde la carpeta del proyecto:

```bash
npm run launch
```

En macOS también puede abrir `Iniciar-OlivoScan.command` con doble clic. La terminal permanece abierta mientras se utiliza la aplicación.

El lanzador verifica Node.js (mínimo 22.12, recomendado 24), instala dependencias si faltan, carga las variables con las mismas reglas de Next.js, comprueba los proveedores sin crear cuentas ni diagnósticos, compila la rama actual, elige un puerto libre entre 3000 y 3010 y abre el navegador cuando la página responde correctamente.

No cambia la rama, no hace pull ni merge, no aplica SQL ni modifica datos remotos. El puerto solicitado explícitamente con `--port 3000` debe estar libre. Ctrl+C detiene el servidor.

## Configuración requerida

Copiar `.env.example` como `.env.local` y completar con los valores del entorno elegido:

- Supabase: URL, clave pública y clave de servidor.
- Cloudinary: cuenta, API key y API secret.
- Gemini: API key y un modelo disponible en ese proyecto.

La clave de servidor de Supabase debe ser distinta de la pública y mantenerse exclusivamente en el servidor. No enviar claves por el chat ni subir `.env.local` a GitHub.

```bash
npm run doctor
```

Las peticiones de Cloudinary utilizan HTTPS mediante `fetch`, manteniendo la firma oficial del SDK para las cargas privadas y la compatibilidad con el proxy del entorno local.

El diagnóstico comprueba el acceso de Supabase y las tablas/columnas de la primera etapa, la conexión con Cloudinary y la disponibilidad del modelo Gemini. No genera inferencias, no carga fotos y no cambia el esquema. No imprime credenciales ni cuerpos de error de los proveedores.

`npm run doctor -- --configuration-only` revisa únicamente los valores locales. Una configuración presente no garantiza que las claves o el esquema sean válidos; el chequeo completo sí intenta conectar con los servicios.

Si falta el esquema, seguir [la guía de migración](migracion-primera-etapa.md) con respaldo y un entorno de revisión identificado. No ejecutar migraciones a ciegas sobre producción.

## Vista de interfaz

En macOS, abrir `Revisar-Interfaz-OlivoScan.command` con doble clic para revisar la interfaz de la rama actual en el puerto 3001. Abre una Terminal que debe permanecer abierta; Ctrl+C detiene la aplicación. Utiliza los servicios reales configurados y no crea datos de prueba.

```bash
npm run launch -- --interface-only
```

Permite abrir la portada cuando todavía faltan servicios. Es un modo explícito de revisión visual: no simula cuentas, permisos, fotografías ni diagnósticos. Sin Supabase configurado, el acceso muestra un aviso y no envía solicitudes al proyecto de ejemplo.

El estado de carga de perfiles permite volver a intentar después de un error de conexión.

`npm run dev` utiliza Webpack y sondeo de archivos para evitar el fallo de FSEvents observado en este Mac. `npm run build` también utiliza Webpack. El lanzador normal compila y ejecuta la versión de producción, sin vigilancia de archivos.

Si las comprobaciones terminan por tiempo de espera del proxy, primero hay que restablecer el acceso de red a Supabase, `api.cloudinary.com` y `generativelanguage.googleapis.com`. Ese fallo no permite concluir que las credenciales sean inválidas. La presencia de `.env.local` por sí sola no valida los proveedores.

El diagnóstico distingue errores DNS y tiempos de espera de las respuestas de los proveedores. Si indica que no pudo resolver el servidor, las credenciales siguen sin validar: comprobar la conexión y la resolución DNS antes de cambiarlas.

## ERR_CONNECTION_REFUSED en 127.0.0.1

Este mensaje significa que no hay un servidor aceptando la conexión en el puerto de la dirección abierta. Antes de cambiar contraseñas o configurar la base de datos:

1. Abrir `Revisar-Interfaz-OlivoScan.command` desde Finder o ejecutar `npm run launch -- --interface-only --port 3001` en la Terminal del Mac, dentro del proyecto.
2. Esperar el mensaje `OlivoScan listo: http://127.0.0.1:3001` y abrir exactamente esa dirección.
3. Mantener esa Terminal abierta mientras se revisa la aplicación. Cerrar el proceso deja de servir la página.
4. Si aparece «El puerto solicitado ya está ocupado», comprobar qué aplicación está usando el puerto antes de detenerla. También se puede ejecutar el lanzador sin `--port` para que elija uno libre; utilizar la dirección que imprima.

En la revisión del 3 de diciembre de 2026, el proceso administrado por el chat se cerró al intentar acceder al dominio configurado de Supabase: su política de red bloqueó esa conexión. El puerto 3001 quedó sin proceso. Es una restricción de esa ejecución, no evidencia de una contraseña incorrecta ni de pérdida de datos. Para usar los proveedores reales, el usuario debe iniciar el lanzador desde su propia Terminal o autorizar esos dominios en el entorno que ejecute el servidor. Reiniciarlo repetidamente dentro de la misma ejecución restringida no resuelve esa causa.

## Revisión y conservación

Desde Revisiones, el propietario o administrador puede revocar el acceso del especialista después de emitida una conclusión. La solicitud queda cancelada y las versiones profesionales permanecen visibles para el propietario.

La implementación de UC-16 utiliza retirada lógica: oculta la muestra, revoca enlaces y cancela las asignaciones; no elimina físicamente la fotografía ni las revisiones. Esta definición coincide con la guía operativa de conservación. La narrativa heredada de borrado físico del SRS Word requiere armonización documental; no debe interpretarse como una eliminación que el programa no realiza.

Las cámaras reales, la configuración de redirecciones de correo de Supabase y la conservación de síntomas necesitan comprobarse con el entorno elegido. Los tests de interfaz usan respuestas simuladas y no prueban que existan credenciales reales ni una precisión superior al 90 %.
