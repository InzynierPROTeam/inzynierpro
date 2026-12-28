import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as CompatibilityPolicy from '../domain/CompatibilityPolicy.js'
import type { NewContentProposal } from '../domain/ContentProposal.js'
import { ContentProposalRepository } from './ports/ContentProposalRepository.js'

export class ContentProposals extends Context.Service<
  ContentProposals,
  {
    readonly record: (
      proposal: NewContentProposal,
    ) => Effect.Effect<{ readonly flagged: boolean }, InfrastructureError>
    readonly clearFlag: (
      revisionId: Uuid,
      clearance: { readonly actorId: UserId; readonly at: DateTime.Utc },
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/learning-content/ContentProposals') {
  static readonly layer = Layer.effect(
    ContentProposals,
    Effect.gen(function* () {
      const contentProposalRepository = yield* ContentProposalRepository

      return ContentProposals.of({
        record: Effect.fn('LearningContent.ContentProposals.record')(function* (proposal) {
          const flagged = CompatibilityPolicy.needsCompatibilityCheck(
            proposal.basis,
            proposal.sources,
          )

          yield* contentProposalRepository.add({ ...proposal, flagged })

          return { flagged }
        }),
        clearFlag: Effect.fn('LearningContent.ContentProposals.clearFlag')(
          (revisionId, clearance) => contentProposalRepository.clearFlag(revisionId, clearance),
        ),
      })
    }),
  )
}
