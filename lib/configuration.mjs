export const REQUIRED_VARIABLES = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'GEMINI_API_KEY',
]

export function isConfiguredValue(value) {
  return (
    typeof value === 'string' &&
    !!value.trim() &&
    !/placeholder|tu-proyecto[.]supabase[.]co|your-project|^tu[-_]|^your[-_]|^replace[-_]|^changeme$|^<.*>$/i.test(
      value.trim(),
    )
  )
}

export function hasPublicConfiguration(url, key) {
  if (!isConfiguredValue(url) || !isConfiguredValue(key)) return false
  try {
    const parsed = new URL(url)
    return (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname))
    )
  } catch {
    return false
  }
}

export function inspectConfiguration(values) {
  const missing = REQUIRED_VARIABLES.filter((name) => !isConfiguredValue(values[name]))
  const invalid = []
  if (
    isConfiguredValue(values.NEXT_PUBLIC_SUPABASE_URL) &&
    !hasPublicConfiguration(values.NEXT_PUBLIC_SUPABASE_URL, 'configured')
  ) {
    invalid.push('NEXT_PUBLIC_SUPABASE_URL')
  }
  if (
    isConfiguredValue(values.SUPABASE_SERVICE_ROLE_KEY) &&
    values.SUPABASE_SERVICE_ROLE_KEY === values.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    invalid.push('SUPABASE_SERVICE_ROLE_KEY')
  }
  return {
    ready: missing.length === 0 && invalid.length === 0,
    publicReady: hasPublicConfiguration(
      values.NEXT_PUBLIC_SUPABASE_URL,
      values.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
    missing,
    invalid,
  }
}
