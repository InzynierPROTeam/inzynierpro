import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type ExamFeedbackKey,
  ExamFeedbackRepository,
} from '../../application/ports/ExamFeedbackRepository.js'
import { toExamFeedback } from './ExamFeedbackReadStatements.js'
import { makeExamFeedbackWriteStatements } from './ExamFeedbackWriteStatements.js'

const rowKey = ({ pathId, ...key }: ExamFeedbackKey) => ({ ...key, qualificationPathId: pathId })

export const layer = Layer.effect(
  ExamFeedbackRepository,
  Effect.gen(function* () {
    const statements = makeExamFeedbackWriteStatements(yield* SqlClient.SqlClient)

    return ExamFeedbackRepository.of({
      save: Effect.fn('Submissions.SqlExamFeedbackRepository.save')(function* (
        key,
        answers,
        progress,
      ) {
        const saved = yield* statements.saveAnswers({ ...rowKey(key), ...answers, ...progress })

        return toExamFeedback(saved)
      }, InfrastructureError.wrap('ExamFeedbackRepository')),
      dismiss: Effect.fn('Submissions.SqlExamFeedbackRepository.dismiss')(function* (
        key,
        dismissedAt,
      ) {
        const dismissed = yield* statements.dismiss({
          ...rowKey(key),
          dismissedAt: Option.some(dismissedAt),
        })

        return toExamFeedback(dismissed)
      }, InfrastructureError.wrap('ExamFeedbackRepository')),
      forget: Effect.fn('Submissions.SqlExamFeedbackRepository.forget')(function* (userId) {
        yield* statements.deleteByUser(userId)
      }, InfrastructureError.wrap('ExamFeedbackRepository')),
    })
  }),
)
