import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as GetManagedChambersQuery from './GetManagedChambersQuery.js'
import { ManagedChamberReader } from './ports/ManagedChamberReader.js'

const world = ({ refused = false } = {}) => {
  const journal = fix.makeStaffJournal({ refused })

  const layer = Layer.merge(
    journal.staff,
    Layer.succeed(ManagedChamberReader, {
      generalChambers: Effect.succeed([]),
      districtChambers: Effect.succeed([]),
      sessions: Effect.succeed([]),
    }),
  )

  return { journal, layer }
}

describe('reading the chamber directory in admin', () => {
  it.effect('reads all three lists for a chamber editor', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* GetManagedChambersQuery.execute(fix.actorId)).toEqual({
        generalChambers: [],
        districtChambers: [],
        sessions: [],
      })
      expect(journal.entries).toContain('require chambers:manage')
    }).pipe(Effect.provide(layer))
  })

  it.effect('is refused without the chambers permission', () => {
    const { layer } = world({ refused: true })

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(GetManagedChambersQuery.execute(fix.actorId))

      expect(refused._tag).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(layer))
  })
})
