import type { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import * as AttemptDraftPolicy from '../domain/AttemptDraftPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import { expireAttempt } from './AttemptFinalization.js'
import { lockEditableQuestion } from './EditableAttemptQuestion.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const execute = Effect.fn('FlagAttemptQuestionCommand.execute')(function* (
  key: AttemptKey,
  position: AttemptQuestionPosition,
  isFlagged: boolean,
) {
  const transaction = yield* Transaction
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  const flag = Effect.gen(function* () {
    const question = yield* lockEditableQuestion(key, position)
    const changed = AttemptDraftPolicy.changeFlag(question, isFlagged)

    if (Option.isNone(changed)) {
      return question
    }

    yield* mockExamAttemptRepository.saveQuestion(key.attemptId, changed.value)

    return changed.value
  })

  return yield* transaction
    .run(flag)
    .pipe(
      Effect.catchTag('AttemptExpired', () =>
        transaction
          .run(expireAttempt(key))
          .pipe(Effect.andThen(Effect.fail(new MockExamAttemptNotInProgress()))),
      ),
    )
})
