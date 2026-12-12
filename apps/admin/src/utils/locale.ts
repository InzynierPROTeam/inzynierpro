import { baseLocale, extractLocaleFromCookie, localizeHref } from '~admin/paraglide/runtime.js'

export const restoreChosenLocale = ({ pathname, search, hash } = window.location) => {
  const chosen = extractLocaleFromCookie()

  if (pathname === '/' && chosen !== undefined && chosen !== baseLocale) {
    window.history.replaceState(
      window.history.state,
      '',
      `${localizeHref('/', { locale: chosen })}${search}${hash}`,
    )
  }
}
