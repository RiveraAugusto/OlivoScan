# Arranque local de OlivoScan

La rama de trabajo es `codex/primera-etapa-olivoscan`. No se necesita hacer merge para ejecutarla.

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

```bash
npm run launch -- --interface-only
```

Permite abrir la portada cuando todavía faltan servicios. Es un modo explícito de revisión visual: no simula cuentas, permisos, fotografías ni diagnósticos. Sin Supabase configurado, el acceso muestra un aviso y no envía solicitudes al proyecto de ejemplo.

El estado de carga de perfiles permite volver a intentar después de un error de conexión.

`npm run dev` utiliza Webpack y sondeo de archivos para evitar el fallo de FSEvents observado en este Mac. `npm run build` también utiliza Webpack. El lanzador normal compila y ejecuta la versión de producción, sin vigilancia de archivos.

Si las comprobaciones terminan por tiempo de espera del proxy, primero hay que restablecer el acceso de red a Supabase, `api.cloudinary.com` y `generativelanguage.googleapis.com`. Ese fallo no permite concluir que las credenciales sean inválidas. La presencia de `.env.local` por sí sola no valida los proveedores.

El diagnóstico distingue errores DNS y tiempos de espera de las respuestas de los proveedores. Si indica que no pudo resolver el servidor, las credenciales siguen sin validar: comprobar la conexión y la resolución DNS antes de cambiarlas.

## Revisión y conservación

Desde Revisiones, el propietario o administrador puede revocar el acceso del especialista después de emitida una conclusión. La solicitud queda cancelada y las versiones profesionales permanecen visibles para el propietario.

La implementación de UC-16 utiliza retirada lógica: oculta la muestra, revoca enlaces y cancela las asignaciones; no elimina físicamente la fotografía ni las revisiones. Esta definición coincide con la guía operativa de conservación. La narrativa heredada de borrado físico del SRS Word requiere armonización documental; no debe interpretarse como una eliminación que el programa no realiza.

Las cámaras reales, la configuración de redirecciones de correo de Supabase y la conservación de síntomas necesitan comprobarse con el entorno elegido. Los tests de interfaz usan respuestas simuladas y no prueban que existan credenciales reales ni una precisión superior al 90 %.
