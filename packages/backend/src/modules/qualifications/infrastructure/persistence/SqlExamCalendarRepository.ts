import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamCalendarRepository } from '../../application/ports/ExamCalendarRepository.js'
import { makeQualificationLockStatements } from './QualificationLockStatements.js'

export const layer = Layer.effect(
  ExamCalendarRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationLockStatements(sql)

    return ExamCalendarRepository.of({
      lockSession: Effect.fn('Qualifications.SqlExamCalendarRepository.lockSession')(
        id => statements.lockSession(id),
        InfrastructureError.wrap('ExamCalendarRepository'),
      ),
      lockDistrictChamber: Effect.fn(
        'Qualifications.SqlExamCalendarRepository.lockDistrictChamber',
      )(
        id => statements.lockDistrictChamber(id),
        InfrastructureError.wrap('ExamCalendarRepository'),
      ),
    })
  }),
)
