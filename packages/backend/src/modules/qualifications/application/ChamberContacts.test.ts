import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'

import { ChamberContacts } from './ChamberContacts.js'
import { ChamberContactReader } from './ports/ChamberContactReader.js'

const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')

const chamber = { name: 'Chamber', shortName: 'C', offices: [], websites: [] }
const general = { ...chamber, id: GeneralChamberId.make('0190a000-0000-7000-8000-000000000002') }
const district = { ...chamber, id: DistrictChamberId.make('0190a000-0000-7000-8000-000000000003') }

const reader = Layer.mock(ChamberContactReader)({
  generalForPath: () => Effect.succeed(general),
  district: () => Effect.succeed(district),
})

describe('ChamberContacts', () => {
  it.effect('adds the district chamber only when the learner has chosen one', () =>
    Effect.gen(function* () {
      const chamberContacts = yield* ChamberContacts

      expect(yield* chamberContacts.forPath(pathId, Option.none())).toEqual({
        generalChamber: general,
        districtChamber: Option.none(),
      })
      expect(yield* chamberContacts.forPath(pathId, Option.some(district.id))).toEqual({
        generalChamber: general,
        districtChamber: Option.some(district),
      })
    }).pipe(Effect.provide(ChamberContacts.layer.pipe(Layer.provide(reader)))),
  )
})
