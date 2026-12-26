import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamFeedbackReader } from '../../application/ports/ExamFeedbackReader.js'
import { makeExamFeedbackReadStatements, toExamFeedback } from './ExamFeedbackReadStatements.js'

export const layer = Layer.effect(
  ExamFeedbackReader,
  Effect.gen(function* () {
    const statements = makeExamFeedbackReadStatements(yield* SqlClient.SqlClient)

    return ExamFeedbackReader.of({
      find: Effect.fn('Submissions.SqlExamFeedbackReader.find')(function* (
        userId,
        pathId,
        examSessionId,
      ) {
        const records = yield* statements.find({ userId, pathId, examSessionId })

        return records.map(toExamFeedback)
      }, InfrastructureError.wrap('ExamFeedbackReader')),
    })
  }),
)
