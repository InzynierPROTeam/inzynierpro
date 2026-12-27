import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { SyllabusReviewItems, SyllabusReviewWork } from '~backend/modules/editorial-work/public.js'
import { DocumentQuestionPaths } from '~backend/modules/learning-content/public.js'
import { type EditionChange, SyllabusConfirmation } from '~backend/modules/sources/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { openReferenceChecks } from './ReferenceCheckOpening.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

const distinctPairs = (changes: ReadonlyArray<EditionChange>) => [
  ...new Map(
    changes.map(change => [`${change.fromEditionId}${change.toEditionId}`, change]),
  ).values(),
]

export const execute = Effect.fn('SourceEditorial.ConfirmSyllabusReviewCommand.execute')(
  function* ({ actorId, itemId }: Input) {
    const transaction = yield* Transaction
    const staffAccess = yield* StaffAccess
    const staffChanges = yield* StaffChanges
    const syllabusReviewItems = yield* SyllabusReviewItems
    const syllabusReviewWork = yield* SyllabusReviewWork
    const syllabusConfirmation = yield* SyllabusConfirmation
    const documentQuestionPaths = yield* DocumentQuestionPaths

    yield* transaction.run(
      Effect.gen(function* () {
        yield* staffChanges.lockAccess
        yield* staffAccess.require(actorId, workItemsHandlePermission)

        const editionId = yield* syllabusReviewItems.editionOf(itemId)
        const { paths } = yield* syllabusConfirmation.confirm(actorId, editionId)

        for (const path of paths) {
          yield* documentQuestionPaths.assign(actorId, path.pathId, path.registeredDocumentIds)
        }

        for (const editions of distinctPairs(paths.flatMap(path => path.editionChanges))) {
          yield* openReferenceChecks(actorId, editions)
        }

        yield* syllabusReviewWork.finish(actorId, editionId)
      }),
    )
  },
)
