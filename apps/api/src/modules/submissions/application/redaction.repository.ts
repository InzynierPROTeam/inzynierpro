import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { redactedSubmissionText } from '@inzpro/domain/modules/submissions/submission'
import type { RedactionField, WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type DateTime, type Option } from 'effect'
import type { SubmissionReference } from '~api/modules/submissions/domain/submission.model.js'

import type { SubmissionsWriteError } from './errors.js'

export type Field = { sourceId: Uuid; position: number; field: RedactionField }

type Result<A> = Effect.Effect<A, SubmissionsWriteError>

export class RedactionRepository extends Context.Service<
  RedactionRepository,
  {
    redact: (
      actor: UserId,
      item: WorkItemId,
      source: SubmissionReference,
      field: Field,
      expiry: DateTime.Utc,
      replacement: typeof redactedSubmissionText,
    ) => Result<Option.Option<Uuid>>

    transferAll: (from: WorkItemId, to: WorkItemId) => Result<void>
    transfer: (from: WorkItemId, to: WorkItemId, source: SubmissionReference) => Result<void>
    restore: (item: WorkItemId, id: Uuid, now: DateTime.Utc) => Result<Option.Option<Field>>
    purge: (id: Uuid, now: DateTime.Utc) => Result<void>
  }
>()('api/modules/submissions/RedactionRepository') {}
