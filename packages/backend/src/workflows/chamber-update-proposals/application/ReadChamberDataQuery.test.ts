import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import * as fix from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { chamberList, chamberProposalWorld } from '../testing/ChamberProposalWorld.js'
import * as ReadChamberDataQuery from './ReadChamberDataQuery.js'

const access = Layer.mock(StaffAccess)({ require: () => Effect.void })

describe('reading chamber data for a proposal', () => {
  it.effect.each([
    { asked: 'no chamber', chamber: Option.none(), detailed: false },
    { asked: 'a chamber', chamber: Option.some(samples.generalOwner), detailed: true },
  ])('lists the chambers when asked about $asked', ({ chamber, detailed }) => {
    const { layer } = chamberProposalWorld()

    return Effect.gen(function* () {
      const data = yield* ReadChamberDataQuery.execute({ actorId: fix.actorId, chamber })

      expect(data.chambers).toEqual(chamberList)
      expect(Option.isSome(data.details)).toBe(detailed)
    }).pipe(Effect.provide(Layer.merge(layer, access)))
  })
})
