import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStudyReadError } from '~backend/modules/oral-study/application/Errors.js'
import type { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'

import { makeStatisticsStatements } from './StatisticsStatements.js'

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
