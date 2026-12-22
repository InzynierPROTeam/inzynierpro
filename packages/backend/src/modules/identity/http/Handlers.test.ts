import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import {
  CurrentSessionResponse,
  LoginSessionsResponse,
} from '@inzpro/api-contracts/modules/identity/responses'
import { failingAdapter } from '@opencoredev/email-sdk/testing'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  sessionCookie,
  startTestApi,
  type TestApi,
  uniqueAddress,
} from '~backend/testing/legacy/ApiServer.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const uniqueEmail = (label: string) => `${label}-${SecureRandom.uuidV7Unsafe()}@example.com`

const lastCodeFor = (email: string) => api.lastCodeFor(email)

const otherCode = (code: string) => (code === '000000' ? '111111' : '000000')

const signedInVisitor = async (label: string) => {
  const visitor = api.visitor()
  const email = uniqueEmail(label)

  await visitor.sendCode(email)
  await visitor.signIn(email, lastCodeFor(email))

  const cookie = visitor.jar.cookies.get(sessionCookie)

  if (cookie === undefined) {
    throw new Error('Sign-in did not set a session cookie')
  }

  const token = decodeURIComponent(cookie).split('.')[0] ?? ''

  return { visitor, email, cookie, token }
}

describe('signing in with an email code', () => {
  test('email sign-in exposes the signed-in user through the session endpoint', async () => {
    const visitor = api.visitor()
    const email = uniqueEmail('new')

    expect((await visitor.sendCode(email)).error).toBeNull()
    expect((await visitor.signIn(email, lastCodeFor(email))).error).toBeNull()

    const session = await visitor.session()

    expect(session.status).toBe(200)
    expect(session.headers.get('cache-control')).toBe('private, no-store')

    const body = await session.json()

    expect(body).toMatchObject({
      user: { email, name: expect.stringMatching(/^Inżynier#[0-9A-F]{6}$/) },
    })

    const traceId = session.headers.get('x-request-id')
    const serverSpan = api.spans.find(span => span.traceId === traceId && span.kind === 'server')
    const attributes = JSON.stringify([...(serverSpan?.attributes ?? [])])

    expect(body).toMatchObject({ user: { id: serverSpan?.attributes.get('user.id') } })
    expect(attributes).not.toContain(email)
  })
})

describe('default account names', () => {
  test.each(['', '   '])('a blank name gets a persistent generated name (%j)', async name => {
    const visitor = api.visitor()
    const email = uniqueEmail('default-name')
    await visitor.sendCode(email)
    expect((await visitor.signIn(email, lastCodeFor(email), name)).error).toBeNull()

    const first = Schema.decodeUnknownSync(CurrentSessionResponse)(
      await (await visitor.session()).json(),
    )

    expect(first.user.name).toMatch(/^Inżynier#[0-9A-F]{6}$/)
    expect(Schema.is(Schema.String.check(Schema.isUUID(7)))(first.user.id)).toBe(true)
    expect(first.user.image).toBeNull()

    await visitor.signOut()
    await visitor.sendCode(email)
    expect((await visitor.signIn(email, lastCodeFor(email), 'Replacement name')).error).toBeNull()
    expect(await (await visitor.session()).json()).toMatchObject({
      user: { id: first.user.id, name: first.user.name },
    })
  })

  test('a supplied name is kept during account creation and subsequent sign-in', async () => {
    const visitor = api.visitor()
    const email = uniqueEmail('provided-name')
    await visitor.sendCode(email)
    expect((await visitor.signIn(email, lastCodeFor(email), 'Anna Kowalska')).error).toBeNull()
    expect(await (await visitor.session()).json()).toMatchObject({
      user: { name: 'Anna Kowalska' },
    })

    await visitor.signOut()
    await visitor.sendCode(email)
    expect((await visitor.signIn(email, lastCodeFor(email))).error).toBeNull()
    expect(await (await visitor.session()).json()).toMatchObject({
      user: { name: 'Anna Kowalska' },
    })
  })
})

describe('guest API access', () => {
  test('the session endpoint returns a private, non-cacheable null for a guest', async () => {
    const response = await api.visitor().session()

    expect(response.status).toBe(200)
    expect(await response.json()).toBeNull()
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })

  test('a protected endpoint refuses a guest with a typed error', async () => {
    const response = await api
      .visitor()
      .jar.fetch(new URL('/api/v1/preparation/paths', api.baseUrl))

    expect(response.status).toBe(401)
    expect(Schema.decodeUnknownSync(Unauthenticated)(await response.json())).toBeInstanceOf(
      Unauthenticated,
    )
  })
})

describe('durable session', () => {
  test('survives losing its Redis cache entry and an API restart', async () => {
    const { visitor, cookie, token } = await signedInVisitor('durable')

    expect(await api.redis.del(token)).toBe(1)
    expect((await visitor.session()).status).toBe(200)

    const restarted = await startTestApi()

    try {
      const reloaded = restarted.visitor()

      reloaded.jar.cookies.set(sessionCookie, cookie)

      expect((await reloaded.session()).status).toBe(200)
    } finally {
      await restarted.close()
    }
  })
})

describe('signing out', () => {
  test('revokes the session, so a copied cookie stops working', async () => {
    const { visitor, cookie, token } = await signedInVisitor('logout')

    expect((await visitor.signOut()).error).toBeNull()
    expect(visitor.jar.cookies.has(sessionCookie)).toBe(false)
    expect(await (await visitor.session()).json()).toBeNull()

    const replay = api.visitor()

    replay.jar.cookies.set(sessionCookie, cookie)

    expect(await (await replay.session()).json()).toBeNull()

    await api.redis.del(token)

    expect(await (await replay.session()).json()).toBeNull()
  })
})

describe('managing login sessions', () => {
  const decodePage = Schema.decodeUnknownSync(Schema.toCodecJson(LoginSessionsResponse))
  const decodeCurrentSession = Schema.decodeUnknownSync(CurrentSessionResponse)
  const sessionsUrl = () => new URL('/api/v1/identity/sessions', api.baseUrl)

  test('requires a valid session to read login devices', async () => {
    const response = await api.visitor().jar.fetch(sessionsUrl())

    expect(response.status).toBe(401)
  })

  test('pages through only the account’s devices with tokens for revocation', async () => {
    const { visitor, email, token } = await signedInVisitor('session-list')
    const otherDevice = api.visitor({ 'user-agent': 'Second device test browser' })
    await otherDevice.sendCode(email)
    expect((await otherDevice.signIn(email, lastCodeFor(email))).error).toBeNull()
    await signedInVisitor('unrelated-session')

    const firstUrl = sessionsUrl()
    firstUrl.searchParams.set('limit', '1')
    const response = await visitor.jar.fetch(firstUrl)

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const first = decodePage(await response.json())
    expect(first.data).toMatchObject([{ userAgent: 'Second device test browser' }])
    const cursor = first.meta.nextCursor
    expect(first.meta.hasMore).toBe(true)

    if (cursor === undefined) {
      throw new Error('Expected a cursor for the second session')
    }

    firstUrl.searchParams.set('cursor', cursor)
    const second = decodePage(await (await visitor.jar.fetch(firstUrl)).json())

    const { sessionId } = decodeCurrentSession(await (await visitor.session()).json())

    expect(second.data).toMatchObject([{ id: sessionId, token }])
    expect(second.meta.hasMore).toBe(false)
    expect(second.data[0]?.id).not.toBe(first.data[0]?.id)
  })

  test('revokes only another device belonging to the caller, then can sign out everywhere', async () => {
    const { visitor, email } = await signedInVisitor('session-revocation')
    const revoked = api.visitor({ 'user-agent': 'Device to revoke' })
    const retained = api.visitor({ 'user-agent': 'Device to keep' })

    for (const device of [revoked, retained]) {
      await device.sendCode(email)
      expect((await device.signIn(email, lastCodeFor(email))).error).toBeNull()
    }

    const { visitor: stranger } = await signedInVisitor('foreign-session')

    const list = async (device: typeof visitor) =>
      decodePage(await (await device.jar.fetch(sessionsUrl())).json())

    const { data } = await list(visitor)
    const other = data.find(session => session.userAgent === 'Device to revoke')

    if (other === undefined) {
      throw new Error('Expected the other device in the login sessions list')
    }

    const response = await visitor.jar.fetch(new URL('/api/v1/auth/revoke-session', api.baseUrl), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: other.token }),
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ status: true })
    expect(await (await revoked.session()).json()).toBeNull()
    expect((await list(visitor)).data.map(session => session.id)).not.toContain(other.id)
    expect(await (await retained.session()).json()).not.toBeNull()

    const all = await visitor.jar.fetch(new URL('/api/v1/auth/revoke-sessions', api.baseUrl), {
      method: 'POST',
    })

    expect(all.status).toBe(200)
    expect(visitor.jar.cookies.has(sessionCookie)).toBe(false)
    expect(await (await retained.session()).json()).toBeNull()
    expect(await (await stranger.session()).json()).not.toBeNull()
  })
})

