import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  SessionAssistanceKind,
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { SessionQuestionNotFound } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as WrittenStudySessionDecider from '../domain/WrittenStudySessionDecider.js'
import { StudySessionReader } from './ports/StudySessionReader.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
  readonly position: SessionQuestionPosition
  readonly kind: SessionAssistanceKind
}

export const execute = Effect.fn('OpenAssistanceCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
  position,
  kind,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const studySessionRepository = yield* StudySessionRepository
  const studySessionReader = yield* StudySessionReader
  const preparationAccessService = yield* PreparationAccessService

  const key = { userId, pathId, sessionId }

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })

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
