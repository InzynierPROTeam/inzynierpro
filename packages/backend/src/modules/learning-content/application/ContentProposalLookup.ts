import type { Uuid } from '@inzpro/domain/common/id'
import { Context, Effect, Layer, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ContentProposal } from '../domain/ContentProposal.js'
import { ContentProposalReader } from './ports/ContentProposalReader.js'

export class ContentProposalLookup extends Context.Service<
  ContentProposalLookup,
  {
    readonly progress: ContentProposalReader['Service']['progress']
    readonly find: (
      revisionId: Uuid,
    ) => Effect.Effect<Option.Option<ContentProposal>, InfrastructureError>
  }
>()('backend/learning-content/ContentProposalLookup') {
  static readonly layer = Layer.effect(
    ContentProposalLookup,
    Effect.gen(function* () {
      const contentProposalReader = yield* ContentProposalReader

      return ContentProposalLookup.of({
        progress: input => contentProposalReader.progress(input),
        find: Effect.fn('LearningContent.ContentProposalLookup.find')(function* (revisionId: Uuid) {
          return yield* contentProposalReader.find(revisionId)
        }),
      })
    }),
  )
}
