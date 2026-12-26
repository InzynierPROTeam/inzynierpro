import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { favoritesStudySession } from '@inzpro/domain/modules/learning/study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { isAllowedQuestionCount, StaleSessionScope } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import {
  createStudySession,
  refuseUnfinishedSession,
  requirePathCategory,
} from '../StudySessionStart.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: Option.Option<OralQuestionCategoryId>
  readonly questionCount: QuestionCount
}

export const execute = Effect.fn('OralStudy.StartFavoritesSessionCommand.execute')(function* ({
  userId,
  pathId,
  categoryId,
  questionCount,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const personalQuestionReader = yield* PersonalQuestionReader
  const preparationAccess = yield* PreparationAccess

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const { goal } = yield* preparationAccess.require(userId, pathId, {
        part: oralExamAccess,
      })

      yield* requirePathCategory(userId, pathId, categoryId)
      yield* refuseUnfinishedSession(userId, pathId, favoritesStudySession, categoryId)

      const settings = SessionSettingsPolicy.favoritesSessionSettings(
        yield* personalQuestionReader.favoriteCount(userId, pathId, categoryId),
      )

      if (Option.isNone(settings) || !isAllowedQuestionCount(settings.value, questionCount)) {
        return yield* new StaleSessionScope()
      }

      const questions = yield* personalQuestionReader.favoriteCandidates(
        userId,
        pathId,
        categoryId,
        questionCount,
      )

      return yield* createStudySession(
        {
          userId,
          qualificationPathId: pathId,
          kind: favoritesStudySession,
          categoryId,
          goalVersion: goal.version,
          questions,
        },
        questionCount,
      )
    }),
  )
})
