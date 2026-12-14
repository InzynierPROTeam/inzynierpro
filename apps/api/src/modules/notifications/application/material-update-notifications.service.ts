import type { UserId } from '@inzpro/domain/modules/identity/user'
import { materialUpdateNotification } from '@inzpro/domain/modules/notifications/notification'
import { Context, Layer, type DateTime, Effect } from 'effect'

import type { NewMaterialUpdateNotification } from '../domain/notification.model.js'
import type { NotificationsWriteError } from './errors.js'
import { NotificationsRepository } from './notifications.repository.js'

export class MaterialUpdateNotificationsService extends Context.Service<
  MaterialUpdateNotificationsService,
  {
    readonly notifyMaterialUpdate: (
      userIds: ReadonlyArray<UserId>,
      materialUpdate: Omit<NewMaterialUpdateNotification, 'kind'>,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, NotificationsWriteError>
  }
>()('api/modules/notifications/MaterialUpdateNotificationsService') {
  static readonly layer = Layer.effect(
    MaterialUpdateNotificationsService,
    Effect.gen(function* () {
      const notificationsRepository = yield* NotificationsRepository

      const notifyMaterialUpdate = Effect.fn(
        'MaterialUpdateNotificationsService.notifyMaterialUpdate',
      )(function* (
        userIds: ReadonlyArray<UserId>,
        materialUpdate: Omit<NewMaterialUpdateNotification, 'kind'>,
        createdAt: DateTime.Utc,
      ) {
        yield* notificationsRepository.addToEach(
          userIds,
          { kind: materialUpdateNotification, ...materialUpdate },
          createdAt,
        )
      })

      return MaterialUpdateNotificationsService.of({ notifyMaterialUpdate })
    }),
  )
}
