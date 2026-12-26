import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  SessionAssistanceKind,
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { SessionQuestionNotFound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as WrittenStudySessionDecider from '../../domain/session/WrittenStudySessionDecider.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
  readonly position: SessionQuestionPosition
  readonly kind: SessionAssistanceKind
}

export const execute = Effect.fn('WrittenStudy.OpenAssistanceCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
  position,
  kind,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const studySessionRepository = yield* StudySessionRepository
  const studySessionReader = yield* StudySessionReader
  const preparationAccess = yield* PreparationAccess

  const key = { userId, pathId, sessionId }

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)
      yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })

      const found = yield* studySessionRepository.find(key, Option.none())

      if (Option.isNone(found)) {
        return yield* new SessionQuestionNotFound()
      }

      const events = yield* WrittenStudySessionDecider.decide(
        found.value,
        WrittenStudySessionDecider.SessionCommand.OpenAssistance({
          position,
          kind,
          at: yield* DateTime.now,
        }),
      )

      yield* studySessionRepository.save(sessionId, events)

      return yield* Effect.fromOption(yield* studySessionReader.question(key, position))
    }),
  )
}, InfrastructureError.wrap('OpenAssistanceCommand'))
