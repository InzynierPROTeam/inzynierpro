import { getAuthClient } from '@inzpro/auth-client'
import { makeCookieJar } from '@inzpro/testing/cookie-jar'
import { expect } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { apiUrl } from '~e2e/environment'
import { latestSignInCode } from '~e2e/support/outbox'

export const uniqueEmail = (label: string, domain = 'example.com') =>
  `e2e-${label}-${SecureRandom.uuidV7Unsafe()}@${domain}`

export const uniqueAddress = () =>
  `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 255)).join('.')}`

export const signInThroughApi = async (email: string, origin: string) => {
  const jar = makeCookieJar({ origin, 'x-forwarded-for': uniqueAddress() })
  const auth = getAuthClient({ baseURL: apiUrl, fetchOptions: { customFetchImpl: jar.fetch } })

  const sent = await auth.emailOtp.sendVerificationOtp({ email, type: 'sign-in' })
  expect(sent.error).toBeNull()

  const signedIn = await auth.signIn.emailOtp({ email, otp: await latestSignInCode(email) })
  expect(signedIn.error).toBeNull()

  return jar
}
