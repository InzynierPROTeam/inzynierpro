import type { Email } from '@inzpro/domain/common/email'
import { EmailService, make } from '@inzpro/email/email-service'
import { failingAdapter, memoryAdapter } from '@opencoredev/email-sdk/testing'
import { Context, Effect, Layer, Option } from 'effect'

const signInCode = /\b(\d{6})\b/

export class TestMailbox extends Context.Service<
  TestMailbox,
  {
    readonly lastSignInCode: (email: Email) => Effect.Effect<Option.Option<string>>
    readonly failNextSend: Effect.Effect<void>
    readonly reset: Effect.Effect<void>
  }
>()('api/test/harness/TestMailbox') {
  static readonly layer = Layer.effectContext(
    Effect.sync(() => {
      const delivered = memoryAdapter()
      const rejected = failingAdapter()
      let failures = 0

      const emailService = make({
        ...delivered,
        send: (message, options) => {
          if (failures === 0) {
            return delivered.send(message, options)
          }

          failures -= 1

          return rejected.send(message, options)
        },
      })

      const testMailbox = TestMailbox.of({
        lastSignInCode: email =>
          Effect.sync(() => {
            const sent = delivered.raw?.sent.findLast(({ message }) =>
              [message.to].flat().some(address => address === email),
            )

            return Option.fromUndefinedOr(sent?.message.text?.match(signInCode)?.[1])
          }),
        failNextSend: Effect.sync(() => {
          failures = 1
        }),
        reset: Effect.sync(() => {
          failures = 0
        }),
      })

      return Context.make(EmailService, emailService).pipe(Context.add(TestMailbox, testMailbox))
    }),
  )
}
