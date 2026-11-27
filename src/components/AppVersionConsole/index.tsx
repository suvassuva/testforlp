'use client'

import { useEffect } from 'react'

import { APP_VERSION } from '@/lib/appVersion'

export function AppVersionConsole() {
  useEffect(() => {
    console.info(`[Attica Website] ${APP_VERSION}`)
  }, [])

  return null
}
