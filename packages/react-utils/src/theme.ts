import {
  getCookie,
  setCookie,
  type CookieOptions,
  persistentCookieMaxAge,
} from '@inzpro/browser-utils/cookie'

export const lightTheme = 'light'
export const darkTheme = 'dark'
export const followSystemTheme = 'system'

export type ResolvedTheme = typeof lightTheme | typeof darkTheme

export type Theme = ResolvedTheme | typeof followSystemTheme

const themes: ReadonlyArray<Theme> = [lightTheme, darkTheme, followSystemTheme]

export const THEME_KEY = 'theme'

export const readTheme = (value: string | null | undefined): Theme | null =>
  themes.find(theme => theme === value) ?? null

export type ThemeCookies = {
  get: (name: string) => string | null | undefined
  set: (name: string, value: string, options?: CookieOptions) => void
}

const browserCookies: ThemeCookies = { get: getCookie, set: setCookie }

export const createThemeStore = (
  storageKey: string = THEME_KEY,
  cookies: ThemeCookies = browserCookies,
) => {
  const eventName = `${storageKey}:change`

  return {
    get: () => readTheme(cookies.get(storageKey)),
    set: (theme: Theme) => {
      cookies.set(storageKey, theme, {
        maxAge: persistentCookieMaxAge,
      })
      window.dispatchEvent(new Event(eventName))
    },
    subscribe: (callback: VoidFunction) => {
      window.addEventListener(eventName, callback)

      return () => window.removeEventListener(eventName, callback)
    },
  }
}

export type ThemeStore = ReturnType<typeof createThemeStore>
