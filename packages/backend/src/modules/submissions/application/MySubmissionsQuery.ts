import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Match } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import type {
  ReportedSubmission,
  Submission,
} from '~backend/modules/submissions/domain/SubmissionModel.js'

import { ReportedQuestionsService } from './ReportedQuestionsService.js'
import { ReportedRecalledSetsService } from './ReportedRecalledQuestionSetsService.js'
import { SubmissionsReader } from './SubmissionsReader.js'

export const getMySubmissions = Effect.fn('Submissions.getMySubmissions')(function* (
  userId: UserId,
  page: CursorPageRequest,
) {
  const reportedQuestionsService = yield* ReportedQuestionsService

  const submissionsReader = yield* SubmissionsReader
  const submissions = yield* submissionsReader.mySubmissions(userId, page)

  const questionTexts = yield* Effect.cached(
    reportedQuestionsService.questionTextLookup(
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
          Effect.map(
            ReportedRecalledSetsService.use(reportedRecalledSetsService =>
              reportedRecalledSetsService.reportRecalledQuestionSet(submission.set),
            ),
            (reported): ReportedSubmission => ({
              type: submission.type,
              reported,
            }),
          ),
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
