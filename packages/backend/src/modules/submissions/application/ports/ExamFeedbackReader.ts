import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ExamFeedbackRecord } from '../../domain/ExamFeedback.js'

export class ExamFeedbackReader extends Context.Service<
  ExamFeedbackReader,
  {
    readonly find: (
      userId: UserId,
      pathId: QualificationPathId,
      examSessionId: ExamSessionId,
    ) => Effect.Effect<ReadonlyArray<ExamFeedbackRecord>, InfrastructureError>
  }
>()('backend/submissions/ExamFeedbackReader') {}
