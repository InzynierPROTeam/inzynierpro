import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as samples from '../testing/ChamberUpdateSamples.js'
import { ChamberUpdateProposalLookup } from './ChamberUpdateProposalLookup.js'
import { ChamberUpdateProposalReader } from './ports/ChamberUpdateProposalReader.js'

describe('looking up a proposed chamber update', () => {
  it.effect('finds nothing for an item without one', () => {
    const layer = ChamberUpdateProposalLookup.layer.pipe(
      Layer.provide(Layer.mock(ChamberUpdateProposalReader)({ find: () => Effect.succeedNone })),
    )

    return Effect.gen(function* () {
      const chamberUpdateProposalLookup = yield* ChamberUpdateProposalLookup

      expect(yield* chamberUpdateProposalLookup.find(samples.proposalItemId)).toEqual(Option.none())
    }).pipe(Effect.provide(layer))
  })
})
