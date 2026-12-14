import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { redactedSubmissionText } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { type DateTime, type Option, Context, Effect, Layer } from 'effect'

import type { SubmissionField } from '../domain/redaction.model.js'
import type { SubmissionReference } from '../domain/submission.model.js'
import type { SubmissionsWriteError } from './errors.js'
import { RedactionRepository } from './redaction.repository.js'

export class RedactionService extends Context.Service<
  RedactionService,
  {
    readonly redact: (
      actor: UserId,
      item: WorkItemId,
      source: SubmissionReference,
      field: SubmissionField,
      expiry: DateTime.Utc,
      replacement: typeof redactedSubmissionText,
    ) => Effect.Effect<Option.Option<Uuid>, SubmissionsWriteError>
    readonly restore: (
      item: WorkItemId,
      redactionId: Uuid,
      now: DateTime.Utc,
    ) => Effect.Effect<Option.Option<SubmissionField>, SubmissionsWriteError>
    readonly transfer: (
      from: WorkItemId,
      to: WorkItemId,
      source: SubmissionReference,
    ) => Effect.Effect<void, SubmissionsWriteError>
    readonly transferAll: (
      from: WorkItemId,
      to: WorkItemId,
    ) => Effect.Effect<void, SubmissionsWriteError>
    readonly purge: (
      redactionId: Uuid,
      now: DateTime.Utc,
    ) => Effect.Effect<void, SubmissionsWriteError>
  }
>()('api/modules/submissions/RedactionService') {
  static readonly layer = Layer.effect(
    RedactionService,
    Effect.gen(function* () {
      const redactionRepository = yield* RedactionRepository

      return RedactionService.of({
        redact: Effect.fn('RedactionService.redact')(
          (actor, item, source, field, expiry, replacement) =>
            redactionRepository.redact(actor, item, source, field, expiry, replacement),
        ),
        restore: Effect.fn('RedactionService.restore')((item, redactionId, now) =>
          redactionRepository.restore(item, redactionId, now),
        ),
        transfer: Effect.fn('RedactionService.transfer')((from, to, source) =>
          redactionRepository.transfer(from, to, source),
        ),
        transferAll: Effect.fn('RedactionService.transferAll')((from, to) =>
          redactionRepository.transferAll(from, to),
        ),
        purge: Effect.fn('RedactionService.purge')((redactionId, now) =>
          redactionRepository.purge(redactionId, now),
        ),
      })
    }),
  )
}
