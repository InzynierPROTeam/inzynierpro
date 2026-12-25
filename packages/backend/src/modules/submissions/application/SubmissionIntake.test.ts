import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option, Ref } from 'effect'
import { PublishedQuestionRevisions } from '~backend/modules/learning-content/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'

import { QuestionAlreadyReported, SubmissionIdReused } from '../domain/SubmissionErrors.js'
import {
  appReport,
  examSession,
  pathId,
  questionReport,
  recalledSet,
  sentAppReport,
  sentSet,
  userId,
  uuid,
} from '../testing/SubmissionSamples.js'
import { SubmissionRepository } from './ports/SubmissionRepository.js'
import { SubmissionIntake } from './SubmissionIntake.js'

const sentQuestionReport = {
  target: questionReport.target,
  kind: questionReport.kind,
  comment: questionReport.comment,
  location: questionReport.location,
  locationId: Option.none(),
  clientVersion: sentAppReport.clientVersion,
}

const intake = (repository: Partial<typeof SubmissionRepository.Service>) =>
  SubmissionIntake.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(SubmissionRepository)(repository),
        Layer.mock(PublishedQuestionRevisions)({
          texts: () =>
            Effect.succeed([
              { revisionId: questionReport.target.revisionId, text: 'Treść pytania' },
            ]),
        }),
        Layer.mock(ExamCalendar)({
          findSession: () => Effect.succeedSome(examSession),
        }),
      ),
    ),
  )

describe('SubmissionIntake', () => {
  it.effect.each([
    [false, 'received'],
    [true, 'in_review'],
  ] as const)('stores a question report of an item in review %s as %s', ([isInReview, status]) =>
    Effect.gen(function* () {
      const receipts = yield* Ref.make<ReadonlyArray<string>>([])

      const reported = yield* SubmissionIntake.use(submissionIntake =>
        submissionIntake.receiveQuestionReport(userId, pathId, sentQuestionReport, isInReview),
      ).pipe(
        Effect.provide(
          intake({
            addQuestionReport: (_userId, _pathId, _report, receipt) =>
              Ref.update(receipts, seen => [...seen, receipt.status]).pipe(
                Effect.as(Option.some(questionReport)),
              ),
          }),
        ),
      )

      expect(reported).toEqual({
        report: questionReport,
        questionText: Option.some('Treść pytania'),
      })
      expect(yield* Ref.get(receipts)).toEqual([status])
    }),
  )

  it.effect('refuses a second open report of the same kind for the question', () =>
    Effect.gen(function* () {
      const failure = yield* SubmissionIntake.use(submissionIntake =>
        submissionIntake.receiveQuestionReport(userId, pathId, sentQuestionReport, false),
      ).pipe(Effect.provide(intake({ addQuestionReport: () => Effect.succeedNone })), Effect.flip)

      expect(failure).toEqual(new QuestionAlreadyReported())
    }),
  )

  const sendAppReport = (added: boolean, stored: typeof appReport) =>
    SubmissionIntake.use(submissionIntake =>
      submissionIntake.receiveAppReport(userId, sentAppReport),
    ).pipe(
      Effect.provide(
        intake({
          addAppReport: () => Effect.succeed(added ? Option.some(stored) : Option.none()),
          findAppReport: () => Effect.succeedSome(stored),
        }),
      ),
    )

  it.effect('answers a repeated app report with the stored one and marks it not new', () =>
    Effect.gen(function* () {
      expect(yield* sendAppReport(true, appReport)).toEqual({ report: appReport, isNew: true })
      expect(yield* sendAppReport(false, appReport)).toEqual({ report: appReport, isNew: false })
    }),
  )

  it.effect('refuses another app report sent under a used id', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(sendAppReport(false, { ...appReport, category: 'idea' }))

      expect(failure).toEqual(new SubmissionIdReused())
    }),
  )

  const sendSet = (added: boolean, stored: typeof recalledSet, path = pathId) =>
    SubmissionIntake.use(submissionIntake =>
      submissionIntake.receiveRecalledSet(userId, path, sentSet),
    ).pipe(
      Effect.provide(
        intake({
          addRecalledQuestionSet: () => Effect.succeed(added ? Option.some(stored) : Option.none()),
          findRecalledQuestionSet: () => Effect.succeedSome(stored),
        }),
      ),
    )

  it.effect('describes a recalled set and answers its repeat with the stored one', () =>
    Effect.gen(function* () {
      const reported = { set: recalledSet, examSession, districtChamber: Option.none() }

      expect(yield* sendSet(true, recalledSet)).toEqual({ reported, isNew: true })
      expect(yield* sendSet(false, recalledSet)).toEqual({ reported, isNew: false })
    }),
  )

  it.effect.each([
    ['other items', { ...recalledSet, items: [] }, pathId],
    ['another path', recalledSet, QualificationPathId.make(uuid(9))],
  ] as const)('refuses %s sent under a used id', ([, stored, path]) =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(sendSet(false, stored, path))

      expect(failure).toEqual(new SubmissionIdReused())
    }),
  )
})
