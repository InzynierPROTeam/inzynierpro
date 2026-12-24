import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'

import {
  DistrictChamberNotSelectable,
  ExamSessionNotSelectable,
} from '../domain/QualificationErrors.js'
import { ExamSelection } from './ExamSelection.js'
import { ExamCalendarReader } from './ports/ExamCalendarReader.js'
import { ExamCalendarRepository } from './ports/ExamCalendarRepository.js'

const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')
const sessionId = ExamSessionId.make('0190a000-0000-7000-8000-000000000002')
const districtChamberId = DistrictChamberId.make('0190a000-0000-7000-8000-000000000003')

const selection = (calls: Array<string>, selectable: boolean) => {
  const note = <A>(call: string, value: A) =>
    Effect.sync(() => {
      calls.push(call)

      return value
    })

  return ExamSelection.layer.pipe(
    Layer.provide(
      Layer.merge(
        Layer.mock(ExamCalendarReader)({
          isSelectableSession: () => note('check session', selectable),
          isDistrictChamberOnPath: () => note('check chamber', selectable),
        }),
        Layer.mock(ExamCalendarRepository)({
          lockSession: () => note('lock session', undefined),
          lockDistrictChamber: () => note('lock chamber', undefined),
        }),
      ),
    ),
  )
}

const lockSession = ExamSelection.use(examSelection =>
  examSelection.lockEligibleSession(pathId, sessionId, writtenExamAccess),
)

const lockChamber = ExamSelection.use(examSelection =>
  examSelection.lockEligibleDistrictChamber(pathId, districtChamberId),
)

describe('ExamSelection', () => {
  it.effect('checks a session and a district chamber only after locking them', () => {
    const calls: Array<string> = []

    return Effect.gen(function* () {
      yield* lockSession
      yield* lockChamber

      expect(calls).toEqual(['lock session', 'check session', 'lock chamber', 'check chamber'])
    }).pipe(Effect.provide(selection(calls, true)))
  })

  it.effect('refuses what cannot be chosen on the path', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(lockSession)).toEqual(new ExamSessionNotSelectable())
      expect(yield* Effect.flip(lockChamber)).toEqual(new DistrictChamberNotSelectable())
    }).pipe(Effect.provide(selection([], false))),
  )
})
