import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as fix from '../testing/CatalogueStubs.js'
import * as samples from '../testing/ChamberUpdateSamples.js'
import { ChamberUpdateProposals } from './ChamberUpdateProposals.js'
import { ChamberUpdateProposalRepository } from './ports/ChamberUpdateProposalRepository.js'

describe('recording a proposed chamber update', () => {
  it.effect('keeps the change with the values it replaces', () => {
    const journal = makeJournal()

    const layer = ChamberUpdateProposals.layer.pipe(
      Layer.provide(
        Layer.mock(ChamberUpdateProposalRepository)({
          add: proposal => journal.note(`add ${proposal.itemId} ${proposal.change.kind}`),
        }),
      ),
    )

    return Effect.gen(function* () {
      const chamberUpdateProposals = yield* ChamberUpdateProposals

      yield* chamberUpdateProposals.record({
        itemId: samples.proposalItemId,
        authorId: fix.actorId,
        change: samples.officeChange,
        before: Option.some(samples.officeBefore),
      })

      expect(journal.entries).toEqual([`add ${samples.proposalItemId} office`])
    }).pipe(Effect.provide(layer))
  })
})
