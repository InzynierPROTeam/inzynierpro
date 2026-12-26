import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { reorderPathOralCategoriesOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { InvalidOralStructure } from '../../domain/LearningContentErrors.js'
import * as OralCategoryPolicy from '../../domain/OralCategoryPolicy.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'

type Input = {
  readonly actorId: UserId
  readonly pathId: QualificationPathId
  readonly categoryIds: ReadonlyArray<OralQuestionCategoryId>
}

export const execute = Effect.fn('LearningContent.ReorderPathOralCategoriesCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const oralCategoryRepository = yield* OralCategoryRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        sourcesManagePermission,
        Effect.gen(function* () {
          yield* oralCategoryRepository.lockPath(input.pathId)

          const current = yield* oralCategoryRepository.pathCategoryIds(input.pathId)

          if (!OralCategoryPolicy.ordersEvery(current, input.categoryIds)) {
            return yield* new InvalidOralStructure()
          }

          yield* oralCategoryRepository.reorder(input.pathId, input.categoryIds)
        }),
        () => ({ operation: reorderPathOralCategoriesOperation, resourceId: input.pathId }),
      ),
    )
  },
)
