import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type KnowledgeCheckFormat,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { oralQuizCheckLimit } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option, Random } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { StudySessionNotFound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { QuizFormatNotSupported, QuizNotOffered } from '../../domain/quiz/SessionQuizErrors.js'
import * as SessionQuizPolicy from '../../domain/quiz/SessionQuizPolicy.js'
import { SessionQuizReader } from '../ports/SessionQuizReader.js'
import { SessionQuizRepository } from '../ports/SessionQuizRepository.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
  readonly formats: ReadonlyArray<KnowledgeCheckFormat>
}

export const execute = Effect.fn('OralStudy.StartSessionQuizCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
  formats,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const studySessionRepository = yield* StudySessionRepository
  const sessionQuizRepository = yield* SessionQuizRepository
  const sessionQuizReader = yield* SessionQuizReader
  const preparationAccess = yield* PreparationAccess

  const key = { userId, pathId, sessionId }

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)
      yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })

      const session = yield* studySessionRepository.find(key)

      if (Option.isNone(session)) {
        return yield* new StudySessionNotFound()
      }

      const existing = yield* sessionQuizReader.quiz(key)

      if (Option.isSome(existing)) {
        if (existing.value.formats.some(format => !formats.includes(format))) {
          return yield* new QuizFormatNotSupported()
        }

        return existing.value
      }

      if (Option.isNone(session.value.endedAt)) {
        return yield* new QuizNotOffered()
      }

      const candidates = yield* sessionQuizReader.candidates(sessionId, formats)

      const drawn = SessionQuizPolicy.drawKnowledgeChecks(
        yield* Random.shuffle(candidates),
        oralQuizCheckLimit,
      )

      if (drawn.length === 0) {
        return yield* new QuizNotOffered()
      }

      const checks = yield* Effect.forEach(drawn, check =>
        check.format === trueFalseFormat
          ? Effect.succeed(check)
          : Effect.map(Random.shuffle(check.optionIds), optionIds => ({ ...check, optionIds })),
      )

      yield* sessionQuizRepository.create({ sessionId, checks })

      return yield* Effect.fromOption(yield* sessionQuizReader.quiz(key))
    }),
  )
}, InfrastructureError.wrap('StartSessionQuizCommand'))
