import { describe, expect, it } from '@effect/vitest'
import {
  DistrictChamberId,
  piibOpolskaDistrictChamberCode,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as CreateDistrictChamberCommand from './CreateDistrictChamberCommand.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'

const id = DistrictChamberId.make('51000000-0000-7000-8000-000000000099')
const chamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

const creating = CreateDistrictChamberCommand.execute({
  actorId: fix.actorId,
  code: piibOpolskaDistrictChamberCode,
  entry: {
    name: 'Izba',
    shortName: 'Izba',
    sortOrder: 8,
    published: true,
    sourceUrl: 'https://example.org',
  },
})

const world = ({ chamber = true, codeTaken = false, orderTaken = false } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ChamberDirectoryRepository, {
      lockGeneralChamber: code =>
        Effect.succeed(chamber && code === 'piib' ? Option.some(chamberId) : Option.none()),
      hasDistrictChamberCode: () => Effect.succeed(codeTaken),
      isDistrictOrderTaken: () => Effect.succeed(orderTaken),
      createDistrictChamber: () => Effect.succeed(id),
    }),
  )

  return { journal, layer }
}

describe('creating a district chamber', () => {
  it.effect('saves it under the chamber its code names and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* creating).toEqual({ id })
      expect(journal.entries).toContain(`activity create_district_chamber ${id}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { refusal: { chamber: false }, error: 'ChamberRecordNotFound' },
    { refusal: { codeTaken: true }, error: 'DistrictChamberCodeTaken' },
    { refusal: { orderTaken: true }, error: 'DistrictChamberOrderTaken' },
  ])('refuses with $error', ({ refusal, error }) => {
    const { journal, layer } = world(refusal)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(creating))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
