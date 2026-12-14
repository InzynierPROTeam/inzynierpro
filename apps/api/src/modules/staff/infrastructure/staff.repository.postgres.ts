import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toStaffWriteError } from '../application/errors.js'
import { StaffRepository } from '../application/staff.repository.js'
import { makeStaffStatements } from './staff.statements.postgres.js'

export const StaffRepositoryLive = Layer.effect(
  StaffRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStaffStatements(sql)

    return StaffRepository.of({
      lockStaffManagement: statements
        .lockStaffManagement()
        .pipe(toStaffWriteError, Effect.withSpan('StaffRepository.lockStaffManagement')),
      addActivity: Effect.fn('StaffRepository.addActivity')(
        activity => statements.addActivity(activity),
        toStaffWriteError,
      ),
      changeRole: Effect.fn('StaffRepository.changeRole')(
        (userId, role) => statements.changeRole({ userId, role }),
        toStaffWriteError,
      ),
      addPermission: Effect.fn('StaffRepository.addPermission')(
        (grant, createdAt) => statements.addPermission({ ...grant, createdAt }),
        toStaffWriteError,
      ),
      deletePermission: Effect.fn('StaffRepository.deletePermission')(
        grant => statements.deletePermission(grant),
        toStaffWriteError,
      ),
      addAccessChange: Effect.fn('StaffRepository.addAccessChange')(
        change => statements.addAccessChange(change),
        toStaffWriteError,
      ),
      removeAccount: Effect.fn('StaffRepository.removeAccount')(function* (userId) {
        yield* statements.deletePermissions(userId)
        yield* statements.anonymizeAccessActor(userId)
        yield* statements.anonymizeAccessTarget(userId)
      }, toStaffWriteError),
    })
  }),
)
