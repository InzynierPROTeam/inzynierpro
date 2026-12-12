import { safeRelativePath } from '@inzpro/utils/url'

export const defaultSignedInPath = '/start'

export const safeRedirectPath = (value: string | undefined) =>
  safeRelativePath(value, defaultSignedInPath)
