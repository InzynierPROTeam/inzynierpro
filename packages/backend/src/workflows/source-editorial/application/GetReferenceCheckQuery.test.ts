import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { ReferenceCheckRecords } from '~backend/modules/editorial-work/public.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { section, sourceEdition } from '~backend/modules/sources/testing/SourceSamples.js'

import {
  actorId,
  firstAddress,
  itemId,
  refusalOf,
  type SourceEditorialState,
  sourceEditorialStubs,
  fromEditionId,
} from '../testing/SourceEditorialStubs.js'
import * as GetReferenceCheckQuery from './GetReferenceCheckQuery.js'

const read = GetReferenceCheckQuery.execute({ actorId, itemId })

const stubs = (state: SourceEditorialState = {}) => {
  const { entries, layer } = sourceEditorialStubs(state)

  const documents = Layer.mock(ReferenceDocuments)({
    requireEdition: id =>
      Effect.succeed(sourceEdition({ label: id === fromEditionId ? 'Previous' : 'Next' })),
    sectionsAt: (id, addresses) =>
      Effect.succeed(id === fromEditionId ? addresses.map(address => section(address)) : []),
  })

  const verification = Layer.effect(
    ReferenceCheckRecords,
    Effect.map(ReferenceCheckRecords, records =>
      ReferenceCheckRecords.of({
        ...records,
        verification: () => Effect.succeedNone,
      }),
    ),
  ).pipe(Layer.provide(layer))

  return { entries, layer: Layer.mergeAll(layer, documents, verification) }
}

describe('GetReferenceCheckQuery', () => {
  it.effect('reads both editions, the units on each side and whether it can be resolved', () => {
    const { layer } = stubs()

    return Effect.gen(function* () {
      expect(yield* read).toMatchObject({
        beforeLabel: 'Previous',
        afterLabel: 'Next',
        canResolve: true,
        fragments: [
          {
            before: Option.some({ address: firstAddress }),
            after: Option.none(),
            decision: Option.none(),
          },
        ],
      })
    }).pipe(Effect.provide(layer))
  })

  it.effect('checks the permission before reading the check', () => {
    const { entries, layer } = stubs({ permitted: false })

    return Effect.gen(function* () {
      expect(yield* refusalOf(read)).toBe('StaffPermissionMissing')
      expect(entries).toEqual(['require work_items:handle'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('does not find a check for another kind of item', () => {
    const { layer } = stubs({ check: Option.none() })

    return Effect.gen(function* () {
      expect(yield* refusalOf(read)).toBe('WorkItemNotFound')
    }).pipe(Effect.provide(layer))
  })
})
