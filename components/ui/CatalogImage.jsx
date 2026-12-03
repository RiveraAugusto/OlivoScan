/* eslint-disable @next/next/no-img-element -- Local, public catalog reference assets with an explicit error state. */
'use client'
import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { catalogImage } from '@/lib/catalog-images'
export default function CatalogImage({ src, name, caption = true }) {
  const [failed, setFailed] = useState(null)
  const image = catalogImage(src)
  return (
    <figure className="catalog-figure">
      {image && failed !== src ? (
        <img
          src={image.src}
          alt={'Imagen ilustrativa de referencia: ' + (name || image.name)}
          width="1024"
          height="1024"
          loading="lazy"
          onError={() => setFailed(src)}
        />
      ) : (
        <div className="photo-placeholder">
          <ImageOff aria-hidden="true" />
          <span>Imagen de referencia no disponible</span>
        </div>
      )}
      {caption && (
        <figcaption>Imagen ilustrativa del catálogo · no es un diagnóstico de campo.</figcaption>
      )}
    </figure>
  )
}
