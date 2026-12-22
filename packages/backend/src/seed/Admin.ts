import type { Email } from '@inzpro/domain/common/email'
import { adminRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { StaffAccessService } from '~backend/modules/staff/application/SaveStaffAccessService.js'
import { AccessActor } from '~backend/modules/staff/domain/StaffModel.js'

import { seedWorkItems } from './WorkItems.js'

const adminName = 'Anna Nowak'

const AccountRow = Schema.Tuple([Schema.Struct({ id: UserId })])

export const seedAdmin = Effect.fn('Seed.seedAdmin')(function* (email: Email) {
  const staffAccessService = yield* StaffAccessService

  const sql = yield* SqlClient.SqlClient
  const normalizedEmail = email.toLowerCase()

  yield* sql`INSERT INTO users (name,email,email_verified) VALUES (${adminName},${normalizedEmail},true) ON CONFLICT (email) DO NOTHING`

  const [{ id }] = yield* sql`SELECT id FROM users WHERE email=${normalizedEmail} LIMIT 1`.pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(AccountRow)),
  )

  yield* staffAccessService.saveStaffAccess(
    id,
    { role: adminRole, permissions: [] },
    AccessActor.Seed(),
  )
  yield* seedWorkItems(id)
})
