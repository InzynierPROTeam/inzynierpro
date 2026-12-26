import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { redactedSubmissionText } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as RedactionPolicy from '../domain/RedactionPolicy.js'
import type { SubmissionField, SubmissionReference } from '../domain/Submission.js'
import { RedactionRepository, type RestoredField } from './ports/RedactionRepository.js'

export class SubmissionRedactions extends Context.Service<
  SubmissionRedactions,
  {
    readonly redact: (
      actorId: UserId,
      itemId: WorkItemId,
      submission: SubmissionReference,
      field: SubmissionField,
    ) => Effect.Effect<Option.Option<Uuid>, InfrastructureError>
    readonly restore: (
      itemId: WorkItemId,
      redactionId: Uuid,
    ) => Effect.Effect<Option.Option<RestoredField>, InfrastructureError>
    readonly move: (
      from: WorkItemId,
      to: WorkItemId,
      submission: Option.Option<SubmissionReference>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/submissions/SubmissionRedactions') {
  static readonly layer = Layer.effect(
    SubmissionRedactions,
    Effect.gen(function* () {
      const redactionRepository = yield* RedactionRepository

      return SubmissionRedactions.of({
        redact: Effect.fn('Submissions.SubmissionRedactions.redact')(
          function* (actorId, itemId, submission, field) {
            if (!RedactionPolicy.isRedactable(submission.type, field)) {
              return Option.none<Uuid>()
            }

            return yield* redactionRepository.redact({
              ...field,
              itemId,
              submission,
              actorId,
              expiresAt: RedactionPolicy.redactionExpiry(yield* DateTime.now),
              replacement: redactedSubmissionText,
            })
          },
        ),
        restore: Effect.fn('Submissions.SubmissionRedactions.restore')(
          function* (itemId, redactionId) {
            return yield* redactionRepository.restore(itemId, redactionId, yield* DateTime.now)
          },
        ),
        move: Effect.fn('Submissions.SubmissionRedactions.move')((from, to, submission) =>
          Option.match(submission, {
            onNone: () => redactionRepository.moveAll(from, to),
            onSome: found => redactionRepository.move(from, to, found),
          }),
        ),
      })
    }),
  )
}
