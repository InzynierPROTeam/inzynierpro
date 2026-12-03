import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Match } from 'effect'
import type { CursorPageRequest } from '~api/lib/cursor-pagination.js'
import type { RecalledQuestionSetSessionMissing } from '~api/modules/submissions/domain/errors.js'
import type {
  ReportedSubmission,
  Submission,
} from '~api/modules/submissions/domain/submission.model.js'

import { questionTextLookup } from './reported-questions.service.js'
import { recalledQuestionSetContextLookup } from './reported-recalled-question-sets.service.js'
import { SubmissionsReader } from './submissions.reader.js'

export const getMySubmissions = Effect.fn('Submissions.getMySubmissions')(function* (
  userId: UserId,
  page: CursorPageRequest,
) {
  const submissionsReader = yield* SubmissionsReader
  const submissions = yield* submissionsReader.mySubmissions(userId, page)

  const withQuestionText = yield* questionTextLookup(
    submissions.data.flatMap(submission =>
      submission.type === questionReportSubmission ? [submission.report] : [],
    ),
  )

  const withContext = yield* recalledQuestionSetContextLookup(
    submissions.data.flatMap(submission =>
      submission.type === recalledQuestionSetSubmission ? [submission.set] : [],
    ),
  )

  const data = yield* Effect.forEach(
    submissions.data,
    Match.type<Submission>().pipe(
      Match.withReturnType<Effect.Effect<ReportedSubmission, RecalledQuestionSetSessionMissing>>(),
      Match.discriminators('type')({
        [questionReportSubmission]: submission =>
          Effect.succeed({ type: submission.type, reported: withQuestionText(submission.report) }),
        [recalledQuestionSetSubmission]: submission =>
          Effect.map(withContext(submission.set), reported => ({
            type: submission.type,
            reported,
          })),
        [appReportSubmission]: submission =>
          Effect.succeed({ type: submission.type, reported: submission.report }),
      }),
      Match.exhaustive,
    ),
  )

  return { ...submissions, data }
})
