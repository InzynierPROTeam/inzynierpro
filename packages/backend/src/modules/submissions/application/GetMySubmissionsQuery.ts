import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Match } from 'effect'
import { PublishedQuestionRevisions } from '~backend/modules/learning-content/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import type { ReportedSubmission, Submission } from '../domain/Submission.js'
import { SubmissionReader } from './ports/SubmissionReader.js'
import { describeQuestionReports, describeRecalledSet } from './SubmissionDescription.js'

type Input = { readonly userId: UserId; readonly page: CursorPageRequest }

export const execute = Effect.fn('Submissions.GetMySubmissionsQuery.execute')(function* ({
  userId,
  page,
}: Input) {
  const submissionReader = yield* SubmissionReader
  const publishedQuestionRevisions = yield* PublishedQuestionRevisions
  const examCalendar = yield* ExamCalendar
  const submissions = yield* submissionReader.mySubmissions(userId, page)

  const withQuestionText = yield* describeQuestionReports(
    publishedQuestionRevisions,
    submissions.data.flatMap(submission =>
      submission.type === questionReportSubmission ? [submission.report] : [],
    ),
  )

  const data = yield* Effect.forEach(
    submissions.data,
    Match.type<Submission>().pipe(
      Match.discriminators('type')({
        [questionReportSubmission]: submission =>
          Effect.succeed<ReportedSubmission>({
            type: submission.type,
            reported: withQuestionText(submission.report),
          }),
        [recalledQuestionSetSubmission]: submission =>
          Effect.map(
            describeRecalledSet(examCalendar, submission.set),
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
