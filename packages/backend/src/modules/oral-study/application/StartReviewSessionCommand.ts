import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { reviewStudySession } from '@inzpro/domain/modules/learning/study-session'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import {
  isAllowedQuestionCount,
  StaleSessionScope,
  studyMomentAt,
} from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as OralQuestionScopePolicy from '../domain/OralQuestionScopePolicy.js'
import * as SessionSettingsPolicy from '../domain/SessionSettingsPolicy.js'
import { ReviewQueueReader } from './ports/ReviewQueueReader.js'
import {
  createStudySession,
  refuseUnfinishedSession,
  requirePathCategory,
} from './StudySessionStart.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: Option.Option<OralQuestionCategoryId>
  readonly questionCount: QuestionCount
  readonly questionScope: OralQuestionScope
}

export const execute = Effect.fn('OralStudy.StartReviewSessionCommand.execute')(function* ({
  userId,
  pathId,
  categoryId,
  questionCount,
  questionScope,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const reviewQueueReader = yield* ReviewQueueReader
  const preparationAccess = yield* PreparationAccess

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const { goal, districtChamber } = yield* preparationAccess.require(userId, pathId, {
        part: oralExamAccess,
      })

      const { reportedIn } = yield* OralQuestionScopePolicy.oralQuestionFilter(
        questionScope,
        districtChamber,
      )

      yield* requirePathCategory(userId, pathId, categoryId)
      yield* refuseUnfinishedSession(userId, pathId, reviewStudySession, categoryId)

      const moment = studyMomentAt(yield* DateTime.now)
      const queue = yield* reviewQueueReader.queue(userId, pathId, categoryId, moment, reportedIn)
      const settings = SessionSettingsPolicy.reviewSessionSettings(queue.dueCount)

      if (Option.isNone(settings) || !isAllowedQuestionCount(settings.value, questionCount)) {
        return yield* new StaleSessionScope()
      }

      const questions = yield* reviewQueueReader.candidates(
        userId,
        pathId,
        categoryId,
        moment,
        questionCount,
        reportedIn,
      )

      return yield* createStudySession(
        {
          userId,
          qualificationPathId: pathId,
          kind: reviewStudySession,
          categoryId,
          goalVersion: goal.version,
          questions,
        },
        questionCount,
      )
    }),
  )
})
