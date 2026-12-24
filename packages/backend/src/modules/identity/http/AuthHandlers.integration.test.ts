import { expect } from '@effect/vitest'
import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { Email } from '@inzpro/domain/common/email'
import { profileNameMaxLength } from '@inzpro/domain/modules/profiles/profile'
import { layer as redisLayer, Redis } from '@inzpro/redis'
import { DateTime, Effect, Layer, Option, Redacted, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { TestMailbox } from '~backend/testing/TestMailbox.js'
import { TestRedis } from '~backend/testing/TestRedis.js'
import { signedInVisitor, signedOutDevice } from '~backend/testing/TestVisitor.js'

import { AccountDeletionRepository } from '../application/ports/AccountDeletionRepository.js'
import * as Identity from '../layers.js'
import {
  currentSession,
  type Device,
  postAuth,
  request,
  sendCodeTo,
  sessionCookie,
  signInAgain,
} from '../testing/Devices.js'
import { Observations, observedServer } from '../testing/ObservedServer.js'

const googleClientId = 'test-google'

const unusedEmail = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => Email.make(`identity-${id}@example.com`)),
)

const accountOf = (device: Parameters<typeof currentSession>[0]) =>
  currentSession(device).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(CurrentSessionResponse)),
    Effect.map(session => session.user),
  )

const sendCode = (device: Device, email: Email, headers: Record<string, string> = {}) =>
  postAuth(device, 'email-otp/send-verification-otp', { email, type: 'sign-in' }, headers)

const bodyOf = (response: Response) => Effect.promise(() => response.json())

const forgetCached = Effect.fnUntraced(function* (key: string) {
  const testRedis = yield* TestRedis

  const forgotten = yield* Redis.pipe(
    Effect.flatMap(redis => Effect.promise(() => redis.del(key))),
    Effect.provide(redisLayer({ url: testRedis.url })),
    Effect.scoped,
  )

  expect(forgotten).toBe(1)
})

const socialSignIn = (device: Device, callbackURL: string) =>
  postAuth(device, 'sign-in/social', { provider: 'google', callbackURL, disableRedirect: true })

integration('the authentication routes', shared => {
  shared.layer(Layer.empty)(it => {
    it.effect.each(['', '   '])('give a new account without a name "%s" a lasting one', name =>
      Effect.gen(function* () {
        const email = yield* unusedEmail
        const first = yield* accountOf(yield* signInAgain(email, 'First', name))

        expect(first.name).toMatch(/^Inżynier#[0-9A-F]{6}$/)
        expect(first.image).toBeNull()
        expect(Schema.is(Schema.String.check(Schema.isUUID(7)))(first.id)).toBe(true)

        const again = yield* accountOf(yield* signInAgain(email, 'Second', 'Replacement'))

        expect(again).toEqual(first)
      }),
    )

    it.effect('keep a supplied name, trimmed to the longest a profile takes', () =>
      Effect.gen(function* () {
        const email = yield* unusedEmail
        const longest = 'a'.repeat(profileNameMaxLength)
        const device = yield* signInAgain(email, 'First', `  ${longest}tail  `)

        expect((yield* accountOf(device)).name).toBe(longest)
      }),
    )

    it.effect('end the session on sign-out, so a copied cookie stops working', () =>
      Effect.gen(function* () {
        const device = yield* signedInVisitor
        const cookie = device.jar.cookies.get(sessionCookie)!
        const copy = yield* signedOutDevice

        expect((yield* postAuth(device, 'sign-out')).status).toBe(200)

        copy.jar.cookies.set(sessionCookie, cookie)

        expect(device.jar.cookies.has(sessionCookie)).toBe(false)
        expect(yield* currentSession(copy)).toBeNull()
      }),
    )

    it.effect('keep a session that Redis no longer holds', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor
        const cookie = decodeURIComponent(visitor.jar.cookies.get(sessionCookie)!)

        yield* forgetCached(cookie.split('.')[0]!)

        expect(yield* currentSession(visitor)).toMatchObject({ user: { id: visitor.userId } })
      }),
    )

    it.effect('end another device of the caller, then every device', () =>
      Effect.gen(function* () {
        const owner = yield* signedInVisitor
        const revoked = yield* signInAgain(owner.email, 'Device to revoke')
        const kept = yield* signInAgain(owner.email, 'Device to keep')
        const stranger = yield* signedInVisitor
        const { data } = yield* owner.client.Identity.GetLoginSessions({ query: {} })
        const other = data.find(session => session.userAgent === 'Device to revoke')!

        expect((yield* postAuth(owner, 'revoke-session', { token: other.token })).status).toBe(200)
        expect(yield* currentSession(revoked)).toBeNull()
        expect(yield* currentSession(kept)).not.toBeNull()

        expect((yield* postAuth(owner, 'revoke-sessions')).status).toBe(200)
        expect(owner.jar.cookies.has(sessionCookie)).toBe(false)
        expect(yield* currentSession(kept)).toBeNull()
        expect(yield* currentSession(stranger)).not.toBeNull()
      }),
    )

    it.effect('send three codes to one client address, whatever other address it claims', () =>
      Effect.gen(function* () {
        const device = yield* signedOutDevice

        const claiming = (address: string) =>
          unusedEmail.pipe(
            Effect.flatMap(email => sendCode(device, email, { 'cf-connecting-ip': address })),
            Effect.map(response => response.status),
          )

        expect(
          yield* Effect.forEach(['10.0.0.1', '10.0.0.2', '10.0.0.3', '10.0.0.4'], claiming),
        ).toEqual([200, 200, 200, 429])
        expect((yield* sendCode(yield* signedOutDevice, yield* unusedEmail)).status).toBe(200)
      }),
    )

    it.effect('report a code that could not be sent', () =>
      Effect.gen(function* () {
        const testMailbox = yield* TestMailbox

        yield* testMailbox.failNextSend

        const response = yield* sendCode(yield* signedOutDevice, yield* unusedEmail)

        expect(response.status).toBe(503)
        expect(yield* bodyOf(response)).toMatchObject({ code: 'SIGN_IN_CODE_NOT_SENT' })
      }),
    )
  })

  shared.layer(onTestDatabase(Identity.adapters))(it => {
    it.effect('give an account waiting for deletion no code and no session', () =>
      Effect.gen(function* () {
        const accountDeletionRepository = yield* AccountDeletionRepository
        const leaving = yield* signedInVisitor
        const device = yield* signedOutDevice
        const otp = yield* sendCodeTo(device, leaving.email)

        yield* accountDeletionRepository.requestDeletion(leaving.userId, yield* DateTime.now)

        const signedIn = yield* postAuth(device, 'sign-in/email-otp', { email: leaving.email, otp })
        const resent = yield* sendCode(yield* signedOutDevice, leaving.email)

        for (const response of [signedIn, resent]) {
          expect(response.status).toBe(403)
          expect(yield* bodyOf(response)).toMatchObject({ code: 'ACCOUNT_DELETED' })
        }

        expect(yield* currentSession(device)).toBeNull()
      }),
    )
  })
})

