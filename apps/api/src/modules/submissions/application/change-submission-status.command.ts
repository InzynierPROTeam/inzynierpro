import type { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { notifyReportResolved } from '~api/modules/notifications/application/report-resolved-notifications.service.js'
import { SubmissionNotFound } from '~api/modules/submissions/domain/errors.js'
import type { SubmissionReference } from '~api/modules/submissions/domain/submission.model.js'
import { resolutionOfStatusChange } from '~api/modules/submissions/domain/submission.rules.js'

import { SubmissionsRepository } from './submissions.repository.js'

export const changeSubmissionStatus = Effect.fn('Submissions.changeSubmissionStatus')(function* (
  submission: SubmissionReference,
  status: SubmissionStatus,
  editorReply: Option.Option<EditorReply>,
) {
  const transaction = yield* Transaction

  yield* transaction.run(
    Effect.gen(function* () {
      const submissionsRepository = yield* SubmissionsRepository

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
        yield* notifyReportResolved(
          notice.value.authorId,
          { ...submission, status: notice.value.resolution, editorReply },
          yield* DateTime.now,
        )
      }
    }),
  )
})
