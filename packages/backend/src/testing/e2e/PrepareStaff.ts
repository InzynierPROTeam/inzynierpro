import { Permission } from '@inzpro/domain/common/permission'
import { TeamRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'

import { setFixtureStaffAccess } from '../legacy/StaffFixtures.js'

const [userId, role, ...permissions] = Schema.decodeUnknownSync(
  Schema.TupleWithRest(Schema.Tuple([UserId, TeamRole]), [Permission]),
)(process.argv.slice(2))

await setFixtureStaffAccess(userId, { role, permissions })
