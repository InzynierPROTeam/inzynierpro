import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type {
  AttemptQuestionPosition,
  AttemptQuestionVersion,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as AttemptDraftPolicy from '../domain/AttemptDraftPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { refuseExpired } from './AttemptExpiry.js'
import { lockEditableQuestion } from './EditableAttemptQuestion.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

type Input = AttemptKey & {
  readonly position: AttemptQuestionPosition
  readonly answerId: QuestionAnswerId
  readonly expectedVersion: AttemptQuestionVersion
}

export const execute = Effect.fn('MockExams.SaveAttemptDraftCommand.execute')(function* ({
  position,
  answerId,
  expectedVersion,
  ...key
}: Input) {
  const transaction = yield* Transaction
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  const save = Effect.gen(function* () {
    const question = yield* lockEditableQuestion(key, position)

    const changed = yield* AttemptDraftPolicy.changeAnswer(question, {
      answerId,
      expectedVersion,
      at: yield* DateTime.now,
    })

    if (Option.isNone(changed)) {
      return question
    }

    yield* mockExamAttemptRepository.saveQuestion(key.attemptId, changed.value)

    return changed.value
  })

  return yield* transaction.run(save).pipe(refuseExpired(transaction, key))
})
