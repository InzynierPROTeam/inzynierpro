import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  regularStudySession,
  reviewStudySession,
  type SessionQuestionPosition,
  type StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { AnswerFact, LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { SessionQuestionNotFound } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EvidenceSource, sessionLearningModes } from '../domain/AnswerEvidence.js'
import * as WrittenStudySessionDecider from '../domain/WrittenStudySessionDecider.js'
import { SessionEvent } from '../domain/WrittenStudySessionEvent.js'
import { StudySessionReader } from './ports/StudySessionReader.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'
import { advanceStudyProgress } from './StudyProgress.js'
import { WrittenEvidence } from './WrittenEvidence.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
  readonly position: SessionQuestionPosition
  readonly questionRevisionId: QuestionRevisionId
  readonly answerId: QuestionAnswerId
}

export const execute = Effect.fn('SubmitAnswerCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
  position,
  questionRevisionId,
  answerId,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const studySessionRepository = yield* StudySessionRepository
  const studySessionReader = yield* StudySessionReader
  const learningRewards = yield* LearningRewards
  const writtenEvidence = yield* WrittenEvidence
  const preparationAccessService = yield* PreparationAccessService

  const key = { userId, pathId, sessionId }

  const submit = Effect.gen(function* () {
    yield* userLockService.lockUser(userId)

    const { goal } = yield* preparationAccessService.require(userId, pathId, {
      part: writtenExamAccess,
    })

    const found = yield* studySessionRepository.find(key, Option.some(position))

    if (Option.isNone(found)) {
      return yield* new SessionQuestionNotFound()
    }

    const session = found.value
    const at = yield* DateTime.now

    const events = yield* WrittenStudySessionDecider.decide(
      session,
      WrittenStudySessionDecider.SessionCommand.Answer({
        position,
        questionRevisionId,
        answerId,
        at,
      }),
    )

    const answered = Arr.findFirst(events, SessionEvent.$is('QuestionAnswered'))

    if (Option.isNone(answered)) {
      return { awardedXp: LearningXp.make(0), rewards: noRewards }
    }

    const { questionId, answer, assistance } = answered.value

    yield* studySessionRepository.save(sessionId, events)

    const previousCards = yield* writtenEvidence.record(
      { userId, qualificationPathId: pathId, goalVersion: session.goalVersion },
      [
        {
          questionId,
          questionRevisionId,
          answerId,
          isCorrect: answer.isCorrect,
          mode: sessionLearningModes[session.kind],
          assistance,
          answeredAt: at,
          source: EvidenceSource.StudySessionAnswer({ sessionId, position }),
        },
      ],
    )

    const progress =
      session.kind === regularStudySession
        ? yield* advanceStudyProgress({
            userId,
            pathId,
            documentId: session.documentId,
            questionId,
            questionRevisionId,
            examAt: goal.writtenAt,
            answeredAt: at,
          })
        : { completedRounds: [], achievements: [] }

    const card = previousCards.get(questionId)

    const isDueReview =
      session.kind === reviewStudySession &&
      card !== undefined &&
      DateTime.isLessThanOrEqualTo(card.dueAt, at)

    const { earnedXp, rewards } = yield* learningRewards.record({
      userId,
      pathId,
      examSessionId: goal.examSessionId,
      occurredAt: at,
      answers: [
        AnswerFact.Written({
          questionId,
          isCorrect: answer.isCorrect,
          assistance,
          isDueReview,
          answeredAt: at,
        }),
      ],
      finishedExam: Option.none(),
      ...progress,
    })

    return { awardedXp: earnedXp, rewards }
  })

  return yield* transaction.run(
    Effect.gen(function* () {
      const rewarded = yield* submit
      const question = yield* Effect.fromOption(yield* studySessionReader.question(key, position))
      const session = yield* Effect.fromOption(yield* studySessionReader.find(key))

      return { ...rewarded, question, session }
    }),
  )
}, InfrastructureError.wrap('SubmitAnswerCommand'))
