import { createContext, useContext, useMemo, useState } from 'react'

export type ThemeName = 'light' | 'dark'

interface Palette {
  ink: string
  muted: string
  faint: string
  line: string
  organic: string
  paid: string
  accent: string
  good: string
  warn: string
  grid: string
  panel: string
}

interface ThemeValue {
  theme: ThemeName
  toggle: () => void
}

export const ThemeContext = createContext<ThemeValue | null>(null)

export function readTheme(): ThemeName {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('ThemeProvider is missing')
  return value
}

export function usePalette(): Palette {
  const { theme } = useTheme()
  return useMemo(() => {
    const style = getComputedStyle(document.documentElement)
    const read = (name: string) => style.getPropertyValue(name).trim()
    const palette = {
      ink: read('--ink'),
      muted: read('--muted'),
      faint: read('--faint'),
      line: read('--line'),
      organic: read('--organic'),
      paid: read('--paid'),
      accent: read('--accent'),
      good: read('--good'),
      warn: read('--warn'),
      grid: read('--grid'),
      panel: read('--panel'),
    }
    return theme === 'dark' ? palette : palette
  }, [theme])
}

export function useThemeState(): ThemeValue {
  const [theme, setTheme] = useState<ThemeName>(readTheme)
  function toggle() {
    const next: ThemeName = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    localStorage.setItem('kobi-dash-theme', next)
    setTheme(next)
  }
  return { theme, toggle }
}
