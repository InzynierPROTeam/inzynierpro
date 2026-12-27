import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as contacts from '../testing/ContactStubs.js'
import * as GetChamberContactsQuery from './GetChamberContactsQuery.js'
import { ManagedContactReader } from './ports/ManagedContactReader.js'

const stored = { offices: [], websites: [] }

const reading = GetChamberContactsQuery.execute({ actorId: fix.actorId, owner: contacts.owner })

const world = ({ refused = false } = {}) =>
  Layer.merge(
    fix.makeStaffJournal({ refused }).staff,
    Layer.mock(ManagedContactReader, { contacts: () => Effect.succeed(stored) }),
  )

describe('reading the contacts of a chamber', () => {
  it.effect('returns them to a chamber editor', () =>
    Effect.gen(function* () {
      expect(yield* reading).toEqual(stored)
    }).pipe(Effect.provide(world())),
  )

  it.effect('refuses anyone else', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(reading))._tag).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(world({ refused: true }))),
  )
})
