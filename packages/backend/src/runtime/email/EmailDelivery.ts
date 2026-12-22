import { EmailService, layer, layerResend, make } from '@inzpro/email/email-service'
import { memoryAdapter } from '@opencoredev/email-sdk/testing'
import { Config, Effect, Layer, Schema } from 'effect'
import { developmentOutbox, outboxAdapter } from '~backend/runtime/email/DevelopmentOutbox.js'

export const EmailLocal = layer(outboxAdapter(developmentOutbox))

export const EmailTest = Layer.sync(EmailService, () => make(memoryAdapter()))

export const EmailResend = Layer.unwrap(
  Effect.map(Config.schema(Schema.Redacted(Schema.NonEmptyString), 'RESEND_API_KEY'), apiKey =>
    layerResend({ apiKey }),
  ),
)