describe('Redis rate-limit storage', () => {
  test('sending codes is rate limited per client address', async () => {
    const visitor = api.visitor()
    const sent = api.sentEmails.length

    for (let attempt = 0; attempt < 3; attempt++) {
      expect((await visitor.sendCode(uniqueEmail('limited'))).error).toBeNull()
    }

    expect((await visitor.sendCode(uniqueEmail('limited'))).error?.status).toBe(429)
    expect(api.sentEmails.length - sent).toBe(3)
  })

  test('only the trusted client address header separates clients', async () => {
    const address = uniqueAddress()

    const forged = (forgedAddress: string) =>
      api.visitor({ 'x-forwarded-for': address, 'cf-connecting-ip': forgedAddress })

    for (let attempt = 0; attempt < 3; attempt++) {
      expect((await forged(uniqueAddress()).sendCode(uniqueEmail('forged'))).error).toBeNull()
    }

    expect((await forged(uniqueAddress()).sendCode(uniqueEmail('forged'))).error?.status).toBe(429)
    expect((await api.visitor().sendCode(uniqueEmail('other-client'))).error).toBeNull()
  })
})

describe('mail delivery', () => {
  test('a code that could not be sent is reported, and the log holds no code', async () => {
    const failing = await startTestApi({ emailAdapter: failingAdapter() })

    try {
      const { error } = await failing.visitor().sendCode(uniqueEmail('undelivered'))

      expect(error).toMatchObject({ status: 503, code: 'SIGN_IN_CODE_NOT_SENT' })
      const logs = failing.logs.map(log => log.replace(/,"fiberId":"#\d+"\}$/u, '}')).join('\n')
      expect(logs).toContain('Sign-in code not sent')
      expect(logs).not.toMatch(/\b\d{6}\b/)
    } finally {
      await failing.close()
    }
  })
})

