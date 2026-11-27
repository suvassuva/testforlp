'use client'

import { LocateFixed } from 'lucide-react'
import { useState } from 'react'

export function UseLocationButton() {
  const [status, setStatus] = useState('')

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setStatus('Location is not available in this browser.')
      return
    }

    setStatus('Reading current location...')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const params = new URLSearchParams(window.location.search)
        params.set('lat', String(position.coords.latitude))
        params.set('lng', String(position.coords.longitude))
        params.delete('search')
        window.location.href = `/nearby?${params.toString()}`
      },
      () => {
        setStatus('Allow location access or search by area.')
      },
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 },
    )
  }

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <button
        className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-[#e7cfa7] bg-white px-4 text-sm font-bold text-[#8f0d13] transition hover:bg-[#fff8ed]"
        onClick={useCurrentLocation}
        type="button"
      >
        <LocateFixed className="h-4 w-4" />
        Use Current Location
      </button>
      {status ? <p className="text-xs font-semibold text-[#7b6d5c]">{status}</p> : null}
    </div>
  )
}
