import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { redactedSubmissionText } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type DateTime, type Option } from 'effect'
import type { SubmissionField } from '~backend/modules/submissions/domain/RedactionModel.js'
import type { SubmissionReference } from '~backend/modules/submissions/domain/SubmissionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

type Result<A> = Effect.Effect<A, InfrastructureError>

export class RedactionRepository extends Context.Service<
  RedactionRepository,
  {
    redact: (
      actor: UserId,
      item: WorkItemId,
      source: SubmissionReference,
      field: SubmissionField,
      expiry: DateTime.Utc,
      replacement: typeof redactedSubmissionText,
    ) => Result<Option.Option<Uuid>>

    transferAll: (from: WorkItemId, to: WorkItemId) => Result<void>
    transfer: (from: WorkItemId, to: WorkItemId, source: SubmissionReference) => Result<void>
    restore: (
      item: WorkItemId,
      id: Uuid,
      now: DateTime.Utc,
    ) => Result<Option.Option<SubmissionField>>
    purge: (id: Uuid, now: DateTime.Utc) => Result<void>
  }
>()('api/modules/submissions/RedactionRepository') {}
