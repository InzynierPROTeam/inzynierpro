import type { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Context, Layer, DateTime, Effect, Option } from 'effect'
import type { NotificationsWriteError } from '~backend/modules/notifications/application/Errors.js'
import { ReportResolvedNotificationsService } from '~backend/modules/notifications/application/ReportResolvedNotificationsService.js'

import { SubmissionNotFound } from '../domain/Errors.js'
import type { SubmissionReference } from '../domain/SubmissionModel.js'
import { resolutionOfStatusChange } from '../domain/SubmissionRules.js'
import type { SubmissionsWriteError } from './Errors.js'
import { SubmissionsRepository } from './SubmissionsRepository.js'

export class SubmissionStatusService extends Context.Service<
  SubmissionStatusService,
  {
    readonly changeSubmissionStatus: (
      submission: SubmissionReference,
      status: SubmissionStatus,
      editorReply: Option.Option<EditorReply>,
    ) => Effect.Effect<void, SubmissionNotFound | SubmissionsWriteError | NotificationsWriteError>
  }
>()('api/modules/submissions/SubmissionStatusService') {
  static readonly layer = Layer.effect(
    SubmissionStatusService,
    Effect.gen(function* () {
      const reportResolvedNotificationsService = yield* ReportResolvedNotificationsService
      const submissionsRepository = yield* SubmissionsRepository

      const changeSubmissionStatus = Effect.fn('SubmissionStatusService.changeSubmissionStatus')(
        function* (
          submission: SubmissionReference,
          status: SubmissionStatus,
          editorReply: Option.Option<EditorReply>,
        ) {
          const locked = yield* submissionsRepository.lock(submission)

          if (Option.isNone(locked)) {
            return yield* new SubmissionNotFound()
          }

          yield* submissionsRepository.changeStatus(submission, status, editorReply)

          const notice = Option.all({
            authorId: locked.value.authorId,
            resolution: resolutionOfStatusChange(locked.value.status, status),
          })

          if (Option.isSome(notice)) {
            yield* reportResolvedNotificationsService.notifyReportResolved(
              notice.value.authorId,
              { ...submission, status: notice.value.resolution, editorReply },
              yield* DateTime.now,
            )
          }
        },
      )

      return SubmissionStatusService.of({ changeSubmissionStatus })
    }),
  )
}
