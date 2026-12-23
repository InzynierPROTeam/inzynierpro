import type { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { test as base, expect, type Page } from '@playwright/test'
import { Duration } from 'effect'
import { apiUrl, businessTime, platformUrl } from '~e2e/environment'
import { signInThroughApi, uniqueEmail } from '~e2e/fixtures/shared/auth'
import { freezeDate, shareSession, useOwnClientAddress } from '~e2e/fixtures/shared/browser'

export const technicalConfiguration = {
  specializationId: '60000000-0000-7000-8000-000000000001',
  qualificationKindId: '70000000-0000-7000-8000-000000000001',
  qualificationScopeId: '80000000-0000-7000-8000-000000000001',
  accessScope: 'both',
  examSessionId: '90000000-0000-7000-8000-000000000001',
  oralExamDate: null,
} satisfies typeof CompleteOnboardingPayload.Encoded

export const smallPathConfiguration = {
  specializationId: '60000000-0000-7000-8000-000000000002',
  qualificationKindId: '70000000-0000-7000-8000-000000000002',
  qualificationScopeId: '80000000-0000-7000-8000-000000000002',
  accessScope: 'both',
  examSessionId: '90000000-0000-7000-8000-000000000002',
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

const prepareLearnerPage = async (page: Page) => {
  await useOwnClientAddress(page)
  await freezeDate(page.context(), businessTime)
  await declineOptionalCookies(page)
}

const hydrationTimeout = Duration.toMillis(Duration.seconds(15))

// EXTERNAL: React stores the props of a DOM node on the node when it hydrates it; earlier clicks are lost.
const waitForHydration = (page: Page) =>
  page.waitForFunction(
    () =>
      [...document.querySelectorAll('button, input, textarea')].every(element =>
        Object.keys(element).some(key => key.startsWith('__reactProps$')),
      ),
    undefined,
    { timeout: hydrationTimeout },
  )

const waitForHydrationAfterLoading = (page: Page) => {
  const goto = page.goto.bind(page)
  const reload = page.reload.bind(page)

  page.goto = async (...args) => {
    const response = await goto(...args)

    await waitForHydration(page)

    return response
  }

  page.reload = async (...args) => {
    const response = await reload(...args)

    await waitForHydration(page)

    return response
  }
}

export const useLearnerPage = async (page: Page, use: (page: Page) => Promise<void>) => {
  const pageErrors: Array<string> = []

  page.on('pageerror', error => pageErrors.push(error.message))
  await prepareLearnerPage(page)
  waitForHydrationAfterLoading(page)
  await use(page)
  expect(pageErrors, 'uncaught page errors, including failed hydration').toEqual([])
}

export const onboardLearner = async (
  page: Page,
  payload: typeof CompleteOnboardingPayload.Encoded,
  emailDomain = 'example.com',
): Promise<Account> => {
  const email = uniqueEmail('onboarded', emailDomain)
  const jar = await signInThroughApi(email, platformUrl)

  const response = await jar.fetch(`${apiUrl}/api/v1/preparation/onboarding`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })

  expect(response.ok).toBe(true)

  await shareSession(page, jar, platformUrl)

  return { email }
}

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
  visitor: ({ page }, use) => useLearnerPage(page, use),
  signedIn: async ({ visitor }, use) => {
    const email = uniqueEmail('signed-in')

    await shareSession(visitor, await signInThroughApi(email, platformUrl), platformUrl)
    await use({ page: visitor, account: { email } })
  },
  onboarded: async ({ visitor, pathConfiguration, accessScope, emailDomain }, use) => {
    const account = await onboardLearner(
      visitor,
      { ...pathConfiguration, accessScope },
      emailDomain,
    )

    await use({ page: visitor, account })
  },
})
