import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import type { OralQuestionAssignment } from '~api/modules/learning-content/domain/learning-content.model.js'
import { PathLockService } from '~api/modules/qualification-paths/application/path-lock.service.js'

import { OralAssignmentService } from './oral-assignment.service.js'

export const assignOralQuestion = Effect.fn('LearningContent.assignOralQuestion')(function* (
  pathId: QualificationPathId,
  question: OralQuestionAssignment,
) {
  const transaction = yield* Transaction
  const pathLockService = yield* PathLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const oralAssignmentService = yield* OralAssignmentService

      yield* pathLockService.lockExclusively(pathId)
      yield* oralAssignmentService.assignToLockedPath(pathId, question)
    }),
  )
})
