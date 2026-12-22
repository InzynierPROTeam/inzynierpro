import type { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import type { SubmissionReference } from '~backend/modules/submissions/domain/SubmissionModel.js'

import { SubmissionStatusService } from './SubmissionStatusService.js'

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
