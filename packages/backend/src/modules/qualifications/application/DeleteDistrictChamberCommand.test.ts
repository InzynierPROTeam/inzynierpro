import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as DeleteDistrictChamberCommand from './DeleteDistrictChamberCommand.js'
import {
  ChamberDirectoryRepository,
  type RecordDeletion,
  recordDeleted,
  recordInUse,
  recordMissing,
} from './ports/ChamberDirectoryRepository.js'

const districtChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000099')

const deleting = DeleteDistrictChamberCommand.execute({ actorId: fix.actorId, districtChamberId })

const world = (deletion: RecordDeletion) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ChamberDirectoryRepository, {
      deleteDistrictChamber: () => Effect.succeed(deletion),
    }),
  )

  return { journal, layer }
}

describe('deleting a district chamber', () => {
  it.effect('deletes it and leaves the trace in the activity log', () => {
    const { journal, layer } = world(recordDeleted)

    return Effect.gen(function* () {
      yield* deleting

      expect(journal.entries).toContain(`activity delete_district_chamber ${districtChamberId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each<{ deletion: RecordDeletion; error: string }>([
    { deletion: recordMissing, error: 'ChamberRecordNotFound' },
    { deletion: recordInUse, error: 'ChamberRecordInUse' },
  ])('refuses a $deletion record', ({ deletion, error }) => {
    const { journal, layer } = world(deletion)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(deleting))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
