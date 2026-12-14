import { Effect, Option } from 'effect'
import { ExamCalendarReader } from '~api/modules/exam-calendar/application/exam-calendar.reader.js'
import { RecalledQuestionSetSessionMissing } from '~api/modules/submissions/domain/errors.js'
import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from '~api/modules/submissions/domain/recalled-question-set.model.js'

export const reportRecalledQuestionSet = Effect.fn('Submissions.reportRecalledQuestionSet')(
  function* (set: RecalledQuestionSet) {
    const examCalendarReader = yield* ExamCalendarReader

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
  },
)
