import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { PreparationRepository } from '~backend/modules/preparation/application/PreparationRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makePreparationStatements } from './PreparationStatements.js'

export const layer = Layer.effect(
  PreparationRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePreparationStatements(sql)

    return PreparationRepository.of({
      lockAssignmentForUpdate: Effect.fn('PreparationRepository.lockAssignmentForUpdate')(
        (userId, pathId) => statements.lockAssignmentForUpdate({ userId, pathId }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      lockAssignmentForShare: Effect.fn('PreparationRepository.lockAssignmentForShare')(
        (userId, pathId) => statements.lockAssignmentForShare({ userId, pathId }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      advanceVersion: Effect.fn('PreparationRepository.advanceVersion')(function* (userId, pathId) {
        const { version } = yield* statements.advanceVersion({ userId, pathId })

        return version
      }, InfrastructureError.wrap('PreparationRepository')),
      insert: Effect.fn('PreparationRepository.insert')(
        (userId, pathId, scope) =>
          statements.insertAssignment({
            userId,
            qualificationPathId: pathId,
            accessScope: scope,
          }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      appendGoal: Effect.fn('PreparationRepository.appendGoal')(
        (userId, pathId, version, sessionId, scope, oralDate) =>
          statements.appendGoal({
            userId,
            qualificationPathId: pathId,
            version,
            examSessionId: sessionId,
            accessScope: scope,
            oralExamDate: oralDate,
          }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      archive: Effect.fn('PreparationRepository.archive')(
        (userId, pathId) => statements.archive({ userId, pathId }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      restore: Effect.fn('PreparationRepository.restore')(
        (userId, pathId) => statements.restore({ userId, pathId }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      setDistrictChamber: Effect.fn('PreparationRepository.setDistrictChamber')(
        (userId, pathId, districtChamberId) =>
          statements.setDistrictChamber({ userId, pathId, districtChamberId }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      extend: Effect.fn('PreparationRepository.extend')(
        (userId, pathId, scope) => statements.extend({ userId, pathId, scope }),
        InfrastructureError.wrap('PreparationRepository'),
      ),
      lockAssignedPaths: Effect.fn('PreparationRepository.lockAssignedPaths')(function* (userId) {
        const assigned = yield* statements.lockAssignedPaths(userId)

        return assigned.map(row => row.qualificationPathId)
      }, InfrastructureError.wrap('PreparationRepository')),
      deleteAssignments: Effect.fn('PreparationRepository.deleteAssignments')(function* (userId) {
        yield* statements.deleteGoals(userId)
        yield* statements.deleteAssignments(userId)
      }, InfrastructureError.wrap('PreparationRepository')),
    })
  }),
)
