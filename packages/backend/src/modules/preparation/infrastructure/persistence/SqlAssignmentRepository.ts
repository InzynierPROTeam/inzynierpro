import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AssignmentRepository } from '../../application/ports/AssignmentRepository.js'
import { makePathWriteStatements } from './PathWriteStatements.js'

export const layer = Layer.effect(
  AssignmentRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathWriteStatements(sql)
    const wrap = InfrastructureError.wrap('AssignmentRepository')

    return AssignmentRepository.of({
      lockForShare: Effect.fn('Preparation.SqlAssignmentRepository.lockForShare')(
        (userId, pathId) => statements.lockAssignmentForShare({ userId, pathId }),
        wrap,
      ),
      lockForUpdate: Effect.fn('Preparation.SqlAssignmentRepository.lockForUpdate')(
        (userId, pathId) => statements.lockAssignmentForUpdate({ userId, pathId }),
        wrap,
      ),
      lockAll: Effect.fn('Preparation.SqlAssignmentRepository.lockAll')(function* (userId) {
        const assigned = yield* statements.lockAssignedPaths(userId)

        return assigned.map(row => row.qualificationPathId)
      }, wrap),
      add: Effect.fn('Preparation.SqlAssignmentRepository.add')(
        (userId, pathId, accessScope) =>
          statements.insertAssignment({ userId, qualificationPathId: pathId, accessScope }),
        wrap,
      ),
      addGoal: Effect.fn('Preparation.SqlAssignmentRepository.addGoal')(
        (userId, pathId, goal) =>
          statements.appendGoal({ userId, qualificationPathId: pathId, ...goal }),
        wrap,
      ),
      archive: Effect.fn('Preparation.SqlAssignmentRepository.archive')(
        (userId, pathId, archivedAt) => statements.archive({ userId, pathId, archivedAt }),
        wrap,
      ),
      restore: Effect.fn('Preparation.SqlAssignmentRepository.restore')(
        (userId, pathId) => statements.restore({ userId, pathId }),
        wrap,
      ),
      setAccessScope: Effect.fn('Preparation.SqlAssignmentRepository.setAccessScope')(
        (userId, pathId, scope) => statements.extend({ userId, pathId, scope }),
        wrap,
      ),
      setDistrictChamber: Effect.fn('Preparation.SqlAssignmentRepository.setDistrictChamber')(
        (userId, pathId, districtChamberId) =>
          statements.setDistrictChamber({ userId, pathId, districtChamberId }),
        wrap,
      ),
      advanceVersion: Effect.fn('Preparation.SqlAssignmentRepository.advanceVersion')(function* (
        userId,
        pathId,
      ) {
        const { version } = yield* statements.advanceVersion({ userId, pathId })

        return version
      }, wrap),
      deleteAccount: Effect.fn('Preparation.SqlAssignmentRepository.deleteAccount')(function* (
        userId,
      ) {
        yield* statements.deleteGoals(userId)
        yield* statements.deleteAssignments(userId)
      }, wrap),
    })
  }),
)
