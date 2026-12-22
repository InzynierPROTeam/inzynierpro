import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StaffRepository } from '../application/StaffRepository.js'
import { makeStaffStatements } from './StaffStatements.js'

export const layer = Layer.effect(
  StaffRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStaffStatements(sql)

    return StaffRepository.of({
      lockStaffManagement: statements
        .lockStaffManagement()
        .pipe(
          InfrastructureError.wrap('StaffRepository'),
          Effect.withSpan('StaffRepository.lockStaffManagement'),
        ),
      addActivity: Effect.fn('StaffRepository.addActivity')(
        activity => statements.addActivity(activity),
        InfrastructureError.wrap('StaffRepository'),
      ),
      changeRole: Effect.fn('StaffRepository.changeRole')(
        (userId, role) => statements.changeRole({ userId, role }),
        InfrastructureError.wrap('StaffRepository'),
      ),
      addPermission: Effect.fn('StaffRepository.addPermission')(
        (grant, createdAt) => statements.addPermission({ ...grant, createdAt }),
        InfrastructureError.wrap('StaffRepository'),
      ),
      deletePermission: Effect.fn('StaffRepository.deletePermission')(
        grant => statements.deletePermission(grant),
        InfrastructureError.wrap('StaffRepository'),
      ),
      addAccessChange: Effect.fn('StaffRepository.addAccessChange')(
        change => statements.addAccessChange(change),
        InfrastructureError.wrap('StaffRepository'),
      ),
      removeAccount: Effect.fn('StaffRepository.removeAccount')(function* (userId) {
        yield* statements.deletePermissions(userId)
        yield* statements.anonymizeAccessActor(userId)
        yield* statements.anonymizeAccessTarget(userId)
      }, InfrastructureError.wrap('StaffRepository')),
    })
  }),
)
