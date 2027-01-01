import { Option } from 'effect'

import type { PublicationBatch } from '../domain/PublicationBatch.js'

export const toPublicationBatchResponse = (batch: PublicationBatch) => ({
  ...batch,
  drafts: batch.drafts.map(draft => ({
    ...draft,
    previousId: Option.getOrNull(draft.previousId),
  })),
})
