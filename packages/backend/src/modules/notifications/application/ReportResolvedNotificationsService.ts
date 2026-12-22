import type { UserId } from '@inzpro/domain/modules/identity/user'
import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Context, Layer, type DateTime, Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ResolvedSubmission } from '../domain/NotificationModel.js'
import { NotificationsRepository } from './NotificationsRepository.js'

export class ReportResolvedNotificationsService extends Context.Service<
  ReportResolvedNotificationsService,
  {
    readonly notifyReportResolved: (
      authorId: UserId,
      submission: ResolvedSubmission,
      resolvedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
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
