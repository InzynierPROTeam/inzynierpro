import { Email } from '@inzpro/domain/common/email'
import {
  contentEditPermission,
  noTeamAccess,
  teamManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { adminRole, isAdmin, staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option } from 'effect'
import type { Journal } from '~backend/testing/Journal.js'

import { StaffAccessReader } from '../application/ports/StaffAccessReader.js'
import { StaffRepository } from '../application/ports/StaffRepository.js'
import { TeamReader } from '../application/ports/TeamReader.js'
import { StaffAccess } from '../application/StaffAccess.js'
import { StaffAccountData } from '../application/StaffAccountData.js'
import { StaffChanges } from '../application/StaffChanges.js'
import type { TeamMember } from '../domain/TeamMember.js'

const userId = (suffix: number) => UserId.make(`0190a000-0000-7000-8000-00000000000${suffix}`)

export const admin = userId(1)
export const manager = userId(2)
export const member = userId(3)
export const learner = userId(4)
export const gone = userId(5)

export const adminAccess: UserAccess = { role: adminRole, permissions: [] }
export const managerAccess: UserAccess = { role: staffRole, permissions: [teamManagePermission] }
export const memberAccess: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const accounts = [
  { id: admin, name: 'admin', access: Option.some(adminAccess) },
  { id: manager, name: 'manager', access: Option.some(managerAccess) },
  { id: member, name: 'member', access: Option.some(memberAccess) },
  { id: learner, name: 'learner', access: Option.some(noTeamAccess) },
  { id: gone, name: 'gone', access: Option.none<UserAccess>() },
]

export const emailOf = (name: string) => Email.make(`${name}@example.com`)

const nameOf = (id: UserId) => accounts.find(account => account.id === id)?.name ?? id

export const teamMember = (id: UserId): TeamMember => ({
  userId: id,
  name: nameOf(id),
  email: emailOf(nameOf(id)),
  image: Option.none(),
  role: staffRole,
  permissions: [contentEditPermission],
})

type Options = {
  readonly hasAdmin?: boolean
  readonly hasOtherAdmin?: boolean
}

export const staffPorts = (
  journal: Journal,
  {
    hasAdmin = accounts.some(({ access }) => Option.exists(access, isAdmin)),
    hasOtherAdmin = true,
  }: Options = {},
) =>
  Layer.mergeAll(
    journal.transaction,
    Layer.mock(StaffAccessReader)({
      findAccess: id =>
        Effect.succeed(
          Option.flatMap(
            Option.fromUndefinedOr(accounts.find(account => account.id === id)),
            ({ access }) => access,
          ),
        ),
      findAccountIdByEmail: email =>
        Effect.succeed(
          Option.fromUndefinedOr(
            accounts.find(({ name, access }) => Option.isSome(access) && emailOf(name) === email)
              ?.id,
          ),
        ),
      hasAdmin: Effect.succeed(hasAdmin),
      hasOtherAdmin: () => Effect.succeed(hasOtherAdmin),
    }),
    Layer.mock(TeamReader)({
      findMember: id =>
        journal.note(`read ${nameOf(id)}`).pipe(Effect.as(Option.some(teamMember(id)))),
    }),
    Layer.mock(StaffRepository)({
      lockAccess: journal.note('lock'),
      changeRole: (id, role) => journal.note(`role ${nameOf(id)} ${role}`),
      addPermission: ({ userId: id, permission }) =>
        journal.note(`grant ${nameOf(id)} ${permission}`),
      deletePermission: ({ userId: id, permission }) =>
        journal.note(`revoke ${nameOf(id)} ${permission}`),
      addAccessChange: ({ item, change, actorKind }) =>
        journal.note(`${change} ${item} by ${actorKind}`),
      addActivity: ({ operation, actorKind }) =>
        journal.note(`activity ${operation} by ${actorKind}`),
      forgetAccount: id => journal.note(`forget ${nameOf(id)}`),
    }),
  )

export const staffServices = (journal: Journal, options?: Options) =>
  Layer.mergeAll(StaffAccountData.layer, StaffChanges.layer).pipe(
    Layer.provideMerge(StaffAccess.layer),
    Layer.provideMerge(staffPorts(journal, options)),
  )
