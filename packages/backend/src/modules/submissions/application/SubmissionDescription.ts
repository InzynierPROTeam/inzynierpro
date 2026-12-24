import { Array as Arr, Effect, Option } from 'effect'
import type { PublishedQuestionRevisions } from '~backend/modules/learning-content/public.js'
import type { ExamCalendar } from '~backend/modules/qualifications/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { QuestionReport, ReportedQuestionReport } from '../domain/QuestionReport.js'
import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from '../domain/RecalledQuestionSet.js'

export const describeQuestionReports = Effect.fnUntraced(function* (
  publishedQuestionRevisions: typeof PublishedQuestionRevisions.Service,
  reports: ReadonlyArray<QuestionReport>,
) {
  const texts = Arr.isReadonlyArrayNonEmpty(reports)
    ? yield* publishedQuestionRevisions.texts(reports.map(report => report.target))
    : []

  const textByRevision = new Map<string, string>(
    texts.flatMap(({ revisionId, text }) =>
      text.trim().length === 0 ? [] : [[revisionId, text] as const],
    ),
  )

  return (report: QuestionReport): ReportedQuestionReport => ({
    report,
    questionText: Option.fromUndefinedOr(textByRevision.get(report.target.revisionId)),
  })
})

export const describeRecalledSet = Effect.fnUntraced(function* (
  examCalendar: typeof ExamCalendar.Service,
  set: RecalledQuestionSet,
) {
  const { examSession, districtChamber } = yield* Effect.all(
    {
      examSession: examCalendar.findSession(set.context.examSessionId),
      districtChamber: Option.match(set.context.districtChamberId, {
        onNone: () => Effect.succeedNone,
        onSome: examCalendar.findDistrictChamber,
      }),
    },
    { concurrency: 'unbounded' },
  )

  const reported: ReportedRecalledQuestionSet = {
    set,
    examSession: yield* Effect.fromOption(examSession).pipe(
      InfrastructureError.wrap('SubmissionDescription'),
    ),
    districtChamber,
  }

  return reported
})
