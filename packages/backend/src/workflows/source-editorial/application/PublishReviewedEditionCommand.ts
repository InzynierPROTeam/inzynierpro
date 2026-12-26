import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { EditionReviewItems, EditionReviewWork } from '~backend/modules/editorial-work/public.js'
import { EditionPublication } from '~backend/modules/sources/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

export const execute = Effect.fn('SourceEditorial.PublishReviewedEditionCommand.execute')(
  function* ({ actorId, itemId }: Input) {
    const transaction = yield* Transaction
    const staffAccess = yield* StaffAccess
    const staffChanges = yield* StaffChanges
    const editionPublication = yield* EditionPublication
    const editionReviewWork = yield* EditionReviewWork
    const editionReviewItems = yield* EditionReviewItems

    return yield* transaction.run(
      Effect.gen(function* () {
        yield* staffChanges.lockAccess
        yield* staffAccess.require(actorId, workItemsHandlePermission)

        const { editionId } = yield* editionReviewItems.links(itemId)
        const edition = yield* editionPublication.publishReviewed(actorId, editionId)

        yield* editionReviewWork.finish(actorId, editionId)

        return edition
      }),
    )
  },
)
