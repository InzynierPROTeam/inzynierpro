import { describe, expect, it } from '@effect/vitest'
import {
  contentEditPermission,
  noTeamAccess,
  Permission,
  teamManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { adminRole, isAdmin, staffRole, UserRole } from '@inzpro/domain/common/role'
import { Effect, Exit, Schema } from 'effect'

import * as StaffAccessPolicy from './StaffAccessPolicy.js'
import {
  AdminRoleMissing,
  LastAdmin,
  StaffPermissionMissing,
  TeamMemberNotFound,
  TeamMemberPresent,
} from './StaffErrors.js'

const admin: UserAccess = { role: adminRole, permissions: [] }
const manager: UserAccess = { role: staffRole, permissions: [teamManagePermission] }
const editor: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const Access = Schema.Struct({ role: UserRole, permissions: Schema.Array(Permission) })

const refusalOf = <E>(operation: Effect.Effect<void, E>) =>
  operation.pipe(
    Effect.match({ onFailure: failure => failure, onSuccess: () => 'allowed' as const }),
  )

describe('StaffAccessPolicy', () => {
  it.effect.each([
    { holder: 'an admin', access: admin, outcome: 'allowed' as const },
    { holder: 'the holder of the permission', access: manager, outcome: 'allowed' as const },
    {
      holder: 'staff without it',
      access: editor,
      outcome: new StaffPermissionMissing({ permission: teamManagePermission }),
    },
    {
      holder: 'a learner',
      access: noTeamAccess,
      outcome: new StaffPermissionMissing({ permission: teamManagePermission }),
    },
  ])('answers $holder asking for a permission', ({ access, outcome }) =>
    Effect.gen(function* () {
      expect(
        yield* refusalOf(StaffAccessPolicy.requirePermission(access, teamManagePermission)),
      ).toEqual(outcome)
    }),
  )

  it.effect('opens content to whoever holds a content permission', () =>
    Effect.gen(function* () {
      expect(yield* refusalOf(StaffAccessPolicy.requireContentAccess(editor))).toBe('allowed')
      expect(yield* refusalOf(StaffAccessPolicy.requireContentAccess(manager))).toEqual(
        new StaffPermissionMissing({ permission: contentEditPermission }),
      )
    }),
  )

  it.effect.each([
    { situation: 'adding a member', actor: manager, current: editor, next: editor },
    { situation: 'adding an admin', actor: manager, current: admin, next: editor },
  ])('refuses $situation a second time', ({ actor, current, next }) =>
    Effect.gen(function* () {
      expect(
        yield* refusalOf(StaffAccessPolicy.authorizeAddition({ actor, current, next })),
      ).toEqual(new TeamMemberPresent())
    }),
  )

  it.effect('lets only an admin add an admin', () =>
    Effect.gen(function* () {
      const addition = { current: noTeamAccess, next: admin }

      expect(
        yield* refusalOf(StaffAccessPolicy.authorizeAddition({ ...addition, actor: manager })),
      ).toEqual(new AdminRoleMissing())
      expect(
        yield* refusalOf(StaffAccessPolicy.authorizeAddition({ ...addition, actor: admin })),
      ).toBe('allowed')
    }),
  )

  it.effect.each([
    {
      situation: 'a non-member, before anything about admins',
      replacement: { actor: manager, current: noTeamAccess, next: admin, hasOtherAdmin: false },
      outcome: new TeamMemberNotFound(),
    },
    {
      situation: 'a manager making an admin',
      replacement: { actor: manager, current: editor, next: admin, hasOtherAdmin: true },
      outcome: new AdminRoleMissing(),
    },
    {
      situation: 'a manager removing the last admin, before the last-admin rule',
      replacement: { actor: manager, current: admin, next: noTeamAccess, hasOtherAdmin: false },
      outcome: new AdminRoleMissing(),
    },
    {
      situation: 'the last admin stepping down',
      replacement: { actor: admin, current: admin, next: manager, hasOtherAdmin: false },
      outcome: new LastAdmin(),
    },
    {
      situation: 'the last admin kept as admin',
      replacement: { actor: admin, current: admin, next: admin, hasOtherAdmin: false },
      outcome: 'allowed' as const,
    },
    {
      situation: 'one of two admins stepping down',
      replacement: { actor: admin, current: admin, next: editor, hasOtherAdmin: true },
      outcome: 'allowed' as const,
    },
  ])('answers $situation', ({ replacement, outcome }) =>
    Effect.gen(function* () {
      expect(yield* refusalOf(StaffAccessPolicy.authorizeReplacement(replacement))).toEqual(outcome)
    }),
  )

  it.effect.prop(
    'never lets anyone but an admin touch the admin role',
    [Access, Access, Access, Schema.Boolean],
    ([actor, current, next, hasOtherAdmin]) =>
      Effect.gen(function* () {
        const exit = yield* Effect.exit(
          StaffAccessPolicy.authorizeReplacement({ actor, current, next, hasOtherAdmin }),
        )

        if (!isAdmin(actor) && (isAdmin(current) || isAdmin(next))) {
          expect(Exit.isFailure(exit)).toBe(true)
        }
      }),
  )
})
