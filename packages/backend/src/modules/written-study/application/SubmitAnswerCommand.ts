import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  type BadgeCode,
  firstCompletedTopicBadge,
  firstDailyPlanBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { writtenAnswerXpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import {
  favoritesStudySession,
  regularStudySession,
  reviewStudySession,
  type SessionQuestionPosition,
  type StudySessionId,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { closesPlannedRound } from '~backend/modules/daily-plan/domain/DailyPlanRules.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { LearningRewardsService } from '~backend/modules/learning-xp/application/AwardXpService.js'
import {
  LearningAchievement,
  noLearningRewards,
} from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import { reachedStreakAchievements } from '~backend/modules/learning-xp/domain/LearningRewardRules.js'
import {
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionMissing,
} from '~backend/modules/learning/domain/Errors.js'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import {
  favoritesMode,
  type LearningMode,
  reviewMode,
  studyMode,
} from '~backend/modules/learning/domain/ReviewStateModel.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StreakActivityService } from '~backend/modules/streak/application/StreakActivityService.js'
import { completedRoundBridgeOf } from '~backend/modules/streak/domain/StreakRules.js'
import { WrittenDailyPlanService } from '~backend/modules/written-study/application/DailyPlanService.js'
import { WrittenReviewService } from '~backend/modules/written-study/application/ReviewStateService.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'
import {
  AnswerNotInQuestion,
  QuestionAlreadyAnswered,
} from '~backend/modules/written-study/domain/Errors.js'
import {
  noAssistance,
  WrittenEvidenceSource,
} from '~backend/modules/written-study/domain/ReviewStateModel.js'
import { answerAssistance } from '~backend/modules/written-study/domain/ReviewStateRules.js'
import {
  writtenAnswerXp,
  writtenAnswerXpKey,
} from '~backend/modules/written-study/domain/WrittenXpRules.js'

const syncLearningRound = Effect.fn('Study.syncLearningRound')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const studyReader = yield* StudyReader
  const studyRepository = yield* StudyRepository
  const progress = yield* studyReader.learningRound(userId, pathId)
  const round = currentLearningRound(progress)

  if (round !== progress.round) {
    yield* studyRepository.storeLearningRound(userId, pathId, round)
  }

  return round
})

const sessionLearningModes = {
  [regularStudySession]: studyMode,
  [reviewStudySession]: reviewMode,
  [favoritesStudySession]: favoritesMode,
} satisfies Record<StudySessionKind, LearningMode>

