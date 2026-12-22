import { Context, Layer, Effect, Option } from 'effect'
import type { LearningContentReadError } from '~backend/modules/learning-content/application/Errors.js'
import { QuestionContentRevisionReader } from '~backend/modules/learning-content/application/QuestionContentRevisionReader.js'

import type { QuestionReport, ReportedQuestionReport } from '../domain/QuestionReportModel.js'

export class ReportedQuestionsService extends Context.Service<
  ReportedQuestionsService,
  {
    readonly questionTextLookup: (
      reports: ReadonlyArray<QuestionReport>,
    ) => Effect.Effect<(report: QuestionReport) => ReportedQuestionReport, LearningContentReadError>
  }
>()('api/modules/submissions/ReportedQuestionsService') {
  static readonly layer = Layer.effect(
    ReportedQuestionsService,
    Effect.gen(function* () {
      const questionContentRevisionReader = yield* QuestionContentRevisionReader

      const questionTextLookup = Effect.fn('ReportedQuestionsService.questionTextLookup')(
        function* (reports: ReadonlyArray<QuestionReport>) {
          const texts = yield* questionContentRevisionReader.texts(
            reports.map(report => report.target),
          )

          const textByRevision = new Map(
            texts.flatMap(({ revisionId, text }) =>
              text.trim().length === 0 ? [] : [[revisionId, text]],
            ),
          )

          return (report: QuestionReport): ReportedQuestionReport => ({
            report,
            questionText: Option.fromUndefinedOr(textByRevision.get(report.target.revisionId)),
          })
        },
      )

      return ReportedQuestionsService.of({ questionTextLookup })
    }),
  )
}
