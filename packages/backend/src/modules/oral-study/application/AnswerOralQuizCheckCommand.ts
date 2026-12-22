import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralKnowledgeCheckOptionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  type BadgeCode,
  firstCompletedOralQuizBadge,
  perfectOralQuizBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { quizCheckXpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import {
  type OralQuizCheckPosition,
  oralQuizCheckLimit,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { LearningRewardsService } from '~backend/modules/learning-xp/application/AwardXpService.js'
import { noLearningRewards } from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import { reachedStreakAchievements } from '~backend/modules/learning-xp/domain/LearningRewardRules.js'
import { ReviewScheduler } from '~backend/modules/learning/application/ReviewSchedulerService.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'
import { OralSessionQuizReader } from '~backend/modules/oral-study/application/OralSessionQuizReader.js'
import { OralSessionQuizRepository } from '~backend/modules/oral-study/application/OralSessionQuizRepository.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import {
  OralQuizCheckAlreadyChecked,
  OralQuizCheckMissing,
  OralQuizCheckRevoked,
  OralQuizSelectionNotAllowed,
} from '~backend/modules/oral-study/domain/Errors.js'
import {
  OralReviewEvidence,
  oralReviewRulesVersion,
} from '~backend/modules/oral-study/domain/OralReviewStateModel.js'
import type { OralQuizCheck } from '~backend/modules/oral-study/domain/OralSessionQuizModel.js'
import {
  isAllowedSelection,
  isCorrectSelection,
  knowledgeCheckReviewRating,
} from '~backend/modules/oral-study/domain/OralSessionQuizRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StreakActivityService } from '~backend/modules/streak/application/StreakActivityService.js'

import { quizCheckXp } from '../domain/OralXpRules.js'

const sameSelection = (
  stored: ReadonlyArray<OralKnowledgeCheckOptionId>,
  submitted: ReadonlyArray<OralKnowledgeCheckOptionId>,
) => stored.length === submitted.length && submitted.every(optionId => stored.includes(optionId))

const applyQuizEvidence = Effect.fn('Study.applyQuizEvidence')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  check: OralQuizCheck,
  isCorrect: boolean,
  answeredAt: DateTime.Utc,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const reviewScheduler = yield* ReviewScheduler

  const rating = knowledgeCheckReviewRating({
    isCorrect,
    answersCurrentContent: yield* oralStudyReader.carriesCurrentContent(check.oralRevisionId),
  })

  if (Option.isNone(rating)) {
    return
  }

  const card = yield* oralStudyReader.reviewState(userId, pathId, check.questionId)

  yield* oralStudyRepository.storeReviewState({
    userId,
    qualificationPathId: pathId,
    questionId: check.questionId,
    oralRevisionId: check.oralRevisionId,
    evidence: OralReviewEvidence.QuizAnswer({ quizId: check.quizId, position: check.position }),
    rulesVersion: oralReviewRulesVersion,
    card: reviewScheduler.review(check.questionId, card, rating.value, answeredAt),
  })
})

export const answerOralQuizCheck = Effect.fn('Study.answerOralQuizCheck')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
  position: OralQuizCheckPosition,
  optionIds: ReadonlyArray<OralKnowledgeCheckOptionId>,
) {
  const oralSessionQuizReader = yield* OralSessionQuizReader
  const oralSessionQuizRepository = yield* OralSessionQuizRepository
  const userLockService = yield* UserLockService

  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      const learningRewardsService = yield* LearningRewardsService
      const streakActivityService = yield* StreakActivityService

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
      const found = yield* oralSessionQuizReader.check(userId, pathId, sessionId, position)

      if (Option.isNone(found)) {
        return yield* new OralQuizCheckMissing()
      }

      const check = found.value
      let rewards = noLearningRewards
      let awardedXp = LearningXp.make(0)

      if (Option.isSome(check.answer)) {
        if (!sameSelection(check.answer.value.selectedOptionIds, optionIds)) {
          return yield* new OralQuizCheckAlreadyChecked()
        }
      } else {
        if (check.isWithdrawn) {
          return yield* new OralQuizCheckRevoked()
        }

        if (!isAllowedSelection(check.format, check.options, optionIds)) {
          return yield* new OralQuizSelectionNotAllowed()
        }

        const isCorrect = isCorrectSelection(check.options, optionIds)
        const answeredAt = yield* DateTime.now

        awardedXp = yield* learningRewardsService.awardXp({
          userId,
          pathId,
          examSessionId: goal.examSessionId,
          reason: quizCheckXpReason,
          amount: quizCheckXp(isCorrect),
          awardKey: `quiz:${check.quizId}:${position}`,
          awardedAt: answeredAt,
        })

        yield* oralSessionQuizRepository.recordAnswer(check.quizId, position, {
          earnedXp: awardedXp,
          selectedOptionIds: optionIds,
          isCorrect,
          answeredAt,
        })
        yield* oralSessionQuizRepository.recordCheckStatistic({
          knowledgeCheckRevisionId: check.knowledgeCheckRevisionId,
          isCorrect,
          studyDay: studyDayOf(answeredAt).start,
        })
        yield* applyQuizEvidence(userId, pathId, check, isCorrect, answeredAt)

        const streak = yield* streakActivityService.recordStreakAnswers(
          userId,
          answeredAt,
          DailyAnswerCount.make(1),
        )

        const updatedQuiz = yield* oralSessionQuizReader.quiz(userId, pathId, sessionId)
        const badges: Array<BadgeCode> = []

        if (
          Option.isSome(updatedQuiz) &&
          updatedQuiz.value.answeredCount === updatedQuiz.value.answerableCount
        ) {
          const quiz = updatedQuiz.value
          badges.push(firstCompletedOralQuizBadge)

          if (
            quiz.answeredCount >= oralQuizCheckLimit &&
            !(yield* oralSessionQuizReader.hasIncorrectAnswer(quiz.id))
          ) {
            badges.push(perfectOralQuizBadge)
          }
        }

        rewards = yield* learningRewardsService.grantLearningRewards(
          { userId, pathId, examSessionId: goal.examSessionId, at: answeredAt },
          reachedStreakAchievements(streak),
          badges,
        )
      }

      const result = Option.all({
        check: yield* oralSessionQuizReader.check(userId, pathId, sessionId, position),
        quiz: yield* oralSessionQuizReader.quiz(userId, pathId, sessionId),
      })

      if (Option.isNone(result)) {
        return yield* new OralQuizCheckMissing()
      }

      return { ...result.value, awardedXp, rewards }
    }),
  )
})
