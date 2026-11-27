'use client'

import { Cat } from 'lucide-react'
import { useEffect, useState } from 'react'

import { getShowCatPreference, setShowCatPreference } from '@/lib/sidebarCatPreference'

export function ShowCatToggle() {
  const [checked, setChecked] = useState(true)

  useEffect(() => {
    setChecked(getShowCatPreference())
  }, [])

  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-[#40516a]">
      <input
        checked={checked}
        className="h-4 w-4 rounded border-[#ccd5df] text-[#2f897a] focus:ring-[#2f897a]/15"
        onChange={(event) => {
          setChecked(event.target.checked)
          setShowCatPreference(event.target.checked)
        }}
        type="checkbox"
      />
      <Cat className="h-4 w-4 text-[#2f897a]" />
      Show sidebar cat
    </label>
  )
}
