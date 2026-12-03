import { test, expect, id, sample } from './fixtures.mjs'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'

test('diagnóstico familiar conserva foto privada, confianza y recomendaciones en todos los tamaños', async ({
  page,
  setup,
}, testInfo) => {
  await setup()
  await page.route('**/api/analisis/' + id, (route) =>
    route.fulfill({
      json: {
        datos: {
          ...sample,
          imagen_url: '/api/analisis/' + id + '/imagen',
          plaga_detectada: 'Repilo del olivo',
          estado_diagnostico: 'posible_afeccion',
          severidad: 'moderado',
          confianza: 81.3,
          recomendacion:
            '### Observación en campo\n- Revisar otras hojas.\n- Registrar **los síntomas**.\n### Revisión profesional\nConsultar a un especialista.',
        },
        error: null,
      },
    }),
  )
  await page.route('**/api/analisis/' + id + '/imagen', async (route) => {
    expect(route.request().headers().authorization).toMatch(/^Bearer /)
    return route.fulfill({
      contentType: 'image/png',
      body: await readFile('public/images/repilo_olivo.png'),
    })
  })
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/analisis/' + id)
    await expect(page.getByRole('heading', { name: 'Repilo del olivo', exact: true })).toBeVisible()
    const photo = page.getByAltText('Fotografía analizada de la muestra de olivo')
    await expect(photo).toBeVisible()
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '81.3')
    await expect(
      page.getByRole('heading', { name: 'Observación en campo', exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Registrar los síntomas.' }),
    ).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(
      false,
    )
    const photoBox = await photo.boundingBox(),
      summaryBox = await page.getByRole('region', { name: 'Resumen del diagnóstico' }).boundingBox()
    if (width >= 1024) expect(summaryBox.x).toBeGreaterThan(photoBox.x + photoBox.width - 1)
    else expect(summaryBox.y).toBeGreaterThan(photoBox.y)
    if ([390, 1440].includes(width)) {
      expect(
        (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
          .violations,
      ).toEqual([])
      await testInfo.attach('diagnostico-' + width, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      })
    }
  }
})

test('ejemplos públicos no escriben registros, no confunden incertidumbre con salud y muestran cinco imágenes', async ({
  page,
}) => {
  const writes = []
  page.on('request', (req) => {
    if (req.url().includes('/api/') && req.method() !== 'GET') writes.push(req.url())
  })
  await page.goto('/ejemplos')
  await expect(page.getByText('Demostración educativa.', { exact: false })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Repilo del olivo', exact: true })).toBeVisible()
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(
      false,
    )
  }
  await expect(page.locator('.reference-gallery img')).toHaveCount(5)
  for (const image of await page.locator('.reference-gallery img').all()) {
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true)
  }
  await page.getByLabel('Elegir ejemplo').selectOption('incierta')
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await expect(
    page.getByText('Esto no significa que el olivo esté sano.', { exact: false }),
  ).toBeVisible()
  expect(writes).toEqual([])
})

test('catálogo muestra la imagen almacenada y permite elegir otra sin cambiar el permiso de edición', async ({
  page,
  setup,
}) => {
  await setup('agronomo')
  let saved
  const ficha = {
    id,
    nombre: 'Repilo del olivo',
    descripcion: 'Ficha de referencia',
    sintomas: 'Manchas circulares',
    condiciones: 'Consultar especialista',
    tratamiento_quimico: 'Consultar especialista',
    tratamiento_organico: 'Inspección del cultivo',
    meses_riesgo: [],
    imagen_referencia_url: '/images/repilo_olivo.png',
  }
  await page.route('**/api/catalogo', (route) => {
    if (route.request().method() === 'PUT') saved = route.request().postDataJSON()
    return route.fulfill({ json: { datos: [ficha], error: null, mes: 'diciembre' } })
  })
  await page.goto('/catalogo')
  await expect(
    page.getByAltText('Imagen ilustrativa de referencia: Repilo del olivo'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Editar ficha', exact: true }).click()
  await page
    .getByRole('combobox', { name: 'Imagen de referencia', exact: true })
    .selectOption('/images/mosca_olivo.png')
  await page.getByRole('button', { name: 'Guardar ficha', exact: true }).click()
  await expect.poll(() => saved?.imagen_referencia_url).toBe('/images/mosca_olivo.png')
  expect(saved.imagen_referencia_url).toBe('/images/mosca_olivo.png')
  expect(saved.sintomas).toBe(ficha.sintomas)
})
