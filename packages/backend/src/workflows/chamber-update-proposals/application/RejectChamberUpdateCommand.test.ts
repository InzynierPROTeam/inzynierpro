import { describe, expect, it } from '@effect/vitest'
import { rejectChamberUpdateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import * as fix from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'

import { chamberProposalWorld } from '../testing/ChamberProposalWorld.js'
import * as RejectChamberUpdateCommand from './RejectChamberUpdateCommand.js'

describe('rejecting a proposed chamber update', () => {
  it.effect('dismisses the item and changes no record', () => {
    const { journal, layer } = chamberProposalWorld()

    return Effect.gen(function* () {
      yield* RejectChamberUpdateCommand.execute({
        actorId: fix.actorId,
        itemId: samples.proposalItemId,
      })

      expect(journal.entries).toEqual([
        'begin',
        'require chambers:manage',
        'settle dismissed',
        `activity ${rejectChamberUpdateOperation} ${samples.proposalItemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
