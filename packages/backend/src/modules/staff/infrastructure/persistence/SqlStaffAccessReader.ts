import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StaffAccessReader } from '../../application/ports/StaffAccessReader.js'
import { makeStaffAccessReadStatements } from './StaffAccessReadStatements.js'

export const layer = Layer.effect(
  StaffAccessReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStaffAccessReadStatements(sql)
    const findAdmin = statements.findAdmin()

    return StaffAccessReader.of({
      findAccess: Effect.fn('Staff.SqlStaffAccessReader.findAccess')(function* (userId) {
        const rows = yield* statements.findAccess(userId)

        return Option.map(Arr.head(rows), ({ role }) => ({
          role,
          permissions: rows.flatMap(({ permission }) => (permission === null ? [] : [permission])),
        }))
      }, InfrastructureError.wrap('StaffAccessReader')),
      findAccountIdByEmail: Effect.fn('Staff.SqlStaffAccessReader.findAccountIdByEmail')(function* (
        email,
      ) {
        const account = yield* statements.findAccountIdByEmail(email.toLowerCase())

        return Option.map(account, ({ id }) => id)
      }, InfrastructureError.wrap('StaffAccessReader')),
      hasAdmin: findAdmin.pipe(
        Effect.map(Option.isSome),
        InfrastructureError.wrap('StaffAccessReader'),
        Effect.withSpan('Staff.SqlStaffAccessReader.hasAdmin'),
      ),
      hasOtherAdmin: Effect.fn('Staff.SqlStaffAccessReader.hasOtherAdmin')(function* (userId) {
        return Option.isSome(yield* statements.findOtherAdmin(userId))
      }, InfrastructureError.wrap('StaffAccessReader')),
    })
  }),
)
