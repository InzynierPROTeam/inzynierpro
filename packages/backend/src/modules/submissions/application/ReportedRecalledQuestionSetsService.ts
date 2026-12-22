import { Context, Layer, Effect, Option } from 'effect'
import type { ExamCalendarReadError } from '~api/modules/exam-calendar/application/errors.js'
import { ExamCalendarReader } from '~api/modules/exam-calendar/application/exam-calendar.reader.js'

import { RecalledQuestionSetSessionMissing } from '../domain/errors.js'
import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from '../domain/recalled-question-set.model.js'

export class ReportedRecalledSetsService extends Context.Service<
  ReportedRecalledSetsService,
  {
    readonly reportRecalledQuestionSet: (
      set: RecalledQuestionSet,
    ) => Effect.Effect<
      ReportedRecalledQuestionSet,
      RecalledQuestionSetSessionMissing | ExamCalendarReadError
    >
  }
>()('api/modules/submissions/ReportedRecalledSetsService') {
  static readonly layer = Layer.effect(
    ReportedRecalledSetsService,
    Effect.gen(function* () {
      const examCalendarReader = yield* ExamCalendarReader

      const reportRecalledQuestionSet = Effect.fn(
        'ReportedRecalledSetsService.reportRecalledQuestionSet',
      )(function* (set: RecalledQuestionSet) {
        const { examSession, districtChamber } = yield* Effect.all(
          {
            examSession: examCalendarReader.session(set.context.examSessionId),
            districtChamber: Option.match(set.context.districtChamberId, {
              onNone: () => Effect.succeedNone,
              onSome: examCalendarReader.districtChamber,
            }),
          },
          { concurrency: 'unbounded' },
        )

        if (Option.isNone(examSession)) {
          return yield* new RecalledQuestionSetSessionMissing()
        }

        const reported: ReportedRecalledQuestionSet = {
          set,
          examSession: examSession.value,
          districtChamber,
        }

        return reported
      })

      return ReportedRecalledSetsService.of({ reportRecalledQuestionSet })
    }),
  )
}
