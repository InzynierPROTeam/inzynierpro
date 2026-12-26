import { StatisticCount } from '@inzpro/domain/modules/learning/statistics'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamStatisticsRepository } from '../../application/ports/ExamStatisticsRepository.js'
import { makeExamStatisticsStatements } from './ExamStatisticsStatements.js'

export const layer = Layer.effect(
  ExamStatisticsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeExamStatisticsStatements(sql)

    return ExamStatisticsRepository.of({
      recordFinishedExam: Effect.fn('MockExams.SqlExamStatisticsRepository.recordFinishedExam')(
        function* ({ isPassed, percent, activeSeconds, ...day }) {
          yield* statements.addFinishedExam({
            ...day,
            activeSeconds,
            finishedCount: StatisticCount.make(1),
            passedCount: StatisticCount.make(isPassed ? 1 : 0),
          })
          yield* statements.addScore({ ...day, percent, attemptCount: StatisticCount.make(1) })
        },
        InfrastructureError.wrap('ExamStatisticsRepository'),
      ),
    })
  }),
)
