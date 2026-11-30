import { describe, it, expect, vi, afterEach } from 'vitest'
import { v2 as cloudinary } from 'cloudinary'
import {
  pingCloudinary,
  signedCloudinaryRequest,
  cloudinaryResource,
} from '../lib/server/cloudinary-transport.mjs'
afterEach(() => vi.unstubAllGlobals())
const values = {
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: 'test-key',
  CLOUDINARY_API_SECRET: 'secret-for-unit-test',
}
describe('Almacenamiento firmado mediante HTTPS', () => {
  it('consulta recursos únicamente en la API de Cloudinary y codifica el identificador', async () => {
    const request = vi.fn(async () => Response.json({ type: 'authenticated' }))
    vi.stubGlobal('fetch', request)
    await cloudinaryResource(values, 'olivoscan/privadas/muestra', 'authenticated')
    expect(request.mock.calls[0][0]).toBe(
      'https://api.cloudinary.com/v1_1/test-cloud/resources/image/authenticated/olivoscan%2Fprivadas%2Fmuestra',
    )
    await expect(cloudinaryResource(values, 'muestra', 'otro')).rejects.toThrow(
      'Recurso no válido.',
    )
    expect(request).toHaveBeenCalledTimes(1)
  })
  it('firma la carga autenticada sin enviar el secreto en el formulario', async () => {
    cloudinary.config({
      cloud_name: values.CLOUDINARY_CLOUD_NAME,
      api_key: values.CLOUDINARY_API_KEY,
      api_secret: values.CLOUDINARY_API_SECRET,
      secure: true,
    })
    const request = vi.fn(async () =>
      Response.json({ type: 'authenticated', public_id: 'olivoscan/privadas/test' }),
    )
    vi.stubGlobal('fetch', request)
    await signedCloudinaryRequest(
      cloudinary,
      'upload',
      { type: 'authenticated', public_id: 'olivoscan/privadas/test', overwrite: false },
      Buffer.from('jpeg-test'),
    )
    const [url, options] = request.mock.calls[0]
    expect(url).toBe('https://api.cloudinary.com/v1_1/test-cloud/image/upload')
    const fields = Object.fromEntries(options.body.entries())
    expect(fields.type).toBe('authenticated')
    expect(fields.overwrite).toBe('false')
    expect(fields.file.type).toBe('image/jpeg')
    expect(fields.signature).toBe(
      cloudinary.utils.api_sign_request(
        {
          type: 'authenticated',
          public_id: 'olivoscan/privadas/test',
          overwrite: false,
          timestamp: Number(fields.timestamp),
        },
        values.CLOUDINARY_API_SECRET,
      ),
    )
    expect(JSON.stringify(fields)).not.toContain(values.CLOUDINARY_API_SECRET)
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })
  it('comprueba el proveedor sin mostrar sus claves', async () => {
    const request = vi.fn(async () => Response.json({ status: 'ok' }))
    vi.stubGlobal('fetch', request)
    expect((await pingCloudinary(values)).status).toBe('ok')
    expect(request.mock.calls[0][0]).toBe('https://api.cloudinary.com/v1_1/test-cloud/ping')
  })
  it('oculta los errores del proveedor y conserva el tipo privado al limpiar una carga', async () => {
    cloudinary.config({
      cloud_name: values.CLOUDINARY_CLOUD_NAME,
      api_key: values.CLOUDINARY_API_KEY,
      api_secret: values.CLOUDINARY_API_SECRET,
      secure: true,
    })
    const request = vi.fn(async () =>
      Response.json({ error: { message: 'PROVIDER_SECRET' } }, { status: 503 }),
    )
    vi.stubGlobal('fetch', request)
    await expect(
      signedCloudinaryRequest(cloudinary, 'destroy', {
        type: 'authenticated',
        public_id: 'olivoscan/privadas/test',
        invalidate: true,
      }),
    ).rejects.toThrow('No se pudo completar la operación de almacenamiento privado.')
    expect(request.mock.calls[0][1].body.get('type')).toBe('authenticated')
    expect(request.mock.calls[0][1].body.has('file')).toBe(false)
  })
})
