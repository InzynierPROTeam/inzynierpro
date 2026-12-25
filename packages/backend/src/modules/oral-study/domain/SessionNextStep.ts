import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  reviewNextStep,
  continueStudyNextStep,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import type { Option } from 'effect'

import type { SessionPreview } from './SessionPreview.js'
import type { StudySession } from './StudySession.js'

export type ReviewScope = { readonly categoryId: Option.Option<OralQuestionCategoryId> }

export type SessionNextStep =
  | {
      readonly type: typeof reviewNextStep
      readonly category: Option.Option<{
        readonly id: OralQuestionCategoryId
        readonly name: string
      }>
      readonly dueQuestionCount: QuestionCount
    }
  | {
      readonly type: typeof continueStudyNextStep
      readonly session: StudySession
    }
  | {
      readonly type: typeof startStudyNextStep
      readonly preview: SessionPreview
    }
