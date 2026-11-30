import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkServices } from '../scripts/doctor.mjs'

afterEach(() => vi.unstubAllGlobals())

const values = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://project.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-test-value',
  SUPABASE_SERVICE_ROLE_KEY: 'private-server-test-value',
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: 'private-key-test-value',
  CLOUDINARY_API_SECRET: 'private-secret-test-value',
  GEMINI_API_KEY: 'private-gemini-test-value',
}

describe('Diagnóstico de conexiones reales', () => {
  it('identifica un fallo DNS en los tres servicios sin divulgar el error original', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed: private-secret-test-value', {
          cause: Object.assign(new Error('provider internals'), { code: 'ENOTFOUND' }),
        })
      }),
    )
    const report = await checkServices(values)
    expect(report).toHaveLength(3)
    for (const result of report) {
      expect(result.ok).toBe(false)
      expect(result.message).toContain('(DNS)')
      expect(result.message).toContain('las credenciales no pudieron validarse')
    }
    expect(JSON.stringify(report)).not.toContain('private-secret-test-value')
    expect(JSON.stringify(report)).not.toContain('provider internals')
  })

  it('distingue un tiempo de espera de un rechazo de credenciales', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('private-gemini-test-value', 'TimeoutError')
      }),
    )
    const report = await checkServices(values)
    for (const result of report) {
      expect(result.ok).toBe(false)
      expect(result.message).toContain('Se agotó el tiempo de conexión')
    }
    expect(JSON.stringify(report)).not.toContain('private-gemini-test-value')
  })

  it('mantiene los rechazos HTTP separados de los fallos DNS y oculta sus cuerpos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('private-server-test-value', { status: 401 })),
    )
    const report = await checkServices(values)
    expect(report.every((result) => !result.ok)).toBe(true)
    expect(report[0].message).toContain('clave pública de Supabase')
    expect(report[2].message).toContain('GEMINI_API_KEY')
    expect(JSON.stringify(report)).not.toContain('(DNS)')
    expect(JSON.stringify(report)).not.toContain('private-server-test-value')
  })
})
