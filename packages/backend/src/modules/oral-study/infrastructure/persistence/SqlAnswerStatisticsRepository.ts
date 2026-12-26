import { Effect, Layer } from 'effect'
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
      recordAssessment: Effect.fn('OralStudy.SqlAnswerStatisticsRepository.recordAssessment')(
        statistic => statements.addAssessmentStatistic(statistic),
        InfrastructureError.wrap('AnswerStatisticsRepository'),
      ),
      recordCheck: Effect.fn('OralStudy.SqlAnswerStatisticsRepository.recordCheck')(function* ({
        knowledgeCheckRevisionId,
        isCorrect,
        studyDay,
      }) {
        yield* statements.addCheckStatistic({
          knowledgeCheckRevisionId,
          studyDay,
          correctCount: isCorrect ? 1 : 0,
        })
      }, InfrastructureError.wrap('AnswerStatisticsRepository')),
    })
  }),
)
