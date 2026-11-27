'use client'

import { useEffect, useRef } from 'react'

export type NearbyMapBranch = {
  address: string
  branchId: string
  city: string
  directionsHref: string
  latitude: number
  longitude: number
  name: string
  number: number
  state: string
}

type NearbyMapPoint = {
  lat: number
  lng: number
}

type NearbyLeafletMap = {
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
  addTo: (map: NearbyLeafletMap) => LeafletMarker
  bindPopup: (content: string) => LeafletMarker
  getPopup: () => unknown
  on: (eventName: string, handler: () => void) => LeafletMarker
}

type NearbyLeafletApi = {
  divIcon: (options: { className: string; html: string; iconAnchor: [number, number]; iconSize: [number, number] }) => unknown
  latLngBounds: (points: [number, number][]) => LeafletBounds
  map: (element: HTMLElement, options?: { scrollWheelZoom?: boolean }) => NearbyLeafletMap
  marker: (point: [number, number], options?: { icon?: unknown; title?: string }) => LeafletMarker
  tileLayer: (
    url: string,
    options: { attribution: string; maxZoom: number },
  ) => {
    addTo: (map: NearbyLeafletMap) => void
  }
}

let leafletPromise: Promise<void> | null = null

export function NearbyBranchMap({
  branches,
  searchPoint,
}: {
  branches: NearbyMapBranch[]
  searchPoint: NearbyMapPoint | null
}) {
  const mapElementRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let isMounted = true
    let map: NearbyLeafletMap | null = null

    loadLeaflet()
      .then(() => {
        const leaflet = getLeaflet()
        if (!isMounted || !mapElementRef.current || !leaflet) return

        map = leaflet.map(mapElementRef.current, { scrollWheelZoom: false })
        leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map)

        const bounds = leaflet.latLngBounds([])
        const searchIcon = leaflet.divIcon({
          className: '',
          html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-[#e7b62e] shadow-[0_1px_8px_rgba(0,0,0,0.35)]"></span>',
          iconAnchor: [8, 8],
          iconSize: [16, 16],
        })

        branches.forEach((branch) => {
          const point: [number, number] = [branch.latitude, branch.longitude]
          bounds.extend(point)
          const branchIcon = leaflet.divIcon({
            className: '',
            html: `<span class="relative block h-8 w-8 -translate-x-1/2 -translate-y-full"><span class="absolute left-1/2 top-0 h-7 w-7 -translate-x-1/2 rotate-45 rounded-full rounded-br-none bg-[#a71119] shadow-[0_2px_8px_rgba(0,0,0,0.35)]"></span><span class="absolute left-1/2 top-1 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full bg-white text-[10px] font-black leading-none text-[#8f0d13]">${branch.number}</span></span>`,
            iconAnchor: [0, 0],
            iconSize: [32, 32],
          })

          leaflet.marker(point, {
            icon: branchIcon,
            title: branch.name,
          })
            .addTo(map as NearbyLeafletMap)
            .bindPopup(getPopupHtml(branch))
            .on('click', () => {
              window.open(branch.directionsHref, '_blank', 'noopener,noreferrer')
            })
        })

        if (searchPoint) {
          const point: [number, number] = [searchPoint.lat, searchPoint.lng]
          bounds.extend(point)
          leaflet.marker(point, {
            icon: searchIcon,
            title: 'Search point',
          })
            .addTo(map as NearbyLeafletMap)
            .bindPopup('<strong>Search point</strong>')
        }

        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [36, 36] })
        } else {
          map.setView([20.5937, 78.9629], 5)
        }
      })
      .catch(() => {
        // The fallback text remains visible if the map library cannot load.
      })

    return () => {
      isMounted = false
      map?.remove()
    }
  }, [branches, searchPoint])

  return (
    <div className="relative h-[430px] overflow-hidden bg-[#fff5e5]">
      <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-semibold text-[#8b8179]">
        Loading branch map...
      </div>
      <div className="relative z-10 h-full w-full" ref={mapElementRef} />
    </div>
  )
}

function loadLeaflet() {
  if (typeof window === 'undefined') {
    return Promise.resolve()
  }

  if (getLeaflet()) {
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

function getLeaflet() {
  return (window as Window & { L?: NearbyLeafletApi }).L
}

function getPopupHtml(branch: NearbyMapBranch) {
  return `
    <div style="min-width: 200px">
      <strong>${escapeHtml(branch.name)}</strong>
      <div style="margin-top: 4px; font-size: 12px; font-weight: 700; color: #8f0d13">Nearby result #${branch.number}</div>
      <div style="margin-top: 4px; font-size: 12px; color: #555">${escapeHtml(branch.branchId)}</div>
      <div style="margin-top: 6px; font-size: 13px">${escapeHtml(branch.address)}</div>
      <div style="margin-top: 4px; font-size: 13px">${escapeHtml(branch.city)}, ${escapeHtml(branch.state)}</div>
      <a href="${escapeHtml(branch.directionsHref)}" target="_blank" rel="noreferrer" style="display: inline-block; margin-top: 8px; color: #b40000; font-weight: 700">Open directions</a>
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
