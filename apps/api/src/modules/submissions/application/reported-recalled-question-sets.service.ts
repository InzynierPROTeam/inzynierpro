import { Array as Arr, Effect, Option } from 'effect'
import { ExamCalendarReader } from '~api/modules/exam-calendar/application/exam-calendar.reader.js'
import { RecalledQuestionSetSessionMissing } from '~api/modules/submissions/domain/errors.js'
import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from '~api/modules/submissions/domain/recalled-question-set.model.js'

export const recalledQuestionSetContextLookup = Effect.fn(
  'Submissions.recalledQuestionSetContextLookup',
)(function* (sets: ReadonlyArray<RecalledQuestionSet>) {
  const examCalendarReader = yield* ExamCalendarReader

  const sessions = yield* examCalendarReader.sessionsByIds(
    Arr.dedupe(sets.map(set => set.context.examSessionId)),
  )

  const chambers = yield* examCalendarReader.districtChambersByIds(
    Arr.dedupe(sets.flatMap(set => Option.toArray(set.context.districtChamberId))),
  )

  const sessionById = new Map(sessions.map(session => [session.id, session]))
  const chamberById = new Map(chambers.map(chamber => [chamber.id, chamber]))

  return (set: RecalledQuestionSet) =>
    Option.match(Option.fromUndefinedOr(sessionById.get(set.context.examSessionId)), {
      onNone: () => Effect.fail(new RecalledQuestionSetSessionMissing()),
      onSome: (
        examSession,
      ): Effect.Effect<ReportedRecalledQuestionSet, RecalledQuestionSetSessionMissing> =>
        Effect.succeed({
          set,
          examSession,
          districtChamber: Option.flatMap(set.context.districtChamberId, id =>
            Option.fromUndefinedOr(chamberById.get(id)),
          ),
        }),
    })
})
