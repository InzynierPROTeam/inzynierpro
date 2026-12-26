import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { redactedSubmissionText } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { SubmissionField, SubmissionReference } from '../../domain/Submission.js'

type Stored<A> = Effect.Effect<A, InfrastructureError>

export type NewRedaction = SubmissionField & {
  readonly itemId: WorkItemId
  readonly submission: SubmissionReference
  readonly actorId: UserId
  readonly expiresAt: DateTime.Utc
  readonly replacement: typeof redactedSubmissionText
}

export type RestoredField = SubmissionField & { readonly sourceId: Uuid }

export class RedactionRepository extends Context.Service<
  RedactionRepository,
  {
    readonly redact: (redaction: NewRedaction) => Stored<Option.Option<Uuid>>
    readonly restore: (
      itemId: WorkItemId,
      redactionId: Uuid,
      now: DateTime.Utc,
    ) => Stored<Option.Option<RestoredField>>
    readonly move: (
      from: WorkItemId,
      to: WorkItemId,
      submission: SubmissionReference,
    ) => Stored<void>
    readonly moveAll: (from: WorkItemId, to: WorkItemId) => Stored<void>
    readonly purgeByAuthor: (userId: UserId) => Stored<void>
    readonly purgeExpired: (now: DateTime.Utc) => Stored<void>
  }
>()('backend/submissions/RedactionRepository') {}
