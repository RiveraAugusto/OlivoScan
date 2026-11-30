import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { inspectConfiguration } from '../lib/configuration.mjs'
import { pingCloudinary } from '../lib/server/cloudinary-transport.mjs'

export const projectRoot = fileURLToPath(new URL('../', import.meta.url))

function connectionFailureMessage(error) {
  const code = error?.cause?.code || error?.code
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(code)) {
    return 'No se pudo resolver el servidor (DNS). Revise la conexión de red y el DNS; las credenciales no pudieron validarse.'
  }
  if (
    ['TimeoutError', 'AbortError'].includes(error?.name) ||
    ['ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT'].includes(code)
  ) {
    return 'Se agotó el tiempo de conexión. Revise la red, el proxy y la disponibilidad del servicio; las credenciales no pudieron validarse.'
  }
  return 'No se pudo conectar. Revise las credenciales, el servicio y la red.'
}

export function loadProjectEnvironment(development = false) {
  const require = createRequire(import.meta.url)
  const { loadEnvConfig } = require('@next/env')
  loadEnvConfig(projectRoot, development, { info() {}, error() {} })
  return process.env
}

export async function checkServices(values) {
  const { createClient } = await import('@supabase/supabase-js')
  const timedFetch = (url, options = {}) =>
    fetch(url, {
      ...options,
      signal: AbortSignal.timeout(12000),
    })
  const db = createClient(values.NEXT_PUBLIC_SUPABASE_URL, values.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: timedFetch },
  })
  const checks = [
    [
      'Supabase: acceso y esquema',
      async () => {
        const auth = await timedFetch(
          new URL('/auth/v1/settings', values.NEXT_PUBLIC_SUPABASE_URL),
          {
            headers: { apikey: values.NEXT_PUBLIC_SUPABASE_ANON_KEY },
          },
        )
        await auth.body?.cancel()
        if (!auth.ok) return 'No se pudo validar la clave pública de Supabase.'
        const tables = [
          ['usuarios', 'id,rol,gestionar_catalogo'],
          ['analisis', 'id,parcela_id,olivo_id,imagen_privada,procesamiento_imagen,eliminado_en'],
          ['parcelas', 'id,propietario_id,archivada'],
          ['olivos', 'id,parcela_id,archivado'],
          ['solicitudes_revision', 'id,estado,agronomo_id'],
          ['revisiones_agronomicas', 'id,version,revision_anterior_id'],
          ['enlaces_compartidos', 'id,vence_en,revocado_en'],
          ['eventos_auditoria', 'id,accion'],
          ['plagas_catalogo', 'id,nombre,sintomas'],
        ]
        for (const [table, columns] of tables) {
          const { error } = await db.from(table).select(columns).limit(0)
          if (error) {
            if (['42P01', '42703', 'PGRST204', 'PGRST205'].includes(error.code)) {
              return 'Falta el esquema de la primera etapa. Revise docs/migracion-primera-etapa.md antes de aplicar migraciones al entorno elegido.'
            }
            return 'No se pudo verificar Supabase. Revise la clave de servidor, los permisos y la conexión.'
          }
        }
        return null
      },
    ],
    [
      'Cloudinary: almacenamiento privado',
      async () => {
        const response = await pingCloudinary(values)
        return response.status === 'ok' ? null : 'Cloudinary no confirmó la conexión.'
      },
    ],
    [
      'Gemini: modelo disponible',
      async () => {
        const model = values.GEMINI_MODEL || 'gemini-3.5-flash-lite'
        const response = await timedFetch(
          'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model),
          { headers: { 'x-goog-api-key': values.GEMINI_API_KEY } },
        )
        await response.body?.cancel()
        return response.ok
          ? null
          : 'Revise GEMINI_API_KEY y que GEMINI_MODEL esté disponible en ese proyecto.'
      },
    ],
  ]
  return Promise.all(
    checks.map(async ([service, check]) => {
      try {
        const message = await check()
        return { service, ok: !message, message }
      } catch (error) {
        return {
          service,
          ok: false,
          message: connectionFailureMessage(error),
        }
      }
    }),
  )
}

export async function runDoctor({ network = true, development = false, log = console.log } = {}) {
  let values
  try {
    values = loadProjectEnvironment(development)
  } catch {
    log('No se pudieron cargar las dependencias de Next.js. Ejecute npm ci antes de continuar.')
    return false
  }
  const report = inspectConfiguration(values)
  if (!report.ready) {
    log('OlivoScan todavía no está configurado para usar los servicios reales.')
    log('Complete ' + path.join(projectRoot, '.env.local') + ' a partir de .env.example.')
    if (report.missing.length) log('Variables pendientes: ' + report.missing.join(', '))
    if (report.invalid.length) log('Variables que debe revisar: ' + report.invalid.join(', '))
    log(
      'La clave de servidor de Supabase debe ser distinta de la clave pública. No comparta las claves en el chat ni en GitHub.',
    )
    return false
  }
  log('Configuración presente. Las credenciales no se muestran.')
  if (!network) return true
  const services = await checkServices(values)
  for (const result of services) {
    log(
      (result.ok ? 'OK: ' : 'PENDIENTE: ') +
        result.service +
        (result.message ? ' — ' + result.message : ''),
    )
  }
  return services.every((result) => result.ok)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runDoctor({
    network: !process.argv.includes('--configuration-only'),
    development: process.argv.includes('--development'),
  })
    .then((ok) => {
      process.exitCode = ok ? 0 : 1
    })
    .catch(() => {
      console.error('No se pudo completar la comprobación. No se modificó ningún servicio.')
      process.exitCode = 1
    })
}
