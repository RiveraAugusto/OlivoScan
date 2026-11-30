import { createClient } from '@supabase/supabase-js'
import { hasPublicConfiguration } from './configuration.mjs'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
export const supabaseConfigurado = hasPublicConfiguration(url, key)

// The fallback permits static builds. AuthProvider prevents requests until configured.
export const supabase = createClient(
  supabaseConfigurado ? url : 'https://placeholder-project.supabase.co',
  supabaseConfigurado ? key : 'placeholder-key',
)
