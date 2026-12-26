import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type DocumentEditionId,
  referenceChecksUse,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { discardEditionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { EditionReviewWork, ReferenceCheckRecords } from '~backend/modules/editorial-work/public.js'
import { EditionDiscarding, EditionInUse } from '~backend/modules/sources/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
}

export const execute = Effect.fn('SourceEditorial.DiscardEditionCommand.execute')(function* ({
  actorId,
  editionId,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const editionDiscarding = yield* EditionDiscarding
  const referenceCheckRecords = yield* ReferenceCheckRecords
  const editionReviewWork = yield* EditionReviewWork

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        yield* editionDiscarding.lockDiscardable(editionId)

        if (yield* referenceCheckRecords.refersToEdition(editionId)) {
          return yield* new EditionInUse({ reason: referenceChecksUse })
        }

        yield* editionReviewWork.dismiss(actorId, editionId)
        yield* editionDiscarding.discard(editionId)

        return { id: editionId }
      }),
      () => ({ operation: discardEditionOperation, resourceId: editionId }),
    ),
  )
})
