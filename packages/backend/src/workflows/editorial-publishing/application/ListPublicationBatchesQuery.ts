import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { PublicationBatchReader, type BatchPage } from './ports/PublicationBatchReader.js'

type Input = { readonly actorId: UserId; readonly page: BatchPage }

export const execute = Effect.fn('EditorialPublishing.ListPublicationBatchesQuery.execute')(
  function* ({ actorId, page }: Input) {
    const staffAccess = yield* StaffAccess
    const publicationBatchReader = yield* PublicationBatchReader
    yield* staffAccess.require(actorId, contentPublishPermission)

    return yield* publicationBatchReader.list(page)
  },
)
