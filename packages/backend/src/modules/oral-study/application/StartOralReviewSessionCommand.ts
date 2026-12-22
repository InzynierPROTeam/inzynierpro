import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { reviewStudySession } from '@inzpro/domain/modules/learning/study-session'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { StaleSessionScope } from '~backend/modules/learning/domain/Errors.js'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import { isAllowedQuestionCount } from '~backend/modules/learning/domain/SessionCountRules.js'
import { studyMomentAt } from '~backend/modules/learning/domain/StudyDayRules.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import {
  OralCategoryNotOnPath,
  UnfinishedOralSessionExists,
} from '~backend/modules/oral-study/domain/Errors.js'
import { oralQuestionFilter } from '~backend/modules/oral-study/domain/OralQuestionScopeRules.js'
import { oralReviewSettings } from '~backend/modules/oral-study/domain/OralReviewSessionRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const startOralReviewSession = Effect.fn('Study.startOralReviewSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  questionCount: QuestionCount,
  questionScope: OralQuestionScope,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const assignment = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
      const { reportedIn } = yield* oralQuestionFilter(questionScope, assignment.districtChamber)

      if (Option.isSome(categoryId)) {
        const category = yield* oralStudyReader.category(
          userId,
          pathId,
          currentLearningRound(yield* oralStudyReader.learningRound(userId, pathId)),
          categoryId.value,
          Option.none(),
        )

        if (Option.isNone(category)) {
          return yield* new OralCategoryNotOnPath()
        }
      }

      const unfinished = yield* oralStudyReader.unfinishedReviewSession(userId, pathId, categoryId)

      if (Option.isSome(unfinished)) {
        return yield* new UnfinishedOralSessionExists({
          sessionId: unfinished.value.id,
          currentPosition: unfinished.value.currentPosition,
        })
      }

      const moment = studyMomentAt(yield* DateTime.now)

      const queue = yield* oralStudyReader.reviewQueue(
        userId,
        pathId,
        categoryId,
        moment,
        reportedIn,
      )

      const settings = oralReviewSettings(queue.dueCount)

      if (Option.isNone(settings) || !isAllowedQuestionCount(settings.value, questionCount)) {
        return yield* new StaleSessionScope()
      }

      const candidates = yield* oralStudyReader.reviewCandidates(
        userId,
        pathId,
        categoryId,
        moment,
        questionCount,
        reportedIn,
      )

      if (candidates.length !== questionCount) {
        return yield* new StaleSessionScope()
      }

      return yield* oralStudyRepository.createSession({
        userId,
        qualificationPathId: pathId,
        kind: reviewStudySession,
        categoryId,
        goalVersion: assignment.goal.version,
        questions: candidates,
      })
    }),
  )
})
