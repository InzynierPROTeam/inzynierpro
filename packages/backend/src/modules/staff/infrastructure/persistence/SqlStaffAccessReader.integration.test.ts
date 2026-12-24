import { expect } from '@effect/vitest'
import { Email } from '@inzpro/domain/common/email'
import type { UserAccess } from '@inzpro/domain/common/permission'
import {
  contentEditPermission,
  noTeamAccess,
  teamManagePermission,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as BootstrapStaffCommand from '../../application/BootstrapStaffCommand.js'
import { StaffAccessReader } from '../../application/ports/StaffAccessReader.js'
import { StaffAlreadyBootstrapped } from '../../application/StaffApplicationErrors.js'
import * as StaffMembers from '../../testing/StaffMembers.js'

const unknownUser = UserId.make('0190a000-0000-7000-8000-000000000999')

const admin: UserAccess = { role: adminRole, permissions: [] }

integration('the SQL staff access reader', shared => {
  shared.layer(onOwnServer('staff_access', StaffMembers.staffModule))(it => {
    it.effect(
      'grants nothing to an account pending deletion, yet still counts it as an admin',
      () =>
        Effect.gen(function* () {
          const staffAccessReader = yield* StaffAccessReader

          expect(yield* staffAccessReader.hasAdmin).toBe(false)

          const learner = yield* signedInVisitor

          const member = yield* StaffMembers.staffVisitor({
            role: staffRole,
            permissions: [teamManagePermission, contentEditPermission],
          })

          const first = yield* StaffMembers.staffVisitor(admin)

          expect(yield* staffAccessReader.findAccess(learner.userId)).toEqual(
            Option.some(noTeamAccess),
          )
          expect(yield* staffAccessReader.findAccess(member.userId)).toEqual(
            Option.some({
              role: staffRole,
              permissions: [contentEditPermission, teamManagePermission],
            }),
          )
          expect(yield* staffAccessReader.findAccess(unknownUser)).toEqual(Option.none())
          expect(
            yield* staffAccessReader.findAccountIdByEmail(Email.make(member.email.toUpperCase())),
          ).toEqual(Option.some(member.userId))
          expect(yield* staffAccessReader.hasAdmin).toBe(true)
          expect(yield* staffAccessReader.hasOtherAdmin(first.userId)).toBe(false)
          expect(yield* staffAccessReader.hasOtherAdmin(member.userId)).toBe(true)

          yield* first.client.AccountDeletion.DeleteAccount()

          expect(yield* staffAccessReader.findAccess(first.userId)).toEqual(Option.none())
          expect(yield* staffAccessReader.findAccountIdByEmail(first.email)).toEqual(Option.none())
          expect(yield* staffAccessReader.hasAdmin).toBe(true)
          expect(yield* staffAccessReader.hasOtherAdmin(member.userId)).toBe(false)
          expect(yield* Effect.flip(BootstrapStaffCommand.execute(learner.email))).toEqual(
            new StaffAlreadyBootstrapped(),
          )
        }),
    )
  })
})
