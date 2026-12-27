import type { Uuid } from '@inzpro/domain/common/id'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ContentProposal } from '../../domain/ContentProposal.js'

export class ContentProposalReader extends Context.Service<
  ContentProposalReader,
  {
    readonly find: (
      revisionId: Uuid,
    ) => Effect.Effect<Option.Option<ContentProposal>, InfrastructureError>
  }
>()('backend/learning-content/ContentProposalReader') {}
