import type { UserId } from '@inzpro/domain/modules/identity/user'
import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Context, Layer, type DateTime, Effect } from 'effect'

import type { ResolvedSubmission } from '../domain/notification.model.js'
import type { NotificationsWriteError } from './errors.js'
import { NotificationsRepository } from './notifications.repository.js'

export class ReportResolvedNotificationsService extends Context.Service<
  ReportResolvedNotificationsService,
  {
    readonly notifyReportResolved: (
      authorId: UserId,
      submission: ResolvedSubmission,
      resolvedAt: DateTime.Utc,
    ) => Effect.Effect<void, NotificationsWriteError>
  }
>()('api/modules/notifications/ReportResolvedNotificationsService') {
  static readonly layer = Layer.effect(
    ReportResolvedNotificationsService,
    Effect.gen(function* () {
      const notificationsRepository = yield* NotificationsRepository

      const notifyReportResolved = Effect.fn(
        'ReportResolvedNotificationsService.notifyReportResolved',
      )(function* (authorId: UserId, submission: ResolvedSubmission, resolvedAt: DateTime.Utc) {
        yield* notificationsRepository.add(
          authorId,
          { kind: reportResolvedNotification, submission },
          resolvedAt,
        )
      })

      return ReportResolvedNotificationsService.of({ notifyReportResolved })
    }),
  )
}
