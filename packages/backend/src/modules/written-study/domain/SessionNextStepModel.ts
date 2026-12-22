import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  continueStudyNextStep,
  reviewNextStep,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import type { Option } from 'effect'
import type { SessionPreview } from '~backend/modules/written-study/domain/SessionPreviewRules.js'
import type { SessionDocument } from '~backend/modules/written-study/domain/StudyDocumentModel.js'
import type { StudySession } from '~backend/modules/written-study/domain/StudySessionModel.js'

export type SessionNextStep =
  | {
      readonly type: typeof reviewNextStep
      readonly document: Option.Option<SessionDocument>
      readonly dueCount: QuestionCount
    }
  | {
      readonly type: typeof continueStudyNextStep
      readonly session: StudySession
    }
  | {
      readonly type: typeof startStudyNextStep
      readonly preview: SessionPreview
    }
