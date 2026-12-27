import { expect } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule } from '~backend/testing/StaffVisitors.js'

import { ChamberUpdateProposalReader } from '../../application/ports/ChamberUpdateProposalReader.js'
import * as samples from '../../testing/ChamberUpdateSamples.js'
import * as SqlChamberUpdateProposalReader from './SqlChamberUpdateProposalReader.js'

const subjects = SqlChamberUpdateProposalReader.layer.pipe(
  Layer.provideMerge(onTestDatabase(staffModule)),
)

integration('SqlChamberUpdateProposalReader', shared => {
  shared.layer(subjects)(it => {
    it.effect('finds nothing for an item without a proposal', () =>
      Effect.gen(function* () {
        const chamberUpdateProposalReader = yield* ChamberUpdateProposalReader

        expect(yield* chamberUpdateProposalReader.find(samples.proposalItemId)).toEqual(
          Option.none(),
        )
      }),
    )
  })
})
