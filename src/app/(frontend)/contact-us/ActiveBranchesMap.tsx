'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'

export type BranchMapLocation = {
  address: string
  branchId: string
  city: string
  href: string
  latitude: number
  longitude: number
  mapUrl: string
  name: string
  state: string
}

type LeafletMap = {
  fitBounds: (bounds: LeafletBounds, options?: { padding?: [number, number] }) => void
  openPopup: (popup: unknown) => void
  remove: () => void
  setView: (center: [number, number], zoom: number) => void
}

type LeafletBounds = {
  extend: (point: [number, number]) => LeafletBounds
  isValid: () => boolean
}

type LeafletMarker = {
  addTo: (map: LeafletMap) => LeafletMarker
  bindPopup: (content: string) => LeafletMarker
  getPopup: () => unknown
  on: (eventName: string, handler: () => void) => LeafletMarker
}

type LeafletApi = {
  divIcon: (options: {
    className: string
    html: string
    iconAnchor: [number, number]
    iconSize: [number, number]
  }) => unknown
  latLngBounds: (points: [number, number][]) => LeafletBounds
  map: (element: HTMLElement, options?: { scrollWheelZoom?: boolean }) => LeafletMap
  marker: (point: [number, number], options?: { icon?: unknown; title?: string }) => LeafletMarker
  tileLayer: (
    url: string,
    options: { attribution: string; maxZoom: number },
  ) => {
    addTo: (map: LeafletMap) => void
  }
}

declare global {
  interface Window {
    L?: LeafletApi
  }
}

let leafletPromise: Promise<void> | null = null

export function ActiveBranchesMap({
  branches,
  flat = false,
  highlightedBranchId = '',
  openHighlightedPopup = true,
  showHeader = true,
  title = 'All Active Branch Locations',
}: {
  branches: BranchMapLocation[]
  flat?: boolean
  highlightedBranchId?: string
  openHighlightedPopup?: boolean
  showHeader?: boolean
  title?: string
}) {
  const mapElementRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let isMounted = true
    let map: LeafletMap | null = null

    loadLeaflet()
      .then(() => {
        if (!isMounted || !mapElementRef.current || !window.L) return

        map = window.L.map(mapElementRef.current, { scrollWheelZoom: false })
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map)

        const bounds = window.L.latLngBounds([])
        const markerIcon = window.L.divIcon({
          className: '',
          html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-[#e10d0d] shadow-[0_2px_8px_rgba(0,0,0,0.35)]"></span>',
          iconAnchor: [8, 8],
          iconSize: [16, 16],
        })
        const highlightedMarkerIcon = window.L.divIcon({
          className: '',
          html: '<span class="relative block h-6 w-6 rounded-full border-2 border-white bg-[#e10d0d] shadow-[0_2px_12px_rgba(0,0,0,0.45)]"><span class="absolute -inset-2 rounded-full border-2 border-[#e10d0d] bg-[#e10d0d]/20"></span></span>',
          iconAnchor: [12, 12],
          iconSize: [24, 24],
        })
        let highlightedMarker: LeafletMarker | null = null

        branches.forEach((branch) => {
          const point: [number, number] = [branch.latitude, branch.longitude]
          const isHighlighted = branch.branchId === highlightedBranchId
          bounds.extend(point)
          const marker = window.L?.marker(point, {
            icon: isHighlighted ? highlightedMarkerIcon : markerIcon,
            title: branch.name,
          })
            .addTo(map as LeafletMap)
            .bindPopup(getPopupHtml(branch))

          if (isHighlighted && marker) {
            highlightedMarker = marker
          }

          if (marker && branch.href) {
            marker.on('click', () => {
              window.location.href = branch.href
            })
          }
        })

        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [28, 28] })
        } else {
          map.setView([12.9836919, 77.5969167], 6)
        }

        const markerToOpen = highlightedMarker as LeafletMarker | null

        if (markerToOpen && openHighlightedPopup) {
          map.openPopup(markerToOpen.getPopup())
        }
      })
      .catch(() => {
        // The fallback text remains visible if the map library cannot load.
      })

    return () => {
      isMounted = false
      map?.remove()
    }
  }, [branches, highlightedBranchId, openHighlightedPopup])

  return (
    <div
      className={flat ? 'overflow-hidden bg-white' : 'overflow-hidden rounded bg-white shadow-xl'}
    >
      {showHeader ? (
        <div
          className={`flex flex-col justify-between gap-2 px-5 py-4 text-[#172033] md:flex-row md:items-center ${
            flat ? '' : 'border-b border-neutral-200'
          }`}
        >
          <div>
            <h2 className="text-xl font-extrabold">{title}</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {branches.length} active branches mapped
            </p>
          </div>
          <Link className="text-sm font-bold text-[#b40000] hover:underline" href="/branches">
            View branch list
          </Link>
        </div>
      ) : null}
      <div className="relative h-[420px] bg-[#a90000]">
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-semibold text-white">
          Loading all active branch map locations...
        </div>
        <div className="relative z-10 h-full w-full" ref={mapElementRef} />
      </div>
    </div>
  )
}

function loadLeaflet() {
  if (typeof window === 'undefined') {
    return Promise.resolve()
  }

  if (window.L) {
    return Promise.resolve()
  }

  leafletPromise =
    leafletPromise ||
    new Promise((resolve, reject) => {
      if (!document.querySelector('link[data-leaflet-css]')) {
        const stylesheet = document.createElement('link')
        stylesheet.dataset.leafletCss = 'true'
        stylesheet.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
        stylesheet.rel = 'stylesheet'
        document.head.appendChild(stylesheet)
      }

      const existingScript = document.querySelector<HTMLScriptElement>('script[data-leaflet-js]')

      if (existingScript) {
        existingScript.addEventListener('load', () => resolve(), { once: true })
        existingScript.addEventListener('error', reject, { once: true })
        return
      }

      const script = document.createElement('script')
      script.async = true
      script.dataset.leafletJs = 'true'
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      script.addEventListener('load', () => resolve(), { once: true })
      script.addEventListener('error', reject, { once: true })
      document.body.appendChild(script)
    })

  return leafletPromise
}

function getPopupHtml(branch: BranchMapLocation) {
  return `
    <div style="min-width: 190px">
      <strong>${escapeHtml(branch.name)}</strong>
      <div style="margin-top: 4px; font-size: 12px; color: #555">${escapeHtml(branch.branchId)}</div>
      <div style="margin-top: 6px; font-size: 13px">${escapeHtml(branch.address)}</div>
      <div style="margin-top: 4px; font-size: 13px">${escapeHtml(branch.city)}, ${escapeHtml(branch.state)}</div>
      ${
        branch.mapUrl
          ? `<a href="${escapeHtml(branch.mapUrl)}" target="_blank" rel="noreferrer" style="display: inline-block; margin-top: 8px; color: #b40000; font-weight: 700">Open directions</a>`
          : ''
      }
    </div>
  `
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}
