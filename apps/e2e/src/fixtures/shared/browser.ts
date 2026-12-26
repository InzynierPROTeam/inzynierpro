import type { CookieJar } from '@inzpro/testing/cookie-jar'
import type { BrowserContext, Page } from '@playwright/test'
import { DateTime } from 'effect'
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

export const freezeDate = (context: BrowserContext, instant: string) =>
  context.addInitScript(
    frozen => {
      class FrozenDate extends Date {
        constructor(...parts: Array<number>) {
          // SAFETY: the arguments are forwarded unchanged, and without any the frozen instant is a number.
          super(...((parts.length === 0 ? [frozen] : parts) as [number]))
        }

        static override now() {
          return frozen
        }
      }

      Object.defineProperty(globalThis, 'Date', { value: FrozenDate })
    },
    DateTime.toEpochMillis(DateTime.makeUnsafe(instant)),
  )
