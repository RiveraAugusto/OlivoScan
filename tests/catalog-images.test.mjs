import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
import { CATALOG_IMAGES, catalogImage } from '../lib/catalog-images'
describe('referencias del catálogo', () => {
  it('las cinco referencias existentes apuntan a imágenes válidas y a las fichas iniciales', async () => {
    expect(CATALOG_IMAGES).toHaveLength(5)
    const seed = await readFile(
      'supabase/migrations/20261103000100_inicializar_olivoscan.sql',
      'utf8',
    )
    for (const image of CATALOG_IMAGES) {
      expect(seed).toContain(image.src)
      const data = await readFile('public' + image.src)
      const meta = await sharp(data).metadata()
      expect(['png', 'jpeg']).toContain(meta.format)
      expect(meta.width).toBeGreaterThan(0)
      expect(meta.height).toBeGreaterThan(0)
      expect(catalogImage(image.src)).toEqual(image)
    }
  })
  it('rechaza direcciones remotas, rutas privadas y archivos inexistentes', () => {
    for (const src of [
      null,
      '',
      '/images/no-existe.png',
      'https://example.test/x.png',
      '/api/analisis/privada/imagen',
      '/images/../secreto',
    ])
      expect(catalogImage(src)).toBeNull()
  })
})
