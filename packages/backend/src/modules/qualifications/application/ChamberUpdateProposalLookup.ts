import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberUpdateProposal } from '../domain/ChamberUpdateProposal.js'
import { ChamberUpdateProposalReader } from './ports/ChamberUpdateProposalReader.js'

export class ChamberUpdateProposalLookup extends Context.Service<
  ChamberUpdateProposalLookup,
  {
    readonly find: (
      itemId: WorkItemId,
    ) => Effect.Effect<Option.Option<ChamberUpdateProposal>, InfrastructureError>
  }
>()('backend/qualifications/ChamberUpdateProposalLookup') {
  static readonly layer = Layer.effect(
    ChamberUpdateProposalLookup,
    Effect.gen(function* () {
      const chamberUpdateProposalReader = yield* ChamberUpdateProposalReader

      return ChamberUpdateProposalLookup.of({
        find: Effect.fn('Qualifications.ChamberUpdateProposalLookup.find')(itemId =>
          chamberUpdateProposalReader.find(itemId),
        ),
      })
    }),
  )
}
