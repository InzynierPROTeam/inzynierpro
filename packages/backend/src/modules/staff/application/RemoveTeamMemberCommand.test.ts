import { Email } from '@inzpro/domain/common/email'
import {
  noTeamAccess,
  type UserAccess,
  teamManagePermission,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { describe, expect, test } from 'vitest'
import { inMemoryStaff } from '~backend/testing/legacy/InMemoryStaff.js'

import { LastAdmin } from '../domain/Errors.js'
import { changeTeamMemberAccess } from './ChangeTeamMemberAccessCommand.js'
import { removeTeamMember } from './RemoveTeamMemberCommand.js'
import { TeamMemberService } from './RequireTeamMemberService.js'
import { TeamReader } from './TeamReader.js'

const admin: UserAccess = { role: adminRole, permissions: [] }
const manager: UserAccess = { role: staffRole, permissions: [teamManagePermission] }

const account = (name: string, access: UserAccess) => ({
  userId: Schema.decodeSync(UserId)(SecureRandom.uuidV7Unsafe()),
  email: Schema.decodeSync(Email)(`${name}@example.com`),
  access,
})

const noTeamReads = TeamReader.of({
  activity: () => Effect.die('not read'),
  members: () => Effect.die('not read'),
  member: () => Effect.die('not read'),
  accessHistory: () => Effect.die('not read'),
})

describe('the last admin', () => {
  test('cannot be removed', async () => {
    const anna = account('anna', admin)
    const staff = inMemoryStaff([anna, account('jan', manager)])

    const failure = await Effect.runPromise(
      removeTeamMember(anna.userId, anna.userId).pipe(Effect.flip, Effect.provide(staff.layer)),
    )

    expect(failure).toBeInstanceOf(LastAdmin)
    expect(staff.accessOf(anna.userId)).toEqual(admin)
  })

  test('cannot step down to staff', async () => {
    const anna = account('anna', admin)
    const staff = inMemoryStaff([anna])

    const failure = await Effect.runPromise(
      changeTeamMemberAccess(anna.userId, anna.userId, manager).pipe(
        Effect.flip,
        Effect.provide(Layer.merge(staff.layer, TeamMemberService.layer)),
        Effect.provideService(TeamReader, noTeamReads),
      ),
    )

    expect(failure).toBeInstanceOf(LastAdmin)
  })

  test('can be removed once there is another one', async () => {
    const anna = account('anna', admin)
    const jan = account('jan', admin)
    const staff = inMemoryStaff([anna, jan])

    await Effect.runPromise(
      removeTeamMember(anna.userId, anna.userId).pipe(Effect.provide(staff.layer)),
    )

    expect(staff.accessOf(anna.userId)).toEqual(noTeamAccess)
  })
})
