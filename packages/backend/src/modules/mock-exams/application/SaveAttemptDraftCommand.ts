import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type {
  AttemptQuestionPosition,
  AttemptQuestionVersion,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import * as AttemptDraftPolicy from '../domain/AttemptDraftPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import { expireAttempt } from './AttemptFinalization.js'
import { lockEditableQuestion } from './EditableAttemptQuestion.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const execute = Effect.fn('SaveAttemptDraftCommand.execute')(function* (
  key: AttemptKey,
  position: AttemptQuestionPosition,
  draft: {
    readonly answerId: QuestionAnswerId
    readonly expectedVersion: AttemptQuestionVersion
  },
) {
  const transaction = yield* Transaction
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  const save = Effect.gen(function* () {
    const question = yield* lockEditableQuestion(key, position)

    const changed = yield* AttemptDraftPolicy.changeAnswer(question, {
      ...draft,
      at: yield* DateTime.now,
    })

    if (Option.isNone(changed)) {
      return question
    }

    yield* mockExamAttemptRepository.saveQuestion(key.attemptId, changed.value)

    return changed.value
  })

  return yield* transaction
    .run(save)
    .pipe(
      Effect.catchTag('AttemptExpired', () =>
        transaction
          .run(expireAttempt(key))
          .pipe(Effect.andThen(Effect.fail(new MockExamAttemptNotInProgress()))),
      ),
    )
})
