import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as process from '../testing/ProcessStubs.js'
import * as GetChamberProcessQuery from './GetChamberProcessQuery.js'
import { ManagedProcessReader } from './ports/ManagedProcessReader.js'

const stored = { stages: [], dates: [], checklistItems: [] }

const reading = GetChamberProcessQuery.execute({
  actorId: fix.actorId,
  generalChamberId: process.chamberId,
})

const world = ({ refused = false } = {}) =>
  Layer.merge(
    fix.makeStaffJournal({ refused }).staff,
    Layer.mock(ManagedProcessReader, { process: () => Effect.succeed(stored) }),
  )

describe('reading the process of a chamber', () => {
  it.effect('returns it to a chamber editor', () =>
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
