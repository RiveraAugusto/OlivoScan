import { describe, it, expect } from 'vitest'
import {
  inspectConfiguration,
  hasPublicConfiguration,
  REQUIRED_VARIABLES,
} from '../lib/configuration.mjs'

describe('Arranque y configuración', () => {
  it('identifica todos los servicios pendientes sin inventar configuración', () => {
    const report = inspectConfiguration({})
    expect(report.ready).toBe(false)
    expect(report.publicReady).toBe(false)
    expect(report.missing).toEqual(REQUIRED_VARIABLES)
  })
  it('rechaza los valores de ejemplo y las URLs públicas inseguras', () => {
    expect(hasPublicConfiguration('https://tu-proyecto.supabase.co', 'tu-anon-key')).toBe(false)
    expect(
      hasPublicConfiguration('https://placeholder-project.supabase.co', 'placeholder-key'),
    ).toBe(false)
    expect(hasPublicConfiguration('http://remote.example.test', 'configured')).toBe(false)
    expect(hasPublicConfiguration('incorrecta', 'configured')).toBe(false)
  })
  it('permite Supabase local o HTTPS y no confunde acceso público con configuración completa', () => {
    expect(hasPublicConfiguration('http://localhost:54321', 'configured')).toBe(true)
    const report = inspectConfiguration({
      NEXT_PUBLIC_SUPABASE_URL: 'https://project.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-value',
    })
    expect(report.publicReady).toBe(true)
    expect(report.ready).toBe(false)
    expect(report.missing).toContain('GEMINI_API_KEY')
  })
  it('no acepta usar la clave pública como clave de servidor ni divulga valores', () => {
    const values = Object.fromEntries(
      REQUIRED_VARIABLES.map((name) => [name, 'private-value-' + name]),
    )
    values.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co'
    values.SUPABASE_SERVICE_ROLE_KEY = values.NEXT_PUBLIC_SUPABASE_ANON_KEY
    const report = inspectConfiguration(values)
    expect(report.invalid).toContain('SUPABASE_SERVICE_ROLE_KEY')
    expect(JSON.stringify(report)).not.toContain('private-value-')
  })
})
