import type { Email } from '@inzpro/domain/common/email'
import { adminRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import * as SeedStaffAccessCommand from '~backend/modules/staff/application/SeedStaffAccessCommand.js'

import { seedWorkItems } from './WorkItems.js'

const adminName = 'Anna Nowak'

const AccountRow = Schema.Tuple([Schema.Struct({ id: UserId })])

export const seedAdmin = Effect.fn('Seed.Admin.seedAdmin')(function* (email: Email) {
  const sql = yield* SqlClient.SqlClient
  const normalizedEmail = email.toLowerCase()

  yield* sql`INSERT INTO users (name,email,email_verified) VALUES (${adminName},${normalizedEmail},true) ON CONFLICT (email) DO NOTHING`

  const [{ id }] = yield* sql`SELECT id FROM users WHERE email=${normalizedEmail} LIMIT 1`.pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(AccountRow)),
  )

  yield* SeedStaffAccessCommand.execute({
    userId: id,
    access: { role: adminRole, permissions: [] },
  })
  yield* seedWorkItems(id)
})
