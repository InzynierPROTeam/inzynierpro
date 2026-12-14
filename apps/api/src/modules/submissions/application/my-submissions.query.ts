import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Match } from 'effect'
import type { CursorPageRequest } from '~api/lib/cursor-pagination.js'
import type {
  ReportedSubmission,
  Submission,
} from '~api/modules/submissions/domain/submission.model.js'

import { questionTextLookup } from './reported-questions.service.js'
import { reportRecalledQuestionSet } from './reported-recalled-question-sets.service.js'
import { SubmissionsReader } from './submissions.reader.js'

export const getMySubmissions = Effect.fn('Submissions.getMySubmissions')(function* (
  userId: UserId,
  page: CursorPageRequest,
) {
  const submissionsReader = yield* SubmissionsReader
  const submissions = yield* submissionsReader.mySubmissions(userId, page)

  const questionTexts = yield* Effect.cached(
    questionTextLookup(
      submissions.data.flatMap(submission =>
        submission.type === questionReportSubmission ? [submission.report] : [],
      ),
    ),
  )

  const data = yield* Effect.forEach(
    submissions.data,
    Match.type<Submission>().pipe(
      Match.discriminators('type')({
        [questionReportSubmission]: submission =>
          Effect.map(questionTexts, (withQuestionText): ReportedSubmission => ({
            type: submission.type,
            reported: withQuestionText(submission.report),
          })),
        [recalledQuestionSetSubmission]: submission =>
          Effect.map(reportRecalledQuestionSet(submission.set), (reported): ReportedSubmission => ({
            type: submission.type,
            reported,
          })),
        [appReportSubmission]: submission =>
          Effect.succeed<ReportedSubmission>({
            type: submission.type,
            reported: submission.report,
          }),
      }),
      Match.exhaustive,
    ),
    { concurrency: 'unbounded' },
  )

  return { ...submissions, data }
})
