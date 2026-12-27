import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as GetPathCatalogueQuery from './GetPathCatalogueQuery.js'
import { PathCatalogueReader } from './ports/PathCatalogueReader.js'
import { QualificationDirectoryReader } from './ports/QualificationDirectoryReader.js'

const catalogue = { specializations: [], kinds: [], scopes: [], paths: [] }

const world = ({ refused = false } = {}) =>
  Layer.mergeAll(
    fix.makeStaffJournal({ refused }).staff,
    Layer.mock(PathCatalogueReader, { catalogue: Effect.succeed(catalogue) }),
    Layer.mock(QualificationDirectoryReader, { chambers: Effect.succeed([]) }),
  )

const reading = GetPathCatalogueQuery.execute({ actorId: fix.actorId })

describe('reading the path catalogue', () => {
  it.effect('returns the catalogue with the chambers', () =>
    Effect.gen(function* () {
      expect(yield* reading).toEqual({ ...catalogue, chambers: [] })
    }).pipe(Effect.provide(world())),
  )

  it.effect('is refused to staff without the permission', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(reading))._tag).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(world({ refused: true }))),
  )
})
