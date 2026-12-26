import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { DateTime, Effect, Option } from 'effect'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ExamCalendarReader } from '../../application/ports/ExamCalendarReader.js'
import type { SessionSelectionCriteria } from '../../domain/SessionSelectionPolicy.js'
import * as Qualifications from '../../layers.js'

const engineers = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')
const engineersSpecialization = SpecializationId.make('60000000-0000-7000-8000-000000000001')
const engineersPath = QualificationPathId.make('10000000-0000-7000-8000-000000000001')
const architectsPath = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const engineersDistrict = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')
const architectsSession = ExamSessionId.make('90000000-0000-7000-8000-000000000002')

const at = (value: string) => DateTime.makeUnsafe(value)

const criteria: SessionSelectionCriteria = {
  firstExam: 'written',
  selectionClosesAfter: at('2026-11-13T12:00:00.000Z'),
  firstExamNotBefore: at('2026-11-12T23:00:00.000Z'),
}

const addSession = (
  name: string,
  writtenAt: string,
  oralPlanningAt: string,
  selectionClosesAt: string,
) =>
  QualificationFixtures.addExamSession({
    generalChamberId: engineers,
    name,
    writtenAt: at(writtenAt),
    oralPlanningAt: at(oralPlanningAt),
    selectionClosesAt: at(selectionClosesAt),
    isConfirmed: false,
  })

const boundarySessions = Effect.gen(function* () {
  const examDay = yield* addSession(
    'exam today',
    '2026-11-12T23:00:00.000Z',
    '2026-11-20T08:00:00.000Z',
    '2026-11-20T08:00:00.000Z',
  )

  const writtenPassed = yield* addSession(
    'written passed, oral ahead',
    '2026-11-12T22:59:59.000Z',
    '2026-11-20T08:00:00.000Z',
    '2026-11-20T08:00:00.000Z',
  )

  const closed = yield* addSession(
    'closed now',
    '2026-11-13T08:00:00.000Z',
    '2026-11-13T09:00:00.000Z',
    '2026-11-13T12:00:00.000Z',
  )

  return { examDay, writtenPassed, closed }
})

const limit = PageLimit.make(100)

const listed = Effect.fnUntraced(function* (selection: SessionSelectionCriteria) {
  const examCalendarReader = yield* ExamCalendarReader
  const page = yield* examCalendarReader.sessionsForPath(engineersPath, selection, { limit })

  return page.data.map(session => session.id)
})

integration('SqlExamCalendarReader', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('offers a session until its selection closes and the first exam day passes', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const examCalendarReader = yield* ExamCalendarReader
          const { examDay, writtenPassed, closed } = yield* boundarySessions
          const oral = { ...criteria, firstExam: 'oral' } as const

          const written = yield* listed(criteria)
          const byOral = yield* listed(oral)

          expect(written.slice(0, 1)).toEqual([examDay])
          expect(written).not.toContain(writtenPassed)
          expect(written).not.toContain(closed)
          expect(byOral.slice(0, 2)).toEqual([writtenPassed, examDay])
          expect(
            yield* examCalendarReader.isSelectableSession(engineersPath, examDay, criteria),
          ).toBe(true)
          expect(
            yield* examCalendarReader.isSelectableSession(engineersPath, writtenPassed, criteria),
          ).toBe(false)
          expect(
            yield* examCalendarReader.isSelectableSession(engineersPath, writtenPassed, oral),
          ).toBe(true)
          expect(
            yield* examCalendarReader.isSelectableSession(engineersPath, closed, criteria),
          ).toBe(false)
          expect(
            yield* examCalendarReader.isSelectableSession(architectsPath, examDay, criteria),
          ).toBe(false)
        }),
      ),
    )

    it.effect('continues both session lists after their cursor', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const examCalendarReader = yield* ExamCalendarReader
          yield* boundarySessions

          const lists = [
            (page: CursorPageRequest) =>
              examCalendarReader.sessionsForPath(engineersPath, criteria, page),
            (page: CursorPageRequest) =>
              examCalendarReader.sessionsForSpecialization(engineersSpecialization, criteria, page),
          ]

          for (const list of lists) {
            const one = PageLimit.make(1)
            const first = yield* list({ limit: one })
            const second = yield* list({ limit: one, cursor: first.meta.nextCursor })
            const both = yield* list({ limit: PageLimit.make(2) })

            expect([...first.data, ...second.data]).toEqual(both.data)
          }
        }),
      ),
    )

    it.effect('keeps sessions to their general chamber and hides unpublished ones', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const examCalendarReader = yield* ExamCalendarReader
          const { examDay } = yield* boundarySessions

          const forSpecialization = examCalendarReader.sessionsForSpecialization(
            engineersSpecialization,
            criteria,
            { limit },
          )

          expect((yield* forSpecialization).data.map(session => session.id)).toEqual(
            yield* listed(criteria),
          )
          expect(yield* listed(criteria)).not.toContain(architectsSession)
          expect(yield* examCalendarReader.isSessionOnPath(engineersPath, examDay)).toBe(true)
          expect(yield* examCalendarReader.isSessionOnPath(architectsPath, examDay)).toBe(false)

          yield* QualificationFixtures.unpublishSession(examDay)

          expect(yield* listed(criteria)).not.toContain(examDay)
          expect((yield* forSpecialization).data.map(session => session.id)).not.toContain(examDay)
          expect(yield* examCalendarReader.isSessionOnPath(engineersPath, examDay)).toBe(false)
          expect(
            yield* examCalendarReader.isSelectableSession(engineersPath, examDay, criteria),
          ).toBe(false)
          expect(yield* examCalendarReader.findSession(examDay)).toEqual(
            Option.some({ id: examDay, name: 'exam today' }),
          )
        }),
      ),
    )

    it.effect('pages the published district chambers of a general chamber in their order', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const examCalendarReader = yield* ExamCalendarReader

          expect(
            yield* examCalendarReader.isDistrictChamberOnPath(engineersPath, engineersDistrict),
          ).toBe(true)
          expect(
            yield* examCalendarReader.isDistrictChamberOnPath(architectsPath, engineersDistrict),
          ).toBe(false)

          const small = { limit: PageLimit.make(2) }
          const first = yield* examCalendarReader.districtChambers(engineers, small)

          yield* QualificationFixtures.unpublishDistrictChamber(engineersDistrict)

          const after = yield* examCalendarReader.districtChambers(engineers, small)

          const rest = yield* examCalendarReader.districtChambers(engineers, {
            limit,
            cursor: after.meta.nextCursor,
          })

          expect(first.data.map(chamber => chamber.code)).toEqual([
            'piib-dolnoslaska',
            'piib-kujawsko-pomorska',
          ])
          expect(after.data[0]).toEqual(first.data[1])
          expect([...after.data, ...rest.data]).toHaveLength(15)
          expect(
            yield* examCalendarReader.isDistrictChamberOnPath(engineersPath, engineersDistrict),
          ).toBe(false)
          expect(
            Option.map(
              yield* examCalendarReader.findDistrictChamber(engineersDistrict),
              found => found.code,
            ),
          ).toEqual(Option.some('piib-dolnoslaska'))
        }),
      ),
    )
  })
})
