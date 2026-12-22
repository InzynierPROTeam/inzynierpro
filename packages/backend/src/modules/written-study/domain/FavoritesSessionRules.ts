import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'
import { type SessionCountSettings } from '~backend/modules/learning/domain/SessionCountRules.js'
import { writtenStudySettings } from '~backend/modules/written-study/domain/SessionPreviewRules.js'

export const favoritesSessionSettings = (
  favoriteQuestionCount: QuestionCount,
): Option.Option<SessionCountSettings> =>
  favoriteQuestionCount === 0
    ? Option.none()
    : Option.some(writtenStudySettings(favoriteQuestionCount))
