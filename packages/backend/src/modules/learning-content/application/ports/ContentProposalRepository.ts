import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewContentProposal } from '../../domain/ContentProposal.js'

export class ContentProposalRepository extends Context.Service<
  ContentProposalRepository,
  {
    readonly add: (
      proposal: NewContentProposal & { readonly flagged: boolean },
    ) => Effect.Effect<void, InfrastructureError>
    readonly awaitsCompatibilityCheck: (
      revisionId: Uuid,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly clearFlag: (
      revisionId: Uuid,
      clearance: { readonly actorId: UserId; readonly at: DateTime.Utc },
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/learning-content/ContentProposalRepository') {}
