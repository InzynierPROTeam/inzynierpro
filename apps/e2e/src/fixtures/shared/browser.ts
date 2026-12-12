import type { CookieJar } from '@inzpro/testing/cookie-jar'
import type { Page } from '@playwright/test'
import { apiUrl } from '~e2e/environment'
import { uniqueAddress } from '~e2e/fixtures/shared/auth'

export const useOwnClientAddress = (page: Page) => {
  const address = uniqueAddress()

  return page
    .context()
    .route(`${apiUrl}/**`, route =>
      route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': address } }),
    )
}

export const shareSession = (page: Page, jar: CookieJar, url: string) =>
  page.context().addCookies([...jar.cookies].map(([name, value]) => ({ name, value, url })))
