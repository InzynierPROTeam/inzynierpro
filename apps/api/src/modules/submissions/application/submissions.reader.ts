import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { CursorPage, CursorPageRequest, InvalidCursor } from '~api/lib/cursor-pagination.js'
import type { ExamFeedbackRecord } from '~api/modules/submissions/domain/exam-feedback.model.js'
import type { Submission } from '~api/modules/submissions/domain/submission.model.js'

import type { SubmissionsReadError } from './errors.js'

export class SubmissionsReader extends Context.Service<
  SubmissionsReader,
  {
    readonly mySubmissions: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<Submission>, SubmissionsReadError | InvalidCursor>
    readonly examFeedback: (
      userId: UserId,
      pathId: QualificationPathId,
      examSessionId: ExamSessionId,
    ) => Effect.Effect<ReadonlyArray<ExamFeedbackRecord>, SubmissionsReadError>
  }
>()('api/modules/submissions/SubmissionsReader') {}