integration('the authentication routes of a server with Google sign-in', shared => {
  shared.layer(
    observedServer({
      GOOGLE: Option.some({
        clientId: googleClientId,
        clientSecret: Redacted.make('test-only'),
      }),
    }),
  )(it => {
    it.effect('offer the Google account chooser and come back to the API', () =>
      Effect.gen(function* () {
        const response = yield* socialSignIn(yield* signedOutDevice, 'http://localhost:8001/start')

        const { url } = yield* Schema.decodeUnknownEffect(Schema.Struct({ url: Schema.String }))(
          yield* bodyOf(response),
        )

        const authorization = new URL(url)

        expect(authorization.origin).toBe('https://accounts.google.com')
        expect(authorization.searchParams.get('prompt')).toBe('select_account')
        expect(authorization.searchParams.get('redirect_uri')).toBe(
          'http://localhost:4000/api/v1/auth/callback/google',
        )
        expect(authorization.searchParams.get('client_id')).toBe(googleClientId)
      }),
    )

    it.effect('refuse an untrusted callback before leaving for Google', () =>
      Effect.gen(function* () {
        const response = yield* socialSignIn(yield* signedOutDevice, 'https://evil.example/start')

        expect(response.status).toBe(403)
      }),
    )

    it.effect('keep codes, tokens and e-mails out of logs and traces', () =>
      Effect.gen(function* () {
        const { logs, spans } = yield* Observations
        const testMailbox = yield* TestMailbox
        const email = yield* unusedEmail
        const first = yield* signedOutDevice
        const code = yield* sendCodeTo(first, email)

        yield* postAuth(first, 'sign-in/email-otp', { email, otp: code })
        yield* testMailbox.failNextSend
        yield* sendCode(yield* signedOutDevice, email)

        const retry = yield* signedOutDevice
        const nextCode = yield* sendCodeTo(retry, email)
        const wrongCode = nextCode === '000000' ? '111111' : '000000'

        yield* postAuth(retry, 'sign-in/email-otp', { email, otp: wrongCode })

        const response = yield* request(first, 'identity/session')

        const session = yield* Schema.decodeUnknownEffect(CurrentSessionResponse)(
          yield* bodyOf(response),
        )

        const traceId = response.headers.get('x-request-id')
        const serverSpan = spans.find(span => span.traceId === traceId && span.kind === 'server')
        const written = logs.join('\n')
        const token = decodeURIComponent(first.jar.cookies.get(sessionCookie)!).split('.')[0]!

        expect(serverSpan?.attributes.get('user.id')).toBe(session.user.id)
        expect(JSON.stringify([...(serverSpan?.attributes ?? [])])).not.toContain(email)

        const unsent = logs
          .filter(line => line.includes('Sign-in code not sent'))
          .map(line => line.replace(/,"fiberId":"#\d+"\}$/u, '}'))

        expect(unsent).not.toEqual([])
        expect(unsent.join('\n')).not.toMatch(/\b\d{6}\b/)
        expect(written).not.toContain(email)
        expect(written.toLowerCase()).not.toMatch(/\[auth\]:[^\n]*schema/)

        for (const secret of [code, nextCode, wrongCode, token]) {
          expect(written).not.toMatch(new RegExp(`(?<![\\w-])${secret}(?![\\w-])`))
        }
      }),
    )
  })
})

integration('the authentication routes while Redis is down', shared => {
  shared.layer(observedServer())(it => {
    it.effect('refuse requests and work again once it is back', () =>
      Effect.gen(function* () {
        const redis = yield* Redis
        const visitor = yield* signedInVisitor
        const device = yield* signedOutDevice
        const email = yield* unusedEmail

        redis.destroy()

        const session = yield* request(visitor, 'identity/session')

        expect(session.status).toBe(500)
        expect(yield* bodyOf(session)).toMatchObject({ type: 'internal_server_error' })
        expect((yield* postAuth(visitor, 'sign-out')).status).toBe(500)
        expect((yield* sendCode(device, email)).status).toBe(500)

        const testMailbox = yield* TestMailbox

        expect(yield* testMailbox.lastSignInCode(email)).toEqual(Option.none())

        yield* Effect.promise(() => redis.connect())

        expect(yield* currentSession(visitor)).toMatchObject({
          user: { id: visitor.userId },
        })
      }),
    )
  })
})
