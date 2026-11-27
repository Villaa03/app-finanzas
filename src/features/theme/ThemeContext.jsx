import { createContext, useContext, useEffect, useState } from 'react'

const STORAGE_KEY = 'finanzas-theme'
const ThemeContext = createContext(null)

function savedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // localStorage puede estar bloqueado; el tema claro sigue funcionando.
  }
  return 'light'
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(savedTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Preferencia no persistida, pero aplicada en esta sesión.
    }
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#17140f' : '#f6f1e8')
    document
      .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
      ?.setAttribute('content', theme === 'dark' ? 'black-translucent' : 'default')
  }, [theme])

  const value = {
    theme,
    setTheme,
    toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
  }
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme debe usarse dentro de ThemeProvider')
  return context
}
