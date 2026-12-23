import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from '@effect/vitest'
import { Email } from '@inzpro/domain/common/email'
import { EmailService, layer } from '@inzpro/email/email-service'
import { getSender } from '@inzpro/email/lib/address'
import { SignInCode, signInCodeSubject } from '@inzpro/email/templates/sign-in-code'
import { Effect, Option } from 'effect'

import { latestSignInCode, outboxAdapter } from './DevelopmentOutbox.js'

const ownerOnly = { directory: '700', file: '600' }

const temporaryDirectory = Effect.acquireRelease(
  Effect.promise(() => mkdtemp(join(tmpdir(), 'inzpro-mail-'))),
  directory => Effect.promise(() => rm(directory, { recursive: true, force: true })),
)

const send = (email: string, code: string, subject = signInCodeSubject) =>
  EmailService.use(service =>
    service.send({
      from: getSender('info'),
      to: [Email.make(email)],
      subject,
      template: SignInCode({ code, expiresInMinutes: 5 }),
    }),
  )

const permissionsOf = (path: string) =>
  Effect.promise(() => stat(path)).pipe(Effect.map(({ mode }) => (mode & 0o777).toString(8)))

const latestCode = (path: string) => Effect.promise(() => latestSignInCode(path))

describe('DevelopmentOutbox', () => {
  it.effect('reports the latest sign-in code and ignores unrelated mail', () =>
    Effect.gen(function* () {
      const path = join(yield* temporaryDirectory, 'outbox', 'emails.jsonl')
      const empty = yield* latestCode(path)

      yield* Effect.gen(function* () {
        yield* send('first@example.com', '123456')
        yield* send('second@example.com', '012345')
        yield* send('first@example.com', '654321', 'Other message')
      }).pipe(Effect.provide(layer(outboxAdapter(path))))

      expect(empty).toEqual(Option.none())
      expect(yield* latestCode(path)).toEqual(
        Option.some({ email: 'second@example.com', code: '012345' }),
      )
    }),
  )

  it.effect('keeps the codes readable by their owner only', () =>
    Effect.gen(function* () {
      const directory = join(yield* temporaryDirectory, 'outbox')
      const path = join(directory, 'emails.jsonl')

      yield* send('first@example.com', '123456').pipe(Effect.provide(layer(outboxAdapter(path))))

      expect({
        directory: yield* permissionsOf(directory),
        file: yield* permissionsOf(path),
      }).toEqual(ownerOnly)
    }),
  )

  it.effect('does not mistake an unreadable inbox for an empty one', () =>
    Effect.gen(function* () {
      const path = join(yield* temporaryDirectory, 'emails.jsonl')

      yield* Effect.promise(() => mkdir(path))

      const failure = yield* Effect.flip(Effect.tryPromise(() => latestSignInCode(path)))

      expect(failure.cause).toMatchObject({ code: 'EISDIR' })
    }),
  )
})
