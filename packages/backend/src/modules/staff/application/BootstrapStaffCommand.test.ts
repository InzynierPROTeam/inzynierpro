import { Email } from '@inzpro/domain/common/email'
import { noTeamAccess } from '@inzpro/domain/common/permission'
import { adminRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { describe, expect, test } from 'vitest'
import { inMemoryStaff } from '~backend/testing/legacy/InMemoryStaff.js'

import { StaffAccountMissing, StaffAlreadyBootstrapped } from '../domain/Errors.js'
import { bootstrapStaff } from './BootstrapStaffCommand.js'

const account = (name: string) => ({
  userId: Schema.decodeSync(UserId)(SecureRandom.uuidV7Unsafe()),
  email: Schema.decodeSync(Email)(`${name}@example.com`),
})

describe('bootstrapStaff', () => {
  test('makes an existing account the first admin, recorded as the bootstrap', async () => {
    const anna = account('anna')
    const staff = inMemoryStaff([anna])

    await expect(
      Effect.runPromise(bootstrapStaff(anna.email).pipe(Effect.provide(staff.layer))),
    ).resolves.toEqual({ userId: anna.userId })

    expect(staff.accessOf(anna.userId)).toEqual({ role: adminRole, permissions: [] })
    expect(staff.activities).toMatchObject([
      {
        actorKind: 'bootstrap',
        operation: 'bootstrap_staff',
        targetUserId: Option.some(anna.userId),
      },
    ])
    expect(staff.accessChanges).toMatchObject([
      { actorKind: 'bootstrap', item: 'admin', change: 'added' },
    ])
  })

  test('fails for an e-mail no account uses', async () => {
    const staff = inMemoryStaff([account('anna')])

    const failure = await Effect.runPromise(
      bootstrapStaff(account('nobody').email).pipe(Effect.flip, Effect.provide(staff.layer)),
    )

    expect(failure).toBeInstanceOf(StaffAccountMissing)
    expect(staff.accessChanges).toEqual([])
  })

  test('stays closed once an admin exists', async () => {
    const anna = { ...account('anna'), access: { role: adminRole, permissions: [] } }
    const jan = account('jan')
    const staff = inMemoryStaff([anna, jan])

    const failure = await Effect.runPromise(
      bootstrapStaff(jan.email).pipe(Effect.flip, Effect.provide(staff.layer)),
    )

    expect(failure).toBeInstanceOf(StaffAlreadyBootstrapped)
    expect(staff.accessOf(jan.userId)).toEqual(noTeamAccess)
  })
})
