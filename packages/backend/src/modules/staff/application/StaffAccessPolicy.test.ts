import { Email } from '@inzpro/domain/common/email'
import {
  noTeamAccess,
  type UserAccess,
  teamManagePermission,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, type Layer, Schema } from 'effect'
import { describe, expect, test } from 'vitest'
import { inMemoryStaff } from '~backend/testing/legacy/InMemoryStaff.js'

import { AdminRoleMissing, StaffPermissionMissing } from '../domain/Errors.js'
import { requireAdmin, requirePermission } from './StaffAccessPolicy.js'

const admin: UserAccess = { role: adminRole, permissions: [] }
const manager: UserAccess = { role: staffRole, permissions: [teamManagePermission] }
const staffMember: UserAccess = { role: staffRole, permissions: [] }

const userId = Schema.decodeSync(UserId)('550e8400-e29b-71d4-a716-446655440000')
const email = Schema.decodeSync(Email)('anna@example.com')

const check = <A, E>(
  access: UserAccess,
  policy: Effect.Effect<A, E, Layer.Success<ReturnType<typeof inMemoryStaff>['layer']>>,
) =>
  Effect.runPromise(
    policy.pipe(
      Effect.match({ onFailure: error => error, onSuccess: () => null }),
      Effect.provide(inMemoryStaff([{ userId, email, access }]).layer),
    ),
  )

describe('requirePermission', () => {
  test.each([admin, manager])('allows %o', async access => {
    expect(await check(access, requirePermission(userId, teamManagePermission))).toBeNull()
  })

  test.each([staffMember, noTeamAccess])('refuses %o', async access => {
    expect(await check(access, requirePermission(userId, teamManagePermission))).toBeInstanceOf(
      StaffPermissionMissing,
    )
  })
})

describe('requireAdmin', () => {
  test('allows an admin', async () => {
    expect(await check(admin, requireAdmin(userId))).toBeNull()
  })

  test.each([manager, staffMember, noTeamAccess])('refuses %o', async access => {
    expect(await check(access, requireAdmin(userId))).toBeInstanceOf(AdminRoleMissing)
  })
})
