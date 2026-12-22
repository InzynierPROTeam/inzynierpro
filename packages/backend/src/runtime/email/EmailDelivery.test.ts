import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { Email } from '@inzpro/domain/common/email'
import { EmailService, layer } from '@inzpro/email/email-service'
import { getSender } from '@inzpro/email/lib/address'
import { SignInCode, signInCodeSubject } from '@inzpro/email/templates/sign-in-code'
import { ConfigProvider, Effect, Layer, Option } from 'effect'
import { expect, test } from 'vitest'
import { latestSignInCode, outboxAdapter } from '~backend/runtime/email/DevelopmentOutbox.js'
import { EmailLocal, EmailResend, EmailTest } from '~backend/runtime/email/EmailDelivery.js'

test('the local inbox reports the latest sign-in code and ignores unrelated mail', async ({
  onTestFinished,
}) => {
  const directory = await mkdtemp(join(tmpdir(), 'inzpro-mail-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))
  const path = join(directory, 'outbox', 'emails.jsonl')
  expect(await latestSignInCode(path)).toEqual(Option.none())

  const send = (email: string, code: string, subject = signInCodeSubject) =>
    EmailService.use(service =>
      service.send({
        from: getSender('info'),
        to: [Email.make(email)],
        subject,
        template: SignInCode({ code, expiresInMinutes: 5 }),
      }),
    )

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* send('first@example.com', '123456')
      yield* send('second@example.com', '012345')
      yield* send('first@example.com', '654321', 'Other message')
    }).pipe(Effect.provide(layer(outboxAdapter(path)))),
  )

  expect(await latestSignInCode(path)).toEqual(
    Option.some({ email: 'second@example.com', code: '012345' }),
  )
})

test.each([
  { name: 'local', delivery: EmailLocal, config: {}, expected: 'Success' },
  { name: 'test', delivery: EmailTest, config: {}, expected: 'Success' },
  { name: 'Resend without a key', delivery: EmailResend, config: {}, expected: 'Failure' },
  {
    name: 'Resend with an empty key',
    delivery: EmailResend,
    config: { RESEND_API_KEY: '' },
    expected: 'Failure',
  },
  {
    name: 'Resend with a key',
    delivery: EmailResend,
    config: { RESEND_API_KEY: 're_test' },
    expected: 'Success',
  },
])('email layer configuration for $name', async ({ delivery, config, expected }) => {
  const result = await Effect.runPromiseExit(
    Layer.build(delivery).pipe(
      Effect.scoped,
      Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(config))),
    ),
  )

  expect(result._tag).toBe(expected)
})
