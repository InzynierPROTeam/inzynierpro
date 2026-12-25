import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { appReportSubmission } from '@inzpro/domain/modules/submissions/submission'
import { recalledQuestionSetSubmission } from '@inzpro/domain/modules/submissions/submission'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Layer, Option, Ref } from 'effect'
import { TestClock } from 'effect/testing'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'

import {
  appReport,
  createdAt,
  examSession,
  recalledSet,
  uuid,
} from '../testing/SubmissionSamples.js'
import { SubmissionReader } from './ports/SubmissionReader.js'
import { SubmissionsForEditors } from './SubmissionsForEditors.js'

const itemId = WorkItemId.make(uuid(1))
const unknown = { clientVersion: Option.none(), locationId: Option.none() }

const provided = (reader: Partial<typeof SubmissionReader.Service>) =>
  Effect.provide(
    SubmissionsForEditors.layer.pipe(
      Layer.provide(
        Layer.merge(
          Layer.mock(SubmissionReader)(reader),
          Layer.mock(ExamCalendar)({ findSession: () => Effect.succeedSome(examSession) }),
        ),
      ),
    ),
  )

describe('SubmissionsForEditors', () => {
  it.effect('names the exam session of recalled sets only', () =>
    Effect.gen(function* () {
      const records = [
        { type: appReportSubmission, report: appReport, ...unknown },
        { type: recalledQuestionSetSubmission, set: recalledSet, ...unknown },
      ] as const

      const found = yield* SubmissionsForEditors.use(submissionsForEditors =>
        submissionsForEditors.byReferences([]),
      ).pipe(provided({ findByReferences: () => Effect.succeed(records) }))

      expect(found.map(submission => submission.examSession)).toEqual([
        Option.none(),
        Option.some(examSession.name),
      ])
    }),
  )

  it.effect('reads redactions and originals as of now', () =>
    Effect.gen(function* () {
      const asked = yield* Ref.make<ReadonlyArray<unknown>>([])
      const note = (value: DateTime.Utc) => Ref.update(asked, seen => [...seen, value])

      yield* TestClock.setTime(DateTime.toEpochMillis(createdAt))

      const results = yield* SubmissionsForEditors.use(submissionsForEditors =>
        Effect.all({
          page: submissionsForEditors.redactions(itemId, { limit: PageLimit.make(5) }),
          original: submissionsForEditors.original(itemId, itemId),
          isRecalled: submissionsForEditors.hasRecalledQuestion(
            recalledSet.id,
            RecalledQuestionPosition.make(1),
          ),
        }),
      ).pipe(
        provided({
          redactions: (_item, now) =>
            note(now).pipe(
              Effect.as({
                data: [],
                meta: {
                  total: 0,
                  page: PageNumber.make(1),
                  limit: PageLimit.make(5),
                  offset: 0,
                },
              }),
            ),
          original: (_item, _id, now) => note(now).pipe(Effect.as(Option.some('Tekst'))),
          findRecalledQuestion: () => Effect.succeed(true),
        }),
      )

      expect(results.original).toEqual(Option.some('Tekst'))
      expect(results.isRecalled).toBe(true)
      expect(yield* Ref.get(asked)).toEqual([createdAt, createdAt])
    }),
  )
})
