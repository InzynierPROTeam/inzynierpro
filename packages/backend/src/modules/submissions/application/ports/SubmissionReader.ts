import type { Uuid } from '@inzpro/domain/common/id'
import type { CursorPage, OffsetPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  AuthoredSubmission,
  Submission,
  SubmissionRecord,
  SubmissionRedaction,
  SubmissionReference,
} from '../../domain/Submission.js'

type Stored<A> = Effect.Effect<A, InfrastructureError>

export class SubmissionReader extends Context.Service<
  SubmissionReader,
  {
    readonly mySubmissions: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<Submission>, InfrastructureError | InvalidCursor>
    readonly findByReferences: (
      references: ReadonlyArray<SubmissionReference>,
    ) => Stored<ReadonlyArray<SubmissionRecord>>
    readonly findWithFreeText: (userId: UserId) => Stored<ReadonlyArray<AuthoredSubmission>>
    readonly findRecalledQuestion: (
      setId: Uuid,
      position: RecalledQuestionPosition,
    ) => Stored<boolean>
    readonly redactions: (
      itemId: WorkItemId,
      now: DateTime.Utc,
      page: OffsetPageRequest<never>,
    ) => Stored<OffsetPage<SubmissionRedaction>>
    readonly original: (
      itemId: WorkItemId,
      redactionId: Uuid,
      now: DateTime.Utc,
    ) => Stored<Option.Option<string>>
  }
>()('backend/submissions/SubmissionReader') {}
