import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { Uuid } from '@inzpro/domain/common/id'
import { Schema } from 'effect'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ContentProposal } from '../../domain/ContentProposal.js'
import { EditorialFilters } from '../../domain/EditorialFilters.js'

export const ProgressRequest = Schema.Struct({ ...EditorialFilters.fields, now: DateTimeUtc })

export const DraftProgress = Schema.Struct({
  verification: Schema.Int,
  corrections: Schema.Int,
  images: Schema.Int,
  published: Schema.Int,
  verified: Schema.Int,
})

export class ContentProposalReader extends Context.Service<
  ContentProposalReader,
  {
    readonly progress: (
      input: typeof ProgressRequest.Type,
    ) => Effect.Effect<typeof DraftProgress.Type, InfrastructureError>
    readonly find: (
      revisionId: Uuid,
    ) => Effect.Effect<Option.Option<ContentProposal>, InfrastructureError>
  }
>()('backend/learning-content/ContentProposalReader') {}
