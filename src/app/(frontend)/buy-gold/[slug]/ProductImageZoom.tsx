'use client'

import Image from 'next/image'
import { ZoomIn } from 'lucide-react'
import { useState, type PointerEvent } from 'react'

const LENS_SIZE = 176
const ZOOM_LEVEL = 2.6

type LensState = {
  backgroundPosition: string
  backgroundSize: string
  left: number
  top: number
  visible: boolean
}

const initialLens: LensState = {
  backgroundPosition: 'center',
  backgroundSize: '260% 260%',
  left: 0,
  top: 0,
  visible: false,
}

export function ProductImageZoom({
  alt,
  src,
}: {
  alt: string
  src: string
}) {
  const [lens, setLens] = useState<LensState>(initialLens)

  function moveLens(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return

    const bounds = event.currentTarget.getBoundingClientRect()
    const halfLens = LENS_SIZE / 2
    const pointerX = event.clientX - bounds.left
    const pointerY = event.clientY - bounds.top
    const centerX = Math.min(Math.max(pointerX, halfLens), bounds.width - halfLens)
    const centerY = Math.min(Math.max(pointerY, halfLens), bounds.height - halfLens)
    const backgroundX = -(centerX * ZOOM_LEVEL - halfLens)
    const backgroundY = -(centerY * ZOOM_LEVEL - halfLens)

    setLens({
      backgroundPosition: `${backgroundX}px ${backgroundY}px`,
      backgroundSize: `${bounds.width * ZOOM_LEVEL}px ${bounds.height * ZOOM_LEVEL}px`,
      left: centerX - halfLens,
      top: centerY - halfLens,
      visible: true,
    })
  }

  return (
    <div
      className="relative aspect-[4/5] cursor-crosshair overflow-hidden rounded-xl bg-[#2b080a]"
      onPointerLeave={() => setLens((current) => ({ ...current, visible: false }))}
      onPointerMove={moveLens}
    >
      <Image
        alt={alt}
        className="object-cover"
        fill
        priority
        sizes="(max-width: 1023px) 100vw, 50vw"
        src={src}
      />

      <span className="pointer-events-none absolute bottom-4 right-4 hidden items-center gap-2 rounded-full bg-white/90 px-3 py-2 text-xs font-bold text-neutral-800 backdrop-blur-sm md:inline-flex">
        <ZoomIn className="h-4 w-4" aria-hidden="true" />
        Move cursor to zoom
      </span>

      <span
        aria-hidden="true"
        className={`pointer-events-none absolute z-10 hidden h-44 w-44 border-2 border-white bg-no-repeat md:block ${
          lens.visible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage: `url("${src}")`,
          backgroundPosition: lens.backgroundPosition,
          backgroundSize: lens.backgroundSize,
          left: lens.left,
          top: lens.top,
        }}
      />
    </div>
  )
}
