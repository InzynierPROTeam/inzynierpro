import type { Permission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Layer } from 'effect'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { Journal } from '~backend/testing/Journal.js'

export const manager = UserId.make('0198a000-0000-7000-8000-00000000000a')

export const assetId = ContentAssetId.make('0198a000-0000-7000-8000-000000000001')

type Refusal = { readonly refusedAtOnce?: boolean; readonly revokedMeanwhile?: boolean }

export const staffServices = (
  journal: Journal,
  { refusedAtOnce = false, revokedMeanwhile = false }: Refusal = {},
) => {
  const allow = (permission: Permission, refused: boolean) =>
    refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void

  return Layer.mergeAll(
    Layer.mock(StaffAccess, {
      require: (userId, permission) =>
        journal
          .note(`require ${permission} of ${userId}`)
          .pipe(Effect.andThen(allow(permission, refusedAtOnce))),
    }),
    Layer.mock(StaffChanges, {
      perform: (actorId, permission, operation, changeOf) =>
        journal.note(`lock ${permission} of ${actorId}`).pipe(
          Effect.andThen(allow(permission, revokedMeanwhile)),
          Effect.andThen(operation),
          Effect.tap(result => {
            const change = changeOf(result)
            const resource = 'resourceId' in change ? change.resourceId : change.targetId

            return journal.note(`activity ${change.operation} ${resource}`)
          }),
        ),
    }),
  )
}
