import type { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { CookieJar } from '@inzpro/testing/cookie-jar'
import { test as base, expect, type Page } from '@playwright/test'
import { apiUrl, businessTime, platformUrl } from '~e2e/environment'
import { signInThroughApi, uniqueAddress, uniqueEmail } from '~e2e/fixtures/shared/auth'

export const technicalConfiguration = {
  specializationId: '60000000-0000-4000-8000-000000000001',
  qualificationKindId: '70000000-0000-4000-8000-000000000001',
  qualificationScopeId: '80000000-0000-4000-8000-000000000001',
  accessScope: 'both',
  examSessionId: '90000000-0000-4000-8000-000000000001',
  oralExamDate: null,
} satisfies typeof CompleteOnboardingPayload.Encoded

export const smallPathConfiguration = {
  specializationId: '60000000-0000-4000-8000-000000000002',
  qualificationKindId: '70000000-0000-4000-8000-000000000002',
  qualificationScopeId: '80000000-0000-4000-8000-000000000002',
  accessScope: 'both',
  examSessionId: '90000000-0000-4000-8000-000000000002',
  oralExamDate: null,
} satisfies typeof CompleteOnboardingPayload.Encoded

export const materialUpdateEmailDomain = 'material-updates.example.com'

type Account = { readonly email: string }

type SignedInPage = { readonly page: Page; readonly account: Account }

const declineOptionalCookies = (page: Page) =>
  page.context().addCookies([
    {
      name: 'cookie-consent',
      value: JSON.stringify({
        Analytics: { consented: false, timestamp: businessTime },
        Social: { consented: false, timestamp: businessTime },
        Advertising: { consented: false, timestamp: businessTime },
      }),
      url: platformUrl,
    },
  ])

const shareSession = (page: Page, jar: CookieJar) =>
  page
    .context()
    .addCookies([...jar.cookies].map(([name, value]) => ({ name, value, url: platformUrl })))

export const test = base.extend<{
  pathConfiguration: typeof CompleteOnboardingPayload.Encoded
  accessScope: typeof CompleteOnboardingPayload.Encoded.accessScope
  emailDomain: string
  visitor: Page
  signedIn: SignedInPage
  onboarded: SignedInPage
}>({
  pathConfiguration: [technicalConfiguration, { option: true }],
  accessScope: ['both', { option: true }],
  emailDomain: ['example.com', { option: true }],
  visitor: async ({ page }, use) => {
    const address = uniqueAddress()

    await page
      .context()
      .route(`${apiUrl}/**`, route =>
        route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': address } }),
      )
    await page.clock.setFixedTime(businessTime)
    await declineOptionalCookies(page)
    await use(page)
  },
  signedIn: async ({ visitor }, use) => {
    const email = uniqueEmail('signed-in')

    await shareSession(visitor, await signInThroughApi(email, platformUrl))
    await use({ page: visitor, account: { email } })
  },
  onboarded: async ({ visitor, pathConfiguration, accessScope, emailDomain }, use) => {
    const email = uniqueEmail('onboarded', emailDomain)
    const jar = await signInThroughApi(email, platformUrl)

    const response = await jar.fetch(`${apiUrl}/api/v1/preparation/onboarding`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...pathConfiguration, accessScope }),
    })

    expect(response.ok).toBe(true)

    await shareSession(visitor, jar)
    await use({ page: visitor, account: { email } })
  },
})
