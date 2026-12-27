import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewChamberUpdateProposal } from '../../domain/ChamberUpdateProposal.js'

export class ChamberUpdateProposalRepository extends Context.Service<
  ChamberUpdateProposalRepository,
  {
    readonly add: (proposal: NewChamberUpdateProposal) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/qualifications/ChamberUpdateProposalRepository') {}
