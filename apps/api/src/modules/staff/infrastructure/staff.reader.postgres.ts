import { noTeamAccess } from '@inzpro/domain/common/permission'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { toStaffReadError } from '../application/errors.js'
import { StaffReader } from '../application/staff.reader.js'
import { makeStaffStatements } from './staff.statements.postgres.js'

export const StaffReaderLive = Layer.effect(
  StaffReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStaffStatements(sql)

    return StaffReader.of({
      accessOf: Effect.fn('StaffReader.accessOf')(function* (userId) {
        const accessRows = yield* statements.findAccess(userId)

        return Option.match(Arr.head(accessRows), {
          onNone: () => noTeamAccess,
          onSome: ({ role }) => ({
            role,
            permissions: accessRows.flatMap(({ permission }) =>
              permission === null ? [] : [permission],
            ),
          }),
        })
      }, toStaffReadError),
      accountIdByEmail: Effect.fn('StaffReader.accountIdByEmail')(function* (email) {
        const storedEmail = email.toLowerCase()
        const account = yield* statements.findAccountIdByEmail(storedEmail)

        return Option.map(account, ({ id }) => id)
      }, toStaffReadError),
      hasAdmin: statements
        .findAdmin()
        .pipe(Effect.map(Option.isSome), toStaffReadError, Effect.withSpan('StaffReader.hasAdmin')),
      hasOtherAdmin: Effect.fn('StaffReader.hasOtherAdmin')(function* (userId) {
        const admin = yield* statements.findOtherAdmin(userId)

        return Option.isSome(admin)
      }, toStaffReadError),
    })
  }),
)
