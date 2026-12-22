import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStudyReadError } from '~api/modules/oral-study/application/errors.js'
import type { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'

import { makeStatisticsStatements } from './statistics.statements.postgres.js'

type StatisticsReader = Pick<OralStudyReader['Service'], 'selfAssessmentStatistics'>

export const oralStatisticsReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeStatisticsStatements(sql)

  return {
    selfAssessmentStatistics: Effect.fn('OralStudyReader.selfAssessmentStatistics')(
      oralRevisionId => statements.findSelfAssessmentStatistics(oralRevisionId),
      toStudyReadError,
    ),
  } satisfies StatisticsReader
})
