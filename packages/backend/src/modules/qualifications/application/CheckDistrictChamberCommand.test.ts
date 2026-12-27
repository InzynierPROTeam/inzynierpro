import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as CheckDistrictChamberCommand from './CheckDistrictChamberCommand.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'

const id = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')

const checking = CheckDistrictChamberCommand.execute({
  actorId: fix.actorId,
  districtChamberId: id,
})

const world = (found: boolean) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ChamberDirectoryRepository, { checkDistrictChamber: () => Effect.succeed(found) }),
  )

  return { journal, layer }
}

describe('checking a record without changes', () => {
  it.effect('logs the check', () => {
    const { journal, layer } = world(true)

    return Effect.gen(function* () {
      yield* checking

      expect(journal.entries).toContain(`activity check_district_chamber ${id}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses an unknown record', () => {
    const { journal, layer } = world(false)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(checking))._tag).toBe('ChamberRecordNotFound')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
