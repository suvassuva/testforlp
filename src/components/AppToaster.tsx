'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'

import { setOnFirstToast } from '@/lib/appToast'

const AppToasterClient = dynamic(() => import('./AppToaster.client').then((mod) => mod.AppToaster), {
  ssr: false,
})

export function AppToaster() {
  const [shouldMount, setShouldMount] = useState(false)

  if (!shouldMount) {
    setOnFirstToast(() => setShouldMount(true))
  }

  if (!shouldMount) return null

  return <AppToasterClient />
}
