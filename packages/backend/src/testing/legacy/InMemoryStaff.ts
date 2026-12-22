import type { Email } from '@inzpro/domain/common/email'
import { noTeamAccess, type UserAccess } from '@inzpro/domain/common/permission'
import { isAdmin } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { TeamAccessService } from '~api/modules/staff/application/replace-team-member-access.service.js'
import { StaffAccessService } from '~api/modules/staff/application/save-staff-access.service.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'
import { StaffReader } from '~api/modules/staff/application/staff.reader.js'
import { StaffRepository } from '~api/modules/staff/application/staff.repository.js'
import type {
  AccessChangeRecord,
  StaffActivityRecord,
} from '~api/modules/staff/domain/staff.model.js'

type InMemoryAccount = {
  readonly userId: UserId
  readonly email: Email
  readonly access?: UserAccess
}

export const inMemoryStaff = (accounts: ReadonlyArray<InMemoryAccount>) => {
  const access = new Map(accounts.map(account => [account.userId, account.access ?? noTeamAccess]))
  const activities: Array<StaffActivityRecord> = []
  const accessChanges: Array<AccessChangeRecord> = []
  const accessOf = (userId: UserId) => access.get(userId) ?? noTeamAccess
  const admins = () => [...access].flatMap(([userId, held]) => (isAdmin(held) ? [userId] : []))

  const repository = Layer.succeed(StaffRepository, {
    lockStaffManagement: Effect.void,
    addActivity: activity => Effect.sync(() => void activities.push(activity)),
    changeRole: (userId, role) =>
      Effect.sync(() => void access.set(userId, { ...accessOf(userId), role })),
    addPermission: ({ userId, permission }) =>
      Effect.sync(() => {
        const held = accessOf(userId)

        access.set(userId, { ...held, permissions: [...held.permissions, permission] })
      }),
    deletePermission: ({ userId, permission }) =>
      Effect.sync(() => {
        const held = accessOf(userId)

        access.set(userId, {
          ...held,
          permissions: held.permissions.filter(other => other !== permission),
        })
      }),
    addAccessChange: change => Effect.sync(() => void accessChanges.push(change)),
    removeAccount: userId => Effect.sync(() => void access.delete(userId)),
  })

  return {
    accessOf,
    accessChanges,
    activities,
    layer: TeamAccessService.layer.pipe(
      Layer.provideMerge(Layer.merge(StaffAccessService.layer, StaffActivityService.layer)),
      Layer.provideMerge(
        Layer.mergeAll(
          Layer.succeed(Transaction, { run: operation => operation }),
          Layer.succeed(StaffReader, {
            accessOf: userId => Effect.sync(() => accessOf(userId)),
            accountIdByEmail: email =>
              Effect.succeed(
                Option.fromUndefinedOr(accounts.find(account => account.email === email)?.userId),
              ),
            hasAdmin: Effect.sync(() => admins().length > 0),
            hasOtherAdmin: userId => Effect.sync(() => admins().some(admin => admin !== userId)),
          }),
          repository,
        ),
      ),
    ),
  }
}
