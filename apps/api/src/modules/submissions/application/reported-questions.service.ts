import { Effect, Option } from 'effect'
import { QuestionContentRevisionReader } from '~api/modules/learning-content/application/question-content-revision.reader.js'
import type {
  QuestionReport,
  ReportedQuestionReport,
} from '~api/modules/submissions/domain/question-report.model.js'

export const questionTextLookup = Effect.fn('Submissions.questionTextLookup')(function* (
  reports: ReadonlyArray<QuestionReport>,
) {
  const questionContentRevisionReader = yield* QuestionContentRevisionReader
  const texts = yield* questionContentRevisionReader.texts(reports.map(report => report.target))

  const textByRevision = new Map(
    texts.flatMap(({ revisionId, text }) => (text.trim().length === 0 ? [] : [[revisionId, text]])),
  )

  return (report: QuestionReport): ReportedQuestionReport => ({
    report,
    questionText: Option.fromUndefinedOr(textByRevision.get(report.target.revisionId)),
  })
})