describe('telemetry', () => {
  test('logs contain neither sign-in codes nor session tokens', async () => {
    const { email, token } = await signedInVisitor('logs')
    const code = lastCodeFor(email)
    const retry = api.visitor()

    await retry.sendCode(email)

    const nextCode = lastCodeFor(email)

    await retry.signIn(email, otherCode(nextCode))

    const logs = api.logs.join('\n')

    expect(logs).not.toBe('')

    for (const secret of [code, nextCode, otherCode(nextCode), token]) {
      expect(logs).not.toContain(secret)
    }
  })
})

describe('database schema', () => {
  test('the identity migration matches the schema Better Auth validates at startup', async () => {
    await signedInVisitor('schema')

    const schemaReports = api.logs.filter(
      line => line.includes('[Auth]:') && line.toLowerCase().includes('schema'),
    )

    expect(schemaReports).toEqual([])
  })
})

describe('cross-origin session reads from the platform', () => {
  test('the preflight allows the trace headers the Effect HTTP client sends', async () => {
    const response = await fetch(new URL('/api/v1/identity/session', api.baseUrl), {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:8001',
        'access-control-request-method': 'GET',
        'access-control-request-headers': 'b3,traceparent',
      },
    })

    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:8001')
    expect(response.headers.get('access-control-allow-credentials')).toBe('true')
    expect(response.headers.get('access-control-allow-headers')?.split(',')).toEqual(
      expect.arrayContaining(['traceparent', 'b3']),
    )
  })
})
