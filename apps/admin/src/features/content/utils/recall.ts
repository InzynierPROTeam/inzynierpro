import type { UserId } from '@inzpro/domain/modules/identity/user'
import { listWorkSourcesQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import type { QueryClient } from '@tanstack/react-query'
import { constVoid } from 'effect/Function'
import { apiHttpClient } from '~admin/lib/api-client'

import type { RecallSearch } from '../validation'

export const prefetchCandidate = (
  client: QueryClient,
  userId: UserId,
  { recall, sourcePage }: RecallSearch,
) => {
  if (recall) {
    void client
      .query(
        listWorkSourcesQueryOptions(apiHttpClient, userId, {
          params: { id: recall.itemId },
          query: { page: sourcePage },
        }),
      )
      .catch(constVoid)
  }
}
