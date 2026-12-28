import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import * as fix from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { chamberProposalWorld } from '../testing/ChamberProposalWorld.js'
import * as GetChamberUpdateProposalQuery from './GetChamberUpdateProposalQuery.js'

const read = GetChamberUpdateProposalQuery.execute({
  actorId: fix.actorId,
  itemId: samples.proposalItemId,
})

const access = Layer.mock(StaffAccess)({ require: () => Effect.void })

describe('reading a proposed chamber update', () => {
  it.effect.each([
    { record: 'unchanged', current: Option.some(samples.officeBefore), isOutdated: false },
    { record: 'changed', current: Option.some(samples.officeChange), isOutdated: true },
  ])('tells whether the record $record since the proposal', ({ current, isOutdated }) => {
    const { layer } = chamberProposalWorld({ current })

    return Effect.gen(function* () {
      expect(Option.getOrThrow(yield* read)).toMatchObject({
        recordName: Option.some('Biuro'),
        isOutdated,
      })
    }).pipe(Effect.provide(Layer.merge(layer, access)))
  })

  it.effect('finds nothing for an item without a proposal', () => {
    const { layer } = chamberProposalWorld({ proposed: false })

    return Effect.gen(function* () {
      expect(yield* read).toEqual(Option.none())
    }).pipe(Effect.provide(Layer.merge(layer, access)))
  })
})
