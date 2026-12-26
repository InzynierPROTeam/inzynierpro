import type { Permission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

export const actorId = UserId.make('0198a000-0000-7000-8000-00000000000a')

export const makeStaffJournal = ({ refused = false } = {}) => {
  const journal = makeJournal()

  const allow = (permission: Permission) =>
    refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void

  const staff = Layer.mergeAll(
    journal.transaction,
    Layer.mock(StaffAccess, {
      require: (_, permission) =>
        journal.note(`require ${permission}`).pipe(Effect.andThen(allow(permission))),
    }),
    Layer.mock(StaffChanges, {
      perform: (_, permission, operation, changeOf) =>
        journal.note(`require ${permission}`).pipe(
          Effect.andThen(allow(permission)),
          Effect.andThen(operation),
          Effect.tap(result => {
            const change = changeOf(result)

            return journal.note(
              `activity ${change.operation} ${'resourceId' in change ? change.resourceId : 'none'}`,
            )
          }),
        ),
    }),
  )

  return { ...journal, staff }
}
