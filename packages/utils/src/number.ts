import { POLISH_LANGUAGE } from '@inzpro/config/localization'

export const formatNumber = (value: number, locales: string = POLISH_LANGUAGE): string =>
  new Intl.NumberFormat(locales).format(value)
