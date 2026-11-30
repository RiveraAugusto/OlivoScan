// Server and local CLI only. Keep credentials out of client imports and error messages.
export async function pingCloudinary(values) {
  const response = await fetch(
    'https://api.cloudinary.com/v1_1/' + encodeURIComponent(values.CLOUDINARY_CLOUD_NAME) + '/ping',
    {
      headers: {
        Authorization:
          'Basic ' +
          Buffer.from(values.CLOUDINARY_API_KEY + ':' + values.CLOUDINARY_API_SECRET).toString(
            'base64',
          ),
      },
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    },
  )
  if (!response.ok) {
    await response.body?.cancel()
    throw new Error('Cloudinary no confirmó la conexión.')
  }
  const payload = await response.json()
  if (payload.status !== 'ok') throw new Error('Cloudinary no confirmó la conexión.')
  return payload
}

export async function cloudinaryResource(values, publicId, type) {
  if (!['upload', 'authenticated'].includes(type) || !publicId)
    throw new Error('Recurso no válido.')
  const response = await fetch(
    'https://api.cloudinary.com/v1_1/' +
      encodeURIComponent(values.CLOUDINARY_CLOUD_NAME) +
      '/resources/image/' +
      type +
      '/' +
      encodeURIComponent(publicId),
    {
      headers: {
        Authorization:
          'Basic ' +
          Buffer.from(values.CLOUDINARY_API_KEY + ':' + values.CLOUDINARY_API_SECRET).toString(
            'base64',
          ),
      },
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    },
  )
  if (!response.ok) {
    await response.body?.cancel()
    throw new Error('No se pudo verificar el recurso de almacenamiento.')
  }
  return response.json()
}

export async function signedCloudinaryRequest(
  client,
  action,
  parameters,
  image,
  mimeType = 'image/jpeg',
) {
  if (!['upload', 'destroy'].includes(action))
    throw new Error('Operación de almacenamiento no válida.')
  const fields = client.utils.sign_request({
    ...parameters,
    timestamp: Math.floor(Date.now() / 1000),
  })
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) form.append(key, String(value))
  }
  if (image)
    form.append(
      'file',
      new Blob([image], { type: mimeType }),
      'muestra.' + (mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'),
    )
  try {
    const response = await fetch(client.utils.api_url(action, { resource_type: 'image' }), {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(action === 'upload' ? 30000 : 15000),
      cache: 'no-store',
    })
    if (!response.ok) {
      await response.body?.cancel()
      throw new Error('Respuesta no válida')
    }
    const payload = await response.json()
    if (payload.error) throw new Error('Respuesta no válida')
    return payload
  } catch {
    throw new Error('No se pudo completar la operación de almacenamiento privado.')
  }
}
