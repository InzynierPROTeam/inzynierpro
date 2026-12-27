import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { setOralCategoryPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { InvalidOralStructure } from '../../domain/LearningContentErrors.js'
import * as OralCategoryPolicy from '../../domain/OralCategoryPolicy.js'
import { OralCategoryNotFound } from '../LearningContentApplicationErrors.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'

type Input = {
  readonly actorId: UserId
  readonly categoryId: OralQuestionCategoryId
  readonly pathIds: ReadonlyArray<QualificationPathId>
}

export const execute = Effect.fn('LearningContent.SetOralCategoryPathsCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralCategoryRepository = yield* OralCategoryRepository
  const qualificationDirectory = yield* QualificationDirectory

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        if (!(yield* oralCategoryRepository.lock(input.categoryId))) {
          return yield* new OralCategoryNotFound()
        }

        const known = new Set((yield* qualificationDirectory.paths).map(path => path.id))

        if (!input.pathIds.every(id => known.has(id))) {
          return yield* new InvalidOralStructure()
        }

        const changes = OralCategoryPolicy.pathChanges(
          yield* oralCategoryRepository.pathIds(input.categoryId),
          input.pathIds,
        )

        for (const pathId of [...changes.added, ...changes.removed].toSorted()) {
          yield* oralCategoryRepository.lockPath(pathId)
        }

        for (const pathId of changes.added) {
          yield* oralCategoryRepository.assign(pathId, input.categoryId)
        }

        for (const pathId of changes.removed) {
          yield* oralCategoryRepository.unassign(pathId, input.categoryId)
        }
      }),
      () => ({ operation: setOralCategoryPathsOperation, resourceId: input.categoryId }),
    ),
  )
})
