export const CATALOG_IMAGES = [
  { name: 'Mosca del olivo', src: '/images/mosca_olivo.png' },
  { name: 'Prays del olivo (Polilla)', src: '/images/prays_olivo.png' },
  { name: 'Cochinilla tiznada (Saissetia oleae)', src: '/images/cochinilla_tiznada.png' },
  { name: 'Repilo del olivo (Spilocaea oleagina)', src: '/images/repilo_olivo.png' },
  { name: 'Hoja Sana', src: '/images/hoja_sana.png' },
]
export function catalogImage(src) {
  return CATALOG_IMAGES.find((image) => image.src === src) || null
}
