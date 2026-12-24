import { describe, expect, it } from '@effect/vitest'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer } from 'effect'
import { TestClock } from 'effect/testing'

import { ExamCalendar } from './ExamCalendar.js'
import { ExamCalendarReader } from './ports/ExamCalendarReader.js'

const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')
const now = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')
const empty = { data: [], meta: { hasMore: false } } as const

const criteria = (firstExam: string) => ({
  firstExam,
  selectionClosesAfter: now,
  firstExamNotBefore: DateTime.makeUnsafe('2026-11-12T23:00:00.000Z'),
})

describe('ExamCalendar', () => {
  it.effect('lists the sessions of a path by what the access scope can choose now', () => {
    const asked: Array<unknown> = []

    const reader = Layer.mock(ExamCalendarReader)({
      sessionsForPath: (...request) => {
        asked.push(request)

        return Effect.succeed(empty)
      },
    })

    return Effect.gen(function* () {
      const examCalendar = yield* ExamCalendar

      yield* TestClock.setTime(DateTime.toEpochMillis(now))

      yield* examCalendar.sessionsForPath(pathId, oralExamAccess, {})
      yield* examCalendar.sessionsForPath(pathId, writtenExamAccess, {})

      expect(asked).toEqual([
        [pathId, criteria('oral'), {}],
        [pathId, criteria('written'), {}],
      ])
    }).pipe(Effect.provide(ExamCalendar.layer.pipe(Layer.provide(reader))))
  })
})
