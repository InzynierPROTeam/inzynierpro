import { Api } from '@inzpro/api-contracts/api'
import { type AuthClient, getAuthClient } from '@inzpro/auth-client'
import { Email } from '@inzpro/domain/common/email'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { makeCookieJar } from '@inzpro/testing/cookie-jar'
import { Effect, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'

import { TestMailbox } from './TestMailbox.js'

export const platformOrigin = 'http://localhost:8001'

const addressParts = 3
const addressPartSize = 256

type SendSignInCodeResult = Awaited<ReturnType<AuthClient['emailOtp']['sendVerificationOtp']>>

type SignInResult = Awaited<ReturnType<AuthClient['signIn']['emailOtp']>>

export const signedOutDevice = Effect.gen(function* () {
  const httpServer = yield* HttpServer.HttpServer
  const secureRandom = yield* SecureRandom.SecureRandom
  const baseUrl = HttpServer.formatAddress(httpServer.address)

  const address = yield* Effect.forEach(Array.from({ length: addressParts }), () =>
    secureRandom.intBetween(0, addressPartSize, { halfOpen: true }),
  )

  // EXTERNAL: Better Auth limits sign-in attempts per client address, so each visitor gets its own.
  const jar = makeCookieJar({
    origin: platformOrigin,
    'x-forwarded-for': `10.${address.join('.')}`,
  })

  const auth = getAuthClient({ baseURL: baseUrl, fetchOptions: { customFetchImpl: jar.fetch } })

  const sendSignInCode = (
    email: Email,
    type: Parameters<typeof auth.emailOtp.sendVerificationOtp>[0]['type'] = 'sign-in',
  ): Effect.Effect<SendSignInCodeResult> =>
    Effect.promise(() => auth.emailOtp.sendVerificationOtp({ email, type }))

  const signIn = (email: Email, otp: string): Effect.Effect<SignInResult> =>
    Effect.promise(() => auth.signIn.emailOtp({ email, otp }))

  return { sendSignInCode, signIn, jar, baseUrl }
})

export interface TestApiClient extends HttpApiClient.ForApi<typeof Api> {}

const clientFor = (baseUrl: string, jar: ReturnType<typeof makeCookieJar>) => {
  const client: Effect.Effect<TestApiClient> = HttpApiClient.make(Api, { baseUrl }).pipe(
    Effect.provide(FetchHttpClient.layer),
    Effect.provideService(FetchHttpClient.Fetch, jar.fetch),
  )

  return client
}

export const anonymousClient = Effect.gen(function* () {
  const { baseUrl, jar } = yield* signedOutDevice

  return yield* clientFor(baseUrl, jar)
})

export const visitorSignedInAs = Effect.fnUntraced(function* (email: Email) {
  const testMailbox = yield* TestMailbox
  const { sendSignInCode, signIn, jar, baseUrl } = yield* signedOutDevice

  yield* sendSignInCode(email)

  const code = Option.getOrThrow(yield* testMailbox.lastSignInCode(email))
  const signedIn = yield* signIn(email, code)

  if (signedIn.error !== null) {
    return yield* Effect.die(new Error(`Sign-in failed with ${signedIn.error.status}`))
  }

  const userId = yield* Schema.decodeEffect(UserId)(signedIn.data.user.id)

  const client = yield* clientFor(baseUrl, jar)

  return { userId, email, client, jar, baseUrl }
})

export const signedInVisitor = Effect.gen(function* () {
  const secureRandom = yield* SecureRandom.SecureRandom

  return yield* visitorSignedInAs(Email.make(`visitor-${yield* secureRandom.uuidV7()}@example.com`))
})
