import { Cause, Effect, Schema } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { redactFailure } from '~backend/runtime/observability/RedactedFailure.js'

export class ToolRefused extends Schema.TaggedError<
  ToolRefused,
  { readonly brand: unique symbol }
>()('ToolRefused', { message: Schema.String }) {}

export const contentAccessRefusal = 'This account does not have a content permission.'

export const failedCall = 'The server could not complete the call. Try again later.'

export const refuse = (message: string) => Effect.fail(new ToolRefused({ message }))

export const tooManyProposals = 'Too many proposals in a short time. Wait a minute and try again.'

export const reportInfrastructureFailure = (error: InfrastructureError) =>
  Effect.logError('Infrastructure failure', Cause.fail(redactFailure(error.cause))).pipe(
    Effect.annotateLogs({ 'error.type': error.service }),
    Effect.andThen(Effect.annotateCurrentSpan('error.type', error.service)),
    Effect.andThen(refuse(failedCall)),
  )
