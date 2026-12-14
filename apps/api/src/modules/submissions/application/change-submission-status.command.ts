import type { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import type { SubmissionReference } from '~api/modules/submissions/domain/submission.model.js'

import { SubmissionStatusService } from './submission-status.service.js'

export const changeSubmissionStatus = Effect.fn('Submissions.changeSubmissionStatus')(function* (
  submission: SubmissionReference,
  status: SubmissionStatus,
  editorReply: Option.Option<EditorReply>,
) {
  const transaction = yield* Transaction
  const submissionStatusService = yield* SubmissionStatusService
  yield* transaction.run(
    submissionStatusService.changeSubmissionStatus(submission, status, editorReply),
  )
})
