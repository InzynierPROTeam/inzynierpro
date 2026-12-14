import { baseLocale, extractLocaleFromCookie, localizeHref } from '~admin/paraglide/runtime.js'

import { rootPath } from './pathnames'

export const restoreChosenLocale = ({ pathname, search, hash } = window.location) => {
  const chosen = extractLocaleFromCookie()

  if (pathname === rootPath && chosen !== undefined && chosen !== baseLocale) {
    window.history.replaceState(
      window.history.state,
      '',
      `${localizeHref(rootPath, { locale: chosen })}${search}${hash}`,
    )
  }
}
