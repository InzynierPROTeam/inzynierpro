import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { favoritesStudySession } from '@inzpro/domain/modules/learning/study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { StaleSessionScope } from '~backend/modules/learning/domain/Errors.js'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import { isAllowedQuestionCount } from '~backend/modules/learning/domain/SessionCountRules.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import {
  OralCategoryNotOnPath,
  UnfinishedOralSessionExists,
} from '~backend/modules/oral-study/domain/Errors.js'
import { oralReviewSettings } from '~backend/modules/oral-study/domain/OralReviewSessionRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const startOralFavoritesSession = Effect.fn('Study.startOralFavoritesSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  questionCount: QuestionCount,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const assignment = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })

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

      const unfinished = yield* oralStudyReader.unfinishedFavoritesSession(
        userId,
        pathId,
        categoryId,
      )

      if (Option.isSome(unfinished)) {
        return yield* new UnfinishedOralSessionExists({
          sessionId: unfinished.value.id,
          currentPosition: unfinished.value.currentPosition,
        })
      }

      const settings = oralReviewSettings(
        yield* oralStudyReader.favoriteQuestionCount(userId, pathId, categoryId),
      )

      if (Option.isNone(settings) || !isAllowedQuestionCount(settings.value, questionCount)) {
        return yield* new StaleSessionScope()
      }

      const candidates = yield* oralStudyReader.favoriteCandidates(
        userId,
        pathId,
        categoryId,
        questionCount,
      )

      if (candidates.length !== questionCount) {
        return yield* new StaleSessionScope()
      }

      return yield* oralStudyRepository.createSession({
        userId,
        qualificationPathId: pathId,
        kind: favoritesStudySession,
        categoryId,
        goalVersion: assignment.goal.version,
        questions: candidates,
      })
    }),
  )
})
