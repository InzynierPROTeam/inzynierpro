import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  ExamFeedbackAnswers,
  ExamFeedbackProgress,
  ExamFeedbackRecord,
} from '../../domain/ExamFeedback.js'

export type ExamFeedbackKey = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly examSessionId: ExamSessionId
  readonly examPart: ExamPart
}

export class ExamFeedbackRepository extends Context.Service<
  ExamFeedbackRepository,
  {
    readonly save: (
      key: ExamFeedbackKey,
      answers: ExamFeedbackAnswers,
      progress: ExamFeedbackProgress,
    ) => Effect.Effect<ExamFeedbackRecord, InfrastructureError>
    readonly dismiss: (
      key: ExamFeedbackKey,
      dismissedAt: DateTime.Utc,
    ) => Effect.Effect<ExamFeedbackRecord, InfrastructureError>
    readonly forget: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/submissions/ExamFeedbackRepository') {}
