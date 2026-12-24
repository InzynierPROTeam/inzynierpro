import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer } from 'effect'
import { TestClock } from 'effect/testing'

import { ExamCalendar } from './ExamCalendar.js'
import { ExamCalendarReader } from './ports/ExamCalendarReader.js'

const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')
const sessionId = ExamSessionId.make('0190a000-0000-7000-8000-000000000002')
const now = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')

const reader = Layer.mock(ExamCalendarReader)({
  sessionsForPath: (_, { selectionClosesAfter }) =>
    Effect.succeed({
      data: [
        { id: sessionId, name: 'Session', writtenAt: selectionClosesAfter, isConfirmed: true },
      ],
      meta: { hasMore: false },
    }),
})

describe('ExamCalendar', () => {
  it.effect('lists the sessions of a path by what can be chosen now', () =>
    Effect.gen(function* () {
      const examCalendar = yield* ExamCalendar

      yield* TestClock.setTime(DateTime.toEpochMillis(now))

      const page = yield* examCalendar.sessionsForPath(pathId, writtenExamAccess, {})

      expect(page.data.map(session => session.writtenAt)).toEqual([now])
    }).pipe(Effect.provide(ExamCalendar.layer.pipe(Layer.provide(reader)))),
  )
})
