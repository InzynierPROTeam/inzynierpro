import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as EditDistrictChamberCommand from './EditDistrictChamberCommand.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'

const districtChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000099')
const chamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

const editing = EditDistrictChamberCommand.execute({
  actorId: fix.actorId,
  districtChamberId,
  entry: {
    name: 'Izba',
    shortName: 'Izba',
    sortOrder: 8,
    published: false,
    sourceUrl: 'https://example.org',
  },
})

const world = ({ found = true, orderTaken = false } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ChamberDirectoryRepository, {
      lockDistrictChamberOwner: () =>
        Effect.succeed(found ? Option.some(chamberId) : Option.none()),
      isDistrictOrderTaken: () => Effect.succeed(orderTaken),
      saveDistrictChamber: () => journal.note('save'),
    }),
  )

  return { journal, layer }
}

describe('editing a district chamber', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* editing

      expect(journal.entries).toContain('save')
      expect(journal.entries).toContain(`activity edit_district_chamber ${districtChamberId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { refusal: { found: false }, error: 'ChamberRecordNotFound' },
    { refusal: { orderTaken: true }, error: 'DistrictChamberOrderTaken' },
  ])('refuses with $error', ({ refusal, error }) => {
    const { journal, layer } = world(refusal)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(editing))._tag).toBe(error)
      expect(journal.entries).not.toContain('save')
    }).pipe(Effect.provide(layer))
  })
})
