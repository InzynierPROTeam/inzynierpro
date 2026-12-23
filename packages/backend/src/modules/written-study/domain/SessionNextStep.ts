import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  continueStudyNextStep,
  reviewNextStep,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import type { Option } from 'effect'

import type { SessionPreview } from './SessionPreview.js'
import type { SessionDocument } from './StudyMaterial.js'
import type { StudySession } from './StudySession.js'

export type ReviewScope = { readonly documentId: Option.Option<ReferenceDocumentId> }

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
