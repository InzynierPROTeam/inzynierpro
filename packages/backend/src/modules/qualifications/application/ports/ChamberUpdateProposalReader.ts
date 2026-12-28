import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberUpdateProposal } from '../../domain/ChamberUpdateProposal.js'

export class ChamberUpdateProposalReader extends Context.Service<
  ChamberUpdateProposalReader,
  {
    readonly find: (
      itemId: WorkItemId,
    ) => Effect.Effect<Option.Option<ChamberUpdateProposal>, InfrastructureError>
  }
>()('backend/qualifications/ChamberUpdateProposalReader') {}
