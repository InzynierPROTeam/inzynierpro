import { StatisticCount } from '@inzpro/domain/modules/learning/statistics'
import { Array as Arr, Effect, Layer, Order } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AnswerStatisticsRepository } from '../../application/ports/AnswerStatisticsRepository.js'
import { makeStatisticsWriteStatements } from './StatisticsWriteStatements.js'

export const layer = Layer.effect(
  AnswerStatisticsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStatisticsWriteStatements(sql)

    return AnswerStatisticsRepository.of({
      record: Effect.fn('WrittenStudy.SqlAnswerStatisticsRepository.record')(function* (answers) {
        const byRevision = Arr.sortWith(answers, answer => answer.questionRevisionId, Order.String)

        yield* statements.addQuestionAnswers(
          Arr.map(byRevision, ({ answerId: _answerId, isCorrect, ...answer }) => ({
            ...answer,
            answerCount: StatisticCount.make(1),
            correctCount: StatisticCount.make(isCorrect ? 1 : 0),
          })),
        )

        yield* statements.addOptionSelections(
          Arr.map(byRevision, ({ answerId, isCorrect: _isCorrect, ...answer }) => ({
            ...answer,
            questionAnswerId: answerId,
            selectionCount: StatisticCount.make(1),
          })),
        )
      }, InfrastructureError.wrap('AnswerStatisticsRepository')),
    })
  }),
)
