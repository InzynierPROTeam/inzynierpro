import { expect } from '@effect/vitest'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor } from '@inzpro/domain/common/pagination'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { DateTime, Effect } from 'effect'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { anonymousClient } from '~backend/testing/TestVisitor.js'

import * as Qualifications from '../layers.js'

const specializationId = SpecializationId.make('60000000-0000-7000-8000-000000000001')
const generalChamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

const firstWrittenAt = '2026-11-19T23:00:00.000Z'

integration('the exam calendar', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('lists the sessions that can be chosen at the time of the request', () =>
      Effect.gen(function* () {
        const businessClock = yield* BusinessClock
        const { ExamCalendar } = yield* anonymousClient

        const sessions = ExamCalendar.ListExamSessions({
          query: { specializationId, accessScope: writtenExamAccess },
        }).pipe(Effect.map(page => page.data.map(session => session.writtenAt)))

        const before = yield* sessions

        yield* businessClock.set(DateTime.makeUnsafe('2026-12-01T00:00:00.000Z'))

        expect(before[0]).toBe(firstWrittenAt)
        expect(yield* sessions).not.toContain(firstWrittenAt)
      }),
    )

    it.effect('lists the district chambers of a general chamber', () =>
      Effect.gen(function* () {
        const { ExamCalendar } = yield* anonymousClient

        const page = yield* ExamCalendar.ListDistrictChambers({ query: { generalChamberId } })

        expect(page.data).toHaveLength(16)
        expect(page.data[0]).toMatchObject({ code: 'piib-dolnoslaska' })
      }),
    )

    it.effect('refuses a cursor it did not issue', () =>
      Effect.gen(function* () {
        const { ExamCalendar } = yield* anonymousClient
        const cursor = Cursor.make('bm90LWpzb24')
        const invalidCursor = new InvalidRequest({ message: 'Invalid pagination cursor.' })

        const failures = yield* Effect.all([
          Effect.flip(
            ExamCalendar.ListExamSessions({
              query: { specializationId, accessScope: writtenExamAccess, cursor },
            }),
          ),
          Effect.flip(ExamCalendar.ListDistrictChambers({ query: { generalChamberId, cursor } })),
        ])

        expect(failures).toEqual([invalidCursor, invalidCursor])
      }),
    )
  })
})
