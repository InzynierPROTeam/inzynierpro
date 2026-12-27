import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Effect, Layer, Option } from 'effect'

import { OfficialProcess } from './OfficialProcess.js'
import { OfficialProcessReader } from './ports/OfficialProcessReader.js'

const generalChamberId = GeneralChamberId.make('0190a000-0000-7000-8000-000000000001')
const sessionId = ExamSessionId.make('0190a000-0000-7000-8000-000000000002')
const districtChamberId = DistrictChamberId.make('0190a000-0000-7000-8000-000000000003')

describe('OfficialProcess', () => {
  it.effect('reads the schedule and the checklist items of the chamber asked for', () => {
    const asked: Array<unknown> = []

    const reader = Layer.mock(OfficialProcessReader)({
      schedule: (...request) => {
        asked.push(request)

        return Effect.succeed({ stages: [], dates: [], removedDistrictDates: [] })
      },
      checklistItems: (...request) => {
        asked.push(request)

        return Effect.succeed([])
      },
      carryingOverItemIds: (...request) => {
        asked.push(request)

        return Effect.succeed([])
      },
    })

    return Effect.gen(function* () {
      const officialProcess = yield* OfficialProcess

      yield* officialProcess.scheduleFor(
        generalChamberId,
        sessionId,
        Option.some(districtChamberId),
      )
      yield* officialProcess.checklistItems(generalChamberId)
      yield* officialProcess.carryingOverItemIds(generalChamberId)

      expect(asked).toEqual([
        [generalChamberId, sessionId, Option.some(districtChamberId)],
        [generalChamberId],
        [generalChamberId],
      ])
    }).pipe(Effect.provide(OfficialProcess.layer.pipe(Layer.provide(reader))))
  })
})
