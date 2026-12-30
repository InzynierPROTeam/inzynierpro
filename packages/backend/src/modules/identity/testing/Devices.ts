import { expect } from '@effect/vitest'
import type { Email } from '@inzpro/domain/common/email'
import { Effect, Option } from 'effect'
import { TestMailbox } from '~backend/testing/TestMailbox.js'
import { signedOutDevice } from '~backend/testing/TestVisitor.js'

export const sessionCookie = 'inzynierpro.session_token'

export type Device = Effect.Success<typeof signedOutDevice>

export const request = (
  device: Pick<Device, 'jar' | 'baseUrl'>,
  path: string,
  init: RequestInit = {},
) => Effect.promise(() => device.jar.fetch(new URL(`/api/v1/${path}`, device.baseUrl), init))

type AuthBody = Readonly<Record<string, string | boolean | undefined>>

export const postAuth = (
  device: Pick<Device, 'jar' | 'baseUrl'>,
  path: string,
  body: AuthBody = {},
  headers: Record<string, string> = {},
) =>
  request(device, `auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

export const currentSession = (device: Pick<Device, 'jar' | 'baseUrl'>) =>
  request(device, 'identity/session').pipe(
    Effect.flatMap(response => Effect.promise<unknown>(() => response.json())),
  )

export const sendCodeTo = Effect.fnUntraced(function* (device: Device, email: Email) {
  const testMailbox = yield* TestMailbox

  yield* device.sendSignInCode(email)

  return Option.getOrThrow(yield* testMailbox.lastSignInCode(email))
})

export const signInAgain = Effect.fnUntraced(function* (
  email: Email,
  userAgent: string,
  name?: string,
) {
  const device = yield* signedOutDevice
  const otp = yield* sendCodeTo(device, email)

  const response = yield* postAuth(
    device,
    'sign-in/email-otp',
    { email, otp, name },
    { 'user-agent': userAgent },
  )

  expect(response.status).toBe(200)

  return device
})
