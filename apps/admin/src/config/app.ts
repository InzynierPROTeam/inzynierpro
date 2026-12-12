import { appName } from '@inzpro/config/app'
import { seoFactory, type SeoArgs } from '@inzpro/utils/seo'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

export const seo = (args: Pick<SeoArgs, 'title'> = {}) =>
  seoFactory({
    locale: getLocale(),
    siteName: appName,
    titleSuffix: `${m['app.title']()} ${appName}`,
    description: m['app.description'](),
    robots: 'noindex, nofollow',
  })(args)
