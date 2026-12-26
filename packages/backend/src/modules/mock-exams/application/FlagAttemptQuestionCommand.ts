import type { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as AttemptDraftPolicy from '../domain/AttemptDraftPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { refuseExpired } from './AttemptExpiry.js'
import { lockEditableQuestion } from './EditableAttemptQuestion.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

type Input = AttemptKey & {
  readonly position: AttemptQuestionPosition
  readonly isFlagged: boolean
}

export const execute = Effect.fn('MockExams.FlagAttemptQuestionCommand.execute')(function* ({
  position,
  isFlagged,
  ...key
}: Input) {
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

  return yield* transaction.run(flag).pipe(refuseExpired(transaction, key))
})