export const submitAnswer = Effect.fn('Study.submitAnswer')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: StudySessionId,
  position: SessionQuestionPosition,
  questionRevisionId: QuestionRevisionId,
  answerId: QuestionAnswerId,
) {
  const studyReader = yield* StudyReader
  const studyRepository = yield* StudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const learningRewardsService = yield* LearningRewardsService
      const writtenReviewService = yield* WrittenReviewService
      const writtenDailyPlanService = yield* WrittenDailyPlanService
      const streakActivityService = yield* StreakActivityService

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })

      const found = Option.all({
        session: yield* studyReader.session(userId, pathId, sessionId),
        question: yield* studyReader.sessionQuestion(userId, pathId, sessionId, position),
      })

      if (Option.isNone(found)) {
        return yield* new SessionQuestionMissing()
      }

      const { session, question } = found.value

      if (Option.isSome(question.answer)) {
        if (question.answer.value.answerId === answerId) {
          return {
            question,
            session,
            awardedXp: LearningXp.make(0),
            rewards: noLearningRewards,
          }
        }

        return yield* new QuestionAlreadyAnswered()
      }

      if (Option.isSome(session.endedAt)) {
        return yield* new SessionAlreadyEnded()
      }

      const option = question.answers.find(({ id }) => id === answerId)

      if (question.questionRevisionId !== questionRevisionId || option === undefined) {
        return yield* new AnswerNotInQuestion()
      }

      if (question.isWithdrawn) {
        return yield* new QuestionRevisionWithdrawn()
      }

      const answeredAt = yield* DateTime.now

      const assistance = answerAssistance(question)

      const answer = {
        userId,
        qualificationPathId: pathId,
        goalVersion: session.goalVersion,
        sessionId,
        position,
        questionId: question.questionId,
        questionRevisionId,
        answerId,
        isCorrect: option.isCorrect,
        isAssisted: assistance !== noAssistance,
      }

      const reviewCard = Option.fromUndefinedOr(
        (yield* studyReader.reviewStates(userId, pathId, [question.questionId])).get(
          question.questionId,
        ),
      )

      const isDueReview =
        session.kind === reviewStudySession &&
        Option.isSome(reviewCard) &&
        DateTime.isLessThanOrEqualTo(reviewCard.value.dueAt, answeredAt)

      const awardedXp = yield* learningRewardsService.awardXp({
        reason: writtenAnswerXpReason,
        userId,
        pathId,
        examSessionId: goal.examSessionId,
        amount: writtenAnswerXp({ isCorrect: option.isCorrect, assistance, isDueReview }),
        awardKey: writtenAnswerXpKey(question.questionId, answeredAt),
        awardedAt: answeredAt,
      })

      const stored = yield* studyRepository.recordAnswer(answer)
      const isRegularStudy = session.kind === regularStudySession
      const achievements: Array<LearningAchievement> = []
      const badges: Array<BadgeCode> = []

      yield* writtenReviewService.recordWrittenEvidence(
        { userId, qualificationPathId: pathId, goalVersion: session.goalVersion },
        [
          {
            questionId: question.questionId,
            questionRevisionId,
            answerId,
            isCorrect: option.isCorrect,
            source: WrittenEvidenceSource.StudySessionAnswer({ sessionId, position }),
            mode: sessionLearningModes[session.kind],
            assistance,
            answeredAt,
          },
        ],
      )

      if (isRegularStudy) {
        const round = yield* syncLearningRound(userId, pathId)
        const before = yield* studyReader.learningRound(userId, pathId)
        yield* writtenDailyPlanService.prepareDailyPlan(
          userId,
          pathId,
          goal.writtenAt,
          before,
          answeredAt,
        )
        yield* studyRepository.recordCoverage(
          userId,
          pathId,
          question.questionId,
          questionRevisionId,
          round,
        )
        const after = yield* studyReader.learningRound(userId, pathId)

        if (
          yield* writtenDailyPlanService.recordDailyPlanAnswer(userId, pathId, answeredAt, {
            before,
            after,
          })
        ) {
          badges.push(firstDailyPlanBadge)
        }

        if (Option.isSome(session.documentId)) {
          const document = yield* studyReader.document(
            userId,
            pathId,
            round,
            session.documentId.value,
          )

          if (
            Option.isSome(document) &&
            document.value.availableQuestionCount > 0 &&
            document.value.availableQuestionCount === document.value.completedQuestionCount
          ) {
            badges.push(firstCompletedTopicBadge)
          }
        }

        if (closesPlannedRound({ before, after })) {
          yield* streakActivityService.grantStreakBridges(
            userId,
            completedRoundBridgeOf(pathId, writtenExamAccess, after.round, answeredAt),
          )
          achievements.push(
            LearningAchievement.CompletedRound({ part: writtenExamAccess, round: after.round }),
          )
        }

        yield* syncLearningRound(userId, pathId)
      }

      const streak = yield* streakActivityService.recordStreakAnswers(
        userId,
        answeredAt,
        DailyAnswerCount.make(1),
      )

      const rewards = yield* learningRewardsService.grantLearningRewards(
        { userId, pathId, examSessionId: goal.examSessionId, at: answeredAt },
        [...achievements, ...reachedStreakAchievements(streak)],
        badges,
      )

      const next = yield* studyReader.nextOpenPosition(sessionId, position)

      const moved = yield* studyRepository.moveSession(
        sessionId,
        Option.getOrElse(next, () => position),
      )

      return {
        question: { ...question, answer: Option.some(stored) },
        session: moved,
        awardedXp,
        rewards,
      }
    }),
  )
})
