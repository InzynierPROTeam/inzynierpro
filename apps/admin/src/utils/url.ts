import { safeRelativePath } from '@inzpro/utils/url'
import { env } from '~admin/lib/env'
import { localizeHref } from '~admin/paraglide/runtime.js'

export const safeRedirectPath = (value: string | undefined) => safeRelativePath(value, '/')

export const getLocalizedAppUrl = (path: string) =>
  new URL(localizeHref(path), env.VITE_APP_BASE_URL)
