import { Context, Layer, Effect, Option } from 'effect'
import { PublishedQuestionRevisions } from '~backend/modules/learning-content/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { QuestionReport, ReportedQuestionReport } from '../domain/QuestionReportModel.js'

export class ReportedQuestionsService extends Context.Service<
  ReportedQuestionsService,
  {
    readonly questionTextLookup: (
      reports: ReadonlyArray<QuestionReport>,
    ) => Effect.Effect<(report: QuestionReport) => ReportedQuestionReport, InfrastructureError>
  }
>()('api/modules/submissions/ReportedQuestionsService') {
  static readonly layer = Layer.effect(
    ReportedQuestionsService,
    Effect.gen(function* () {
      const publishedQuestionRevisions = yield* PublishedQuestionRevisions

      const questionTextLookup = Effect.fn('ReportedQuestionsService.questionTextLookup')(
        function* (reports: ReadonlyArray<QuestionReport>) {
          const texts = yield* publishedQuestionRevisions.texts(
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
