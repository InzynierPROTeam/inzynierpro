import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  regularStudySession,
  type SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import type {
  OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { AnswerFact, LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { SessionQuestionNotFound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as OralExamDayPolicy from '../../domain/OralExamDayPolicy.js'
import * as OralStudySessionDecider from '../../domain/session/OralStudySessionDecider.js'
import { SessionEvent } from '../../domain/session/OralStudySessionEvent.js'
import { recordSelfAssessment } from '../OralEvidence.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import { advanceStudyProgress } from './StudyProgress.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
  readonly position: SessionQuestionPosition
  readonly oralRevisionId: OralRevisionId
  readonly selfAssessment: OralSelfAssessment
}

export const execute = Effect.fn('OralStudy.SubmitSelfAssessmentCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
  position,
  oralRevisionId,
  selfAssessment,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const studySessionRepository = yield* StudySessionRepository
  const studySessionReader = yield* StudySessionReader
  const learningRewards = yield* LearningRewards
  const preparationAccess = yield* PreparationAccess

  const key = { userId, pathId, sessionId }

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const { goal, districtChamber } = yield* preparationAccess.require(userId, pathId, {
        part: oralExamAccess,
      })

      const districtChamberId = Option.map(districtChamber, ({ id }) => id)

      const readBack = Effect.fnUntraced(function* (awarded: {
        readonly awardedXp: LearningXp
        readonly rewards: typeof noRewards
      }) {
        const question = yield* Effect.fromOption(
          yield* studySessionReader.question(key, position, districtChamberId),
        )

        const session = yield* Effect.fromOption(yield* studySessionReader.find(key))

        return { ...awarded, question, session }
      })

      const found = yield* studySessionRepository.find(key)

      if (Option.isNone(found)) {
        return yield* new SessionQuestionNotFound()
      }

      const session = found.value
      const at = yield* DateTime.now

      const events = yield* OralStudySessionDecider.decide(
        session,
        OralStudySessionDecider.SessionCommand.Assess({
          position,
          oralRevisionId,
          selfAssessment,
          at,
        }),
      )

      const assessed = Arr.findFirst(events, SessionEvent.$is('QuestionAssessed'))

      if (Option.isNone(assessed)) {
        return yield* readBack({ awardedXp: LearningXp.make(0), rewards: noRewards })
      }

      const { questionId } = assessed.value

      const progress =
        session.kind === regularStudySession
          ? yield* advanceStudyProgress({
              userId,
              pathId,
              questionId,
              oralRevisionId,
              examAt: OralExamDayPolicy.oralExamAt(goal),
              answeredAt: at,
            })
          : { completedRounds: [], achievements: [] }

      const { earnedXp, rewards } = yield* learningRewards.record({
        userId,
        pathId,
        examSessionId: goal.examSessionId,
        occurredAt: at,
        answers: [AnswerFact.OralSelfAssessment({ questionId, answeredAt: at })],
        finishedExam: Option.none(),
        ...progress,
      })

      yield* studySessionRepository.save(sessionId, events)

      yield* recordSelfAssessment(
        { userId, qualificationPathId: pathId, goalVersion: session.goalVersion },
        {
          questionId,
          oralRevisionId,
          sessionId,
          position,
          selfAssessment,
          mode: session.kind,
          answeredAt: at,
        },
      )

      return yield* readBack({ awardedXp: earnedXp, rewards })
    }),
  )
}, InfrastructureError.wrap('SubmitSelfAssessmentCommand'))
