import { Context, Layer, Effect, Option } from 'effect'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from '../domain/RecalledQuestionSetModel.js'

export class ReportedRecalledSetsService extends Context.Service<
  ReportedRecalledSetsService,
  {
    readonly reportRecalledQuestionSet: (
      set: RecalledQuestionSet,
    ) => Effect.Effect<ReportedRecalledQuestionSet, InfrastructureError>
  }
>()('api/modules/submissions/ReportedRecalledSetsService') {
  static readonly layer = Layer.effect(
    ReportedRecalledSetsService,
    Effect.gen(function* () {
      const examCalendar = yield* ExamCalendar

      const reportRecalledQuestionSet = Effect.fn(
        'ReportedRecalledSetsService.reportRecalledQuestionSet',
      )(function* (set: RecalledQuestionSet) {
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
            InfrastructureError.wrap('ReportedRecalledSetsService'),
          ),
          districtChamber,
        }

        return reported
      })

      return ReportedRecalledSetsService.of({ reportRecalledQuestionSet })
    }),
  )
}
