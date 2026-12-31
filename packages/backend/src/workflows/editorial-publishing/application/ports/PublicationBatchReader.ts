import { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { PublicationBatch } from '../../domain/PublicationBatch.js'

export type BatchPage = {
  readonly page?: PageNumber | undefined
  readonly limit?: PageLimit | undefined
}

export const BatchSelection = Schema.Struct({
  groupId: Uuid,
  kind: CandidateKind,
  questionIds: Schema.Array(Uuid),
})

export class PublicationBatchReader extends Context.Service<
  PublicationBatchReader,
  {
    readonly contains: (
      selection: typeof BatchSelection.Type,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly list: (
      page: BatchPage,
    ) => Effect.Effect<OffsetPage<PublicationBatch>, InfrastructureError>
  }
>()('backend/editorial-publishing/PublicationBatchReader') {}
