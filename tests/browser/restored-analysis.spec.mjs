import { test, expect, id, sample } from './fixtures.mjs'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'

const stored = {
  ...sample,
  imagen_privada: true,
  imagen_url: '/api/analisis/' + id + '/imagen',
  plaga_detectada: 'Margaronia o polilla del olivo',
  estado_diagnostico: 'posible_afeccion',
  severidad: 'leve',
  confianza: 85,
  descripcion:
    'Se observa tejido foliar ausente con mordeduras irregulares en los bordes y lámina central de las hojas. Las hojas presentan roído parcial.',
  notas: '',
  recomendacion:
    '#### Tratamiento Orgánico y Preventivo\n\n- **Control Cultural y Mecánico**: Registrar los brotes afectados y revisar el cultivo.\n\n- **Control Biológico y Ecológico**: La ficha histórica menciona Bacillus thuringiensis; verificar su pertinencia con el especialista.\n\n#### Tratamiento Químico\n\nConsultar la etiqueta y la recomendación profesional antes de aplicar un producto.',
}

async function interceptAnalysis(page) {
  await page.route('**/api/historial?**', (route) =>
    route.fulfill({ json: { datos: [stored], error: null, total: 1, pagina: 1, limite: 12 } }),
  )
  await page.route('**/api/analisis/' + id, (route) =>
    route.fulfill({ json: { datos: stored, error: null } }),
  )
  await page.route('**/api/analisis/' + id + '/imagen', async (route) => {
    expect(route.request().headers().authorization).toMatch(/^Bearer /)
    return route.fulfill({
      contentType: 'image/png',
      body: await readFile('public/images/prays_olivo.png'),
    })
  })
}

test('historial recupera la tarjeta desplegable original y añade la parcela sin perder tratamiento', async ({
  page,
  setup,
}, testInfo) => {
  await setup()
  await interceptAnalysis(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/historial')
  const card = page.locator('.history-analysis-card')
  await expect(
    card.getByRole('heading', { name: stored.plaga_detectada, exact: true }),
  ).toBeVisible()
  await expect(card.getByText('85.0% Confianza', { exact: true })).toBeVisible()
  await expect(card.getByText('NORTE · Parcela Norte', { exact: false })).toBeVisible()
  await card.getByRole('checkbox').check()
  await expect(page.getByText('1 de 2 muestras seleccionadas')).toBeVisible()
  await card.getByRole('button', { name: 'Ver recomendaciones y notas', exact: true }).click()
  await expect(card.locator('.analysis-reading-section > h3')).toHaveText([
    'Descripción del diagnóstico',
    'Notas de campo registradas',
    'Recomendaciones de tratamiento generadas por IA',
  ])
  await expect(
    card.getByText('No se registraron notas de campo para esta evaluación.', { exact: true }),
  ).toBeVisible()
  await expect(card.locator('.analysis-treatment-field')).toContainText('Bacillus thuringiensis')
  await expect(card.locator('.analysis-treatment-field')).not.toContainText('####')
  await expect(card.locator('.analysis-treatment-field strong').first()).toHaveText(
    'Control Cultural y Mecánico',
  )
  const download = page.waitForEvent('download')
  await card.getByRole('button', { name: 'Exportar a PDF', exact: true }).click()
  expect((await download).suggestedFilename()).toMatch(/OlivoScan_muestra_.*\.pdf/)
  await expect(card.getByRole('button', { name: 'Compartir muestra', exact: true })).toBeVisible()
  const screenshot = testInfo.outputPath('historial-restaurado-movil.png')
  await card.screenshot({ path: screenshot, style: '.bottom-nav { visibility: hidden; }' })
  await testInfo.attach('historial-restaurado-movil', {
    path: screenshot,
    contentType: 'image/png',
  })
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([])
  await card.getByRole('button', { name: 'Ocultar detalles', exact: true }).click()
  await expect(card.locator('.history-analysis-details')).toBeHidden()
  await expect(card.getByRole('checkbox')).toBeChecked()
})

test('resultado conserva los mismos tres bloques de lectura y la asociación de parcela', async ({
  page,
  setup,
}) => {
  await setup()
  await interceptAnalysis(page)
  await page.goto('/analisis/' + id)
  await expect(page.locator('.analysis-reading-section > h2')).toHaveText([
    'Descripción del diagnóstico',
    'Notas de campo registradas',
    'Recomendaciones de tratamiento generadas por IA',
  ])
  await expect(
    page.getByText('No se registraron notas de campo para esta evaluación.', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Asociación de parcela y olivo', exact: true }),
  ).toBeVisible()
  await expect(page.locator('.analysis-treatment-field')).toContainText(
    stored.recomendacion.split('\n').at(-1),
  )
})

test('cada plaga recupera su calendario de doce meses y las pestañas de tratamiento', async ({
  page,
  setup,
}, testInfo) => {
  await setup()
  const ficha = {
    id,
    nombre: 'Repilo del olivo',
    descripcion: 'Ficha de referencia del catálogo.',
    sintomas: 'Manchas circulares en las hojas.',
    condiciones: 'Humedad indicada en la ficha.',
    tratamiento_organico: 'Manejo orgánico registrado en la ficha.',
    tratamiento_quimico: 'Manejo químico registrado en la ficha.',
    meses_riesgo: ['Enero', 'Marzo', 'Diciembre'],
    imagen_referencia_url: '/images/repilo_olivo.png',
  }
  await page.route('**/api/catalogo', (route) =>
    route.fulfill({ json: { datos: [ficha], error: null, mes: 'diciembre' } }),
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/catalogo')
  const card = page.locator('.catalog-familiar-card')
  const calendar = card.getByRole('list', {
    name: 'Calendario de riesgo de Repilo del olivo',
    exact: true,
  })
  await expect(calendar.getByRole('listitem')).toHaveCount(12)
  await expect(calendar.locator('.is-marked')).toHaveCount(3)
  await expect(calendar.locator('.is-current')).toHaveText('Dic')
  await expect(card.getByRole('button', { name: 'Editar ficha', exact: true })).toHaveCount(0)
  const treatmentTab = card.getByRole('tab', { name: 'Tratamiento', exact: true })
  expect(await treatmentTab.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
    true,
  )
  const screenshot = testInfo.outputPath('calendario-plaga-movil.png')
  await card.screenshot({ path: screenshot, style: '.bottom-nav { visibility: hidden; }' })
  await testInfo.attach('calendario-plaga-movil', { path: screenshot, contentType: 'image/png' })
  await card.getByRole('tab', { name: 'General', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(card.getByRole('tab', { name: 'Síntomas y entorno', exact: true })).toBeFocused()
  await expect(
    card.getByRole('tabpanel').filter({ hasText: 'Manchas circulares en las hojas.' }),
  ).toBeVisible()
  await card.getByRole('tab', { name: 'Tratamiento', exact: true }).click()
  await expect(card.getByText(ficha.tratamiento_organico, { exact: true })).toBeVisible()
  await expect(card.getByText(ficha.tratamiento_quimico, { exact: true })).toBeVisible()
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([])
})
