import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import type { OralQuestionAssignment } from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'

import { OralAssignmentService } from './OralAssignmentService.js'

export const assignOralQuestion = Effect.fn('LearningContent.assignOralQuestion')(function* (
  pathId: QualificationPathId,
  question: OralQuestionAssignment,
) {
  const transaction = yield* Transaction
  const qualificationPaths = yield* QualificationPaths

  return yield* transaction.run(
    Effect.gen(function* () {
      const oralAssignmentService = yield* OralAssignmentService

      yield* qualificationPaths.lockExclusive(pathId)
      yield* oralAssignmentService.assignToLockedPath(pathId, question)
    }),
  )
})
