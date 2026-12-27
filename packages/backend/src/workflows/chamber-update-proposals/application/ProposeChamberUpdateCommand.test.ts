import { describe, expect, it } from '@effect/vitest'
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { proposeChamberUpdateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import * as fix from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'

import { chamberProposalWorld } from '../testing/ChamberProposalWorld.js'
import * as ProposeChamberUpdateCommand from './ProposeChamberUpdateCommand.js'

const propose = ProposeChamberUpdateCommand.execute({
  actorId: fix.actorId,
  change: samples.officeChange,
})

describe('proposing a chamber update', () => {
  it.effect('opens a work item and records the change without applying it', () => {
    const { journal, layer } = chamberProposalWorld()

    return Effect.gen(function* () {
      yield* propose

      expect(journal.entries).toEqual([
        'begin',
        `require ${chambersManagePermission}`,
        'open PIIB',
        'record',
        `activity ${proposeChamberUpdateOperation} ${samples.proposalItemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('requires the chambers permission', () => {
    const { layer } = chamberProposalWorld({ refused: true })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(propose))._tag).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(layer))
  })
})
