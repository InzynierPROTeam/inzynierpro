import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toPreparationWriteError } from '~api/modules/preparation/application/errors.js'
import { PreparationRepository } from '~api/modules/preparation/application/preparation.repository.js'

import { makePreparationStatements } from './preparation.statements.postgres.js'

export const PreparationRepositoryLive = Layer.effect(
  PreparationRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePreparationStatements(sql)

    return PreparationRepository.of({
      lockUser: Effect.fn('PreparationRepository.lockUser')(
        userId => statements.lockUser(userId),
        toPreparationWriteError,
      ),
      lockAssignmentForUpdate: Effect.fn('PreparationRepository.lockAssignmentForUpdate')(
        (userId, pathId) => statements.lockAssignmentForUpdate({ userId, pathId }),
        toPreparationWriteError,
      ),
      lockAssignmentForShare: Effect.fn('PreparationRepository.lockAssignmentForShare')(
        (userId, pathId) => statements.lockAssignmentForShare({ userId, pathId }),
        toPreparationWriteError,
      ),
      advanceVersion: Effect.fn('PreparationRepository.advanceVersion')(function* (userId, pathId) {
        const { version } = yield* statements.advanceVersion({ userId, pathId })

        return version
      }, toPreparationWriteError),
      insert: Effect.fn('PreparationRepository.insert')(
        (userId, pathId, scope) =>
          statements.insertAssignment({
            userId,
            qualificationPathId: pathId,
            accessScope: scope,
          }),
        toPreparationWriteError,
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
        toPreparationWriteError,
      ),
      archive: Effect.fn('PreparationRepository.archive')(
        (userId, pathId) => statements.archive({ userId, pathId }),
        toPreparationWriteError,
      ),
      restore: Effect.fn('PreparationRepository.restore')(
        (userId, pathId) => statements.restore({ userId, pathId }),
        toPreparationWriteError,
      ),
      setDistrictChamber: Effect.fn('PreparationRepository.setDistrictChamber')(
        (userId, pathId, districtChamberId) =>
          statements.setDistrictChamber({ userId, pathId, districtChamberId }),
        toPreparationWriteError,
      ),
      extend: Effect.fn('PreparationRepository.extend')(
        (userId, pathId, scope) => statements.extend({ userId, pathId, scope }),
        toPreparationWriteError,
      ),
      lockAssignedPaths: Effect.fn('PreparationRepository.lockAssignedPaths')(function* (userId) {
        const assigned = yield* statements.lockAssignedPaths(userId)

        return assigned.map(row => row.qualificationPathId)
      }, toPreparationWriteError),
      deleteAssignments: Effect.fn('PreparationRepository.deleteAssignments')(function* (userId) {
        yield* statements.deleteGoals(userId)
        yield* statements.deleteAssignments(userId)
      }, toPreparationWriteError),
    })
  }),
)
