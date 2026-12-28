import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { Moon, Sparkles, Sun } from 'lucide-react'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

/** light · dark · night (warm, low-blue palette for late evenings). */
export type Theme = 'light' | 'dark' | 'night'

const KEY = 'hqhm.theme'
const ThemeContext = createContext<{ theme: Theme; setTheme: (t: Theme) => void }>({ theme: 'dark', setTheme: () => {} })

function initial(): Theme {
  try {
    const t = localStorage.getItem(KEY)
    if (t === 'light' || t === 'dark' || t === 'night') return t
  } catch {
    /* ignore */
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initial)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      /* ignore */
    }
  }, [theme])
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext)

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  return (
    <ToggleGroup className="theme-toggle" value={[theme]} onValueChange={(v) => v.length && setTheme(v[0] as Theme)} aria-label="Theme">
      <Toggle className="theme-btn" value="light" aria-label="Light mode" title="Light"><Sun size={14} /></Toggle>
      <Toggle className="theme-btn" value="dark" aria-label="Dark mode" title="Dark"><Moon size={14} /></Toggle>
      <Toggle className="theme-btn" value="night" aria-label="Night mode" title="Night (warm)"><Sparkles size={14} /></Toggle>
    </ToggleGroup>
  )
}

/** Scene colours for the 3D view per theme. */
// eslint-disable-next-line react-refresh/only-export-components
export const SCENE: Record<Theme, { bg: string; ground: string; fog: string }> = {
  light: { bg: '#e9edf4', ground: '#d5dbe5', fog: '#e9edf4' },
  dark: { bg: '#0f1218', ground: '#20242c', fog: '#0f1218' },
  night: { bg: '#07070c', ground: '#14131a', fog: '#07070c' },
}
