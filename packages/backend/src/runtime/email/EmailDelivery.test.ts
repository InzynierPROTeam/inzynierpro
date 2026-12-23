import { ConfigProvider, Effect, Layer } from 'effect'
import { expect, test } from 'vitest'

import { EmailLocal, EmailResend, EmailTest } from './EmailDelivery.js'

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
