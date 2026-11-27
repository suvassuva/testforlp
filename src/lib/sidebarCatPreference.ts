const STORAGE_KEY = 'attica-admin-show-cat'
const CHANGE_EVENT = 'attica-admin-show-cat-change'

export function getShowCatPreference(): boolean {
  if (typeof window === 'undefined') return true

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === null ? true : stored === 'true'
  } catch {
    return true
  }
}

export function setShowCatPreference(value: boolean) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(STORAGE_KEY, String(value))
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }))
  } catch {
    // localStorage unavailable (private browsing, etc.) — preference just won't persist
  }
}

export function onShowCatPreferenceChange(callback: (value: boolean) => void) {
  if (typeof window === 'undefined') return () => {}

  function handleCustomChange(event: Event) {
    callback((event as CustomEvent<boolean>).detail)
  }

  function handleStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY) callback(event.newValue === 'true')
  }

  window.addEventListener(CHANGE_EVENT, handleCustomChange)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, handleCustomChange)
    window.removeEventListener('storage', handleStorage)
  }
}
