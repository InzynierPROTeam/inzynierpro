import type { Email } from '@inzpro/domain/common/email'
import { noTeamAccess, type UserAccess } from '@inzpro/domain/common/permission'
import { isAdmin } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { StaffReader } from '~api/modules/staff/application/staff.reader.js'
import {
  type StaffAccessSave,
  StaffRepository,
} from '~api/modules/staff/application/staff.repository.js'

type InMemoryAccount = {
  readonly userId: UserId
  readonly email: Email
  readonly access?: UserAccess
}

export const inMemoryStaff = (accounts: ReadonlyArray<InMemoryAccount>) => {
  const access = new Map(accounts.map(account => [account.userId, account.access ?? noTeamAccess]))
  const saves: Array<StaffAccessSave> = []
  const accessOf = (userId: UserId) => access.get(userId) ?? noTeamAccess
  const admins = () => [...access].flatMap(([userId, held]) => (isAdmin(held) ? [userId] : []))

  return {
    accessOf,
    saves,
    layer: Layer.mergeAll(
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
      Layer.succeed(StaffRepository, {
        lockStaffManagement: Effect.void,
        saveAccess: save =>
          Effect.sync(() => {
            saves.push(save)
            access.set(save.userId, save.access)
          }),
        removeAccount: userId => Effect.sync(() => void access.delete(userId)),
      }),
    ),
  }
}
