import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StaffRepository } from '../../application/ports/StaffRepository.js'
import { makeStaffWriteStatements } from './StaffWriteStatements.js'

export const layer = Layer.effect(
  StaffRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStaffWriteStatements(sql)
    const lockAccess = statements.lockAccess()

    return StaffRepository.of({
      lockAccess: lockAccess.pipe(
        InfrastructureError.wrap('StaffRepository'),
        Effect.withSpan('Staff.SqlStaffRepository.lockAccess'),
      ),
      changeRole: Effect.fn('Staff.SqlStaffRepository.changeRole')(
        (userId, role) => statements.changeRole({ userId, role }),
        InfrastructureError.wrap('StaffRepository'),
      ),
      addPermission: Effect.fn('Staff.SqlStaffRepository.addPermission')(
        (grant, createdAt) => statements.addPermission({ ...grant, createdAt }),
        InfrastructureError.wrap('StaffRepository'),
      ),
      deletePermission: Effect.fn('Staff.SqlStaffRepository.deletePermission')(
        grant => statements.deletePermission(grant),
        InfrastructureError.wrap('StaffRepository'),
      ),
      addAccessChange: Effect.fn('Staff.SqlStaffRepository.addAccessChange')(
        change => statements.addAccessChange(change),
        InfrastructureError.wrap('StaffRepository'),
      ),
      addActivity: Effect.fn('Staff.SqlStaffRepository.addActivity')(
        activity => statements.addActivity(activity),
        InfrastructureError.wrap('StaffRepository'),
      ),
      forgetAccount: Effect.fn('Staff.SqlStaffRepository.forgetAccount')(function* (userId) {
        yield* statements.deletePermissions(userId)
        yield* statements.anonymizeAccessActor(userId)
        yield* statements.anonymizeAccessTarget(userId)
      }, InfrastructureError.wrap('StaffRepository')),
    })
  }),
)
