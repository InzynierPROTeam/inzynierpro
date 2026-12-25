import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { PublishedQuestionRevisions } from '~backend/modules/learning-content/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'

import { examSession, questionReport, recalledSet } from '../testing/SubmissionSamples.js'
import { describeQuestionReports, describeRecalledSet } from './SubmissionDescription.js'

describe('SubmissionDescription', () => {
  it.effect.each([
    ['Treść pytania', Option.some('Treść pytania')],
    ['  ', Option.none()],
  ] as const)('describes a report of a question with the text "%s"', ([text, expected]) =>
    Effect.gen(function* () {
      const publishedQuestionRevisions = yield* PublishedQuestionRevisions

      const describeReport = yield* describeQuestionReports(publishedQuestionRevisions, [
        questionReport,
      ])

      expect(describeReport(questionReport)).toEqual({
        report: questionReport,
        questionText: expected,
      })
    }).pipe(
      Effect.provide(
        Layer.mock(PublishedQuestionRevisions)({
          texts: () => Effect.succeed([{ revisionId: questionReport.target.revisionId, text }]),
        }),
      ),
    ),
  )

  it.effect('names the exam session of a recalled set', () =>
    Effect.gen(function* () {
      const examCalendar = yield* ExamCalendar

      expect(yield* describeRecalledSet(examCalendar, recalledSet)).toEqual({
        set: recalledSet,
        examSession,
        districtChamber: Option.none(),
      })
    }).pipe(
      Effect.provide(
        Layer.mock(ExamCalendar)({ findSession: () => Effect.succeedSome(examSession) }),
      ),
    ),
  )
})
