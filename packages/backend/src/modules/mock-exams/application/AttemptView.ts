import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Effect, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import * as ExamScoringPolicy from '../domain/ExamScoringPolicy.js'
import { type AttemptKey, MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as RetryPolicy from '../domain/RetryPolicy.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

export const readAttemptView = Effect.fn('MockExams.AttemptView.readAttemptView')(function* (
  key: AttemptKey,
) {
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const found = yield* mockExamAttemptReader.details(key)

  if (Option.isNone(found)) {
    return Option.none()
  }

  const details = found.value
  const { attempt } = details
  const isRetry = Option.isSome(attempt.retryOf)

  const offersRetry = RetryPolicy.permitsRetry({
    isFinished: MockExamAttempt.guards.Finished(attempt),
    isRetry,
    passed: Option.flatMap(details.result, result => result.passed),
    hasFinishedRetry: details.hasFinishedRetry,
  })

  const retryQuestionCount = offersRetry
    ? yield* mockExamAttemptReader.retryQuestionCount(attempt.id)
    : QuestionCount.make(0)

  const serverTime = yield* DateTime.now

  return Option.some({
    ...details,
    retryQuestionCount,
    serverTime,
    deadline: AttemptClockPolicy.deadlineOf(attempt, serverTime),
    passThreshold: ExamScoringPolicy.passThresholdOf({
      isRetry,
      blueprintPassThreshold: details.blueprintPassThreshold,
      questionCount: QuestionCount.make(details.questions.length),
    }),
  })
})

export type AttemptView = Option.Option.Value<Effect.Success<ReturnType<typeof readAttemptView>>>

export const readStoredAttemptView = Effect.fn('MockExams.AttemptView.readStoredAttemptView')(
  function* (key: AttemptKey) {
    return yield* Effect.fromOption(yield* readAttemptView(key))
  },
  InfrastructureError.wrap('AttemptView'),
)
