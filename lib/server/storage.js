import 'server-only'
import { v2 as cloudinary } from 'cloudinary'
import { randomUUID } from 'node:crypto'
import { HttpError, noStore } from './http'
import { signedCloudinaryRequest } from './cloudinary-transport.mjs'
function client() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET)
    throw new HttpError(503, 'El almacenamiento privado no está configurado.')
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  })
  return cloudinary
}
export async function uploadPrivateImage(buffer) {
  let result
  try {
    result = await signedCloudinaryRequest(
      client(),
      'upload',
      {
        type: 'authenticated',
        public_id: 'olivoscan/privadas/' + randomUUID(),
        overwrite: false,
      },
      buffer,
    )
  } catch {
    throw new HttpError(
      503,
      'No se pudo guardar la fotografía privada. Conserve la imagen e inténtelo nuevamente.',
    )
  }
  if (result.type !== 'authenticated')
    throw new HttpError(503, 'No se pudo confirmar la protección de la imagen.')
  return result.public_id
}
export async function removePrivateImage(publicId) {
  try {
    await signedCloudinaryRequest(client(), 'destroy', {
      public_id: publicId,
      type: 'authenticated',
      invalidate: true,
    })
  } catch {
    console.error('[OlivoScan] Limpieza de almacenamiento pendiente')
  }
}
export async function deliverPrivateImage(publicId) {
  if (!publicId || !publicId.startsWith('olivoscan/'))
    throw new HttpError(404, 'La imagen no está disponible.')
  const url = client().utils.private_download_url(publicId, 'jpg', {
    resource_type: 'image',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 60,
    attachment: false,
  })
  let response
  try {
    response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) })
  } catch {
    throw new HttpError(503, 'La imagen no está disponible temporalmente.')
  }
  if (!response.ok) throw new HttpError(404, 'La imagen no está disponible.')
  const reader = response.body.getReader(),
    parts = []
  let bytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.length
      if (bytes > 10 * 1024 * 1024) {
        await reader.cancel()
        throw new HttpError(413, 'La imagen excede el tamaño admitido.')
      }
      parts.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }
  const blob = Buffer.concat(parts)
  return new Response(blob, {
    headers: { ...noStore, 'Content-Type': 'image/jpeg', 'Content-Disposition': 'inline' },
  })
}
