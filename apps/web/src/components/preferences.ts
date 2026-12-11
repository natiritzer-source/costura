// Preferences kept in this browser (theme, list or grid, sort order).
import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'

export const nextTheme = (mode: ThemeMode): ThemeMode =>
  mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light'

export const resolveTheme = (
  mode: ThemeMode,
  deviceIsDark: boolean,
): 'light' | 'dark' =>
  mode === 'system' ? (deviceIsDark ? 'dark' : 'light') : mode

const read = <T>(key: string, initial: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? initial : (JSON.parse(raw) as T)
  } catch {
    return initial
  }
}

const CHANGED = 'costura:preference'

// A preference kept in this browser. Every part of the screen using the same
// key sees a change at once (the theme in Ajustes and in the menu, say).
export function usePreference<T>(key: string, initial: T) {
  const [value, setLocal] = useState<T>(() => read(key, initial))
  useEffect(() => {
    const sync = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string; value: T }>).detail
      if (detail.key === key) setLocal(detail.value)
    }
    window.addEventListener(CHANGED, sync)
    return () => window.removeEventListener(CHANGED, sync)
  }, [key])
  const setValue = useCallback(
    (next: T) => {
      setLocal(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Private mode or full storage: the preference just lasts this visit.
      }
      window.dispatchEvent(
        new CustomEvent(CHANGED, { detail: { key, value: next } }),
      )
    },
    [key],
  )
  return [value, setValue] as const
}

// Puts or removes the `dark` class on <html>, following the device when mode is 'system'.
export function useTheme() {
  const [mode, setMode] = usePreference<ThemeMode>('costura.theme', 'system')
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        resolveTheme(mode, media.matches) === 'dark',
      )
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [mode])
  return [mode, setMode] as const
}
