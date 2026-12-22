import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type { ExamFeedbackRecord } from '~backend/modules/submissions/domain/ExamFeedbackModel.js'
import type { Submission } from '~backend/modules/submissions/domain/SubmissionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class SubmissionsReader extends Context.Service<
  SubmissionsReader,
  {
    readonly mySubmissions: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<Submission>, InfrastructureError | InvalidCursor>
    readonly examFeedback: (
      userId: UserId,
      pathId: QualificationPathId,
      examSessionId: ExamSessionId,
    ) => Effect.Effect<ReadonlyArray<ExamFeedbackRecord>, InfrastructureError>
  }
>()('api/modules/submissions/SubmissionsReader') {}
