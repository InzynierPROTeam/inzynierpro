import { describe, expect, it } from '@effect/vitest'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { DateTime, Effect, Layer } from 'effect'
import { TestClock } from 'effect/testing'

import * as ListExamSessionsQuery from './ListExamSessionsQuery.js'
import { ExamCalendarReader } from './ports/ExamCalendarReader.js'

const specializationId = SpecializationId.make('0190a000-0000-7000-8000-000000000001')
const now = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')
const empty = { data: [], meta: { hasMore: false } } as const

describe('ListExamSessionsQuery', () => {
  it.effect('lists the sessions of the specialization that can be chosen now', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      yield* TestClock.setTime(DateTime.toEpochMillis(now))

      yield* ListExamSessionsQuery.execute({
        specializationId,
        accessScope: oralExamAccess,
        page: {},
      }).pipe(
        Effect.provide(
          Layer.mock(ExamCalendarReader)({
            sessionsForSpecialization: (...request) => {
              asked.push(request)

              return Effect.succeed(empty)
            },
          }),
        ),
      )

      expect(asked).toEqual([
        [
          specializationId,
          {
            firstExam: 'oral',
            selectionClosesAfter: now,
            firstExamNotBefore: DateTime.makeUnsafe('2026-11-12T23:00:00.000Z'),
          },
          {},
        ],
      ])
    }),
  )
})
