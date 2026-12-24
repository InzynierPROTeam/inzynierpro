import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import type {
  OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  AnswerFact,
  type CompletedRound,
  LearningAchievement,
  LearningRewards,
  noRewards,
} from '~backend/modules/gamification/public.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import {
  DailyPlans,
  closesPlannedRound,
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionNotFound,
  currentLearningRound,
} from '~backend/modules/learning/public.js'
import { OralReviewService } from '~backend/modules/oral-study/application/OralReviewStateService.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import {
  OralQuestionAlreadyAssessed,
  OralRevisionNotInSession,
} from '~backend/modules/oral-study/domain/Errors.js'
import { oralExamAt } from '~backend/modules/oral-study/domain/OralExamDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

const syncOralLearningRound = Effect.fn('Study.syncOralLearningRound')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const progress = yield* oralStudyReader.learningRound(userId, pathId)
  const round = currentLearningRound(progress)

  if (round !== progress.round) {
    yield* oralStudyRepository.storeLearningRound(userId, pathId, round)
  }

  return round
})

export const submitOralSelfAssessment = Effect.fn('Study.submitOralSelfAssessment')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
  position: SessionQuestionPosition,
  oralRevisionId: OralRevisionId,
  selfAssessment: OralSelfAssessment,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const learningRewards = yield* LearningRewards
      const oralReviewService = yield* OralReviewService
      const dailyPlans = yield* DailyPlans

      yield* userLockService.lockUser(userId)

      const { goal, districtChamber } = yield* requirePathAccess(userId, pathId, {
        part: oralExamAccess,
      })

      const found = Option.all({
        session: yield* oralStudyReader.session(userId, pathId, sessionId),
        question: yield* oralStudyReader.sessionQuestion(
          userId,
          pathId,
          sessionId,
          position,
          Option.map(districtChamber, ({ id }) => id),
        ),
      })

      if (Option.isNone(found)) {
        return yield* new SessionQuestionNotFound()
      }

      const { session, question } = found.value

      if (Option.isSome(question.selfAssessment)) {
        if (question.selfAssessment.value.value === selfAssessment) {
          return { question, session, awardedXp: LearningXp.make(0), rewards: noRewards }
        }

        return yield* new OralQuestionAlreadyAssessed()
      }

      if (Option.isSome(session.endedAt)) {
        return yield* new SessionAlreadyEnded()
      }

      if (question.oralRevisionId !== oralRevisionId) {
        return yield* new OralRevisionNotInSession()
      }

      if (question.isWithdrawn) {
        return yield* new QuestionRevisionWithdrawn()
      }

      const answeredAt = yield* DateTime.now

      const stored = yield* oralStudyRepository.recordSelfAssessment(
        sessionId,
        position,
        oralRevisionId,
        selfAssessment,
        LearningXp.make(0),
      )

      yield* oralReviewService.recordOralEvidence({
        userId,
        qualificationPathId: pathId,
        goalVersion: session.goalVersion,
        questionId: question.questionId,
        oralRevisionId,
        sessionId,
        position,
        selfAssessment,
        mode: session.kind,
        answeredAt,
      })

      const completedRounds: Array<CompletedRound> = []
      const achievements: Array<LearningAchievement> = []

      if (session.kind === regularStudySession) {
        const round = yield* syncOralLearningRound(userId, pathId)
        const before = yield* oralStudyReader.learningRound(userId, pathId)
        yield* dailyPlans.freeze({
          userId,
          pathId,
          part: oralExamAccess,
          examAt: oralExamAt(goal),
          progress: before,
          now: answeredAt,
        })
        yield* oralStudyRepository.recordCoverage(
          userId,
          pathId,
          question.questionId,
          oralRevisionId,
          round,
        )
        const after = yield* oralStudyReader.learningRound(userId, pathId)

        if (
          yield* dailyPlans.recordAnswer({
            userId,
            pathId,
            part: oralExamAccess,
            now: answeredAt,
            coverage: { before, after },
          })
        ) {
          achievements.push(LearningAchievement.CompletedDailyPlan())
        }

        if (closesPlannedRound({ before, after })) {
          completedRounds.push({ part: oralExamAccess, round: after.round })
        }

        yield* syncOralLearningRound(userId, pathId)
      }

      const { earnedXp, rewards } = yield* learningRewards.record({
        userId,
        pathId,
        examSessionId: goal.examSessionId,
        occurredAt: answeredAt,
        answers: [AnswerFact.OralSelfAssessment({ questionId: question.questionId, answeredAt })],
        completedRounds,
        finishedExam: Option.none(),
        achievements,
      })

      yield* oralStudyRepository.storeSelfAssessmentXp(sessionId, position, earnedXp)

      const next = yield* oralStudyReader.nextOpenPosition(sessionId, position)

      const moved = yield* oralStudyRepository.moveSession(
        sessionId,
        Option.getOrElse(next, () => position),
      )

      return {
        question: { ...question, selfAssessment: Option.some({ ...stored, earnedXp }) },
        session: moved,
        awardedXp: earnedXp,
        rewards,
      }
    }),
  )
})
