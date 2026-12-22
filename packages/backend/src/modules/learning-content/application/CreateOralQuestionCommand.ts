import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import type { NewOralQuestion } from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { PathLockService } from '~backend/modules/qualification-paths/application/PathLockService.js'

import { ContentEditingService } from './ContentEditingService.js'
import { LearningContentRepository } from './LearningContentRepository.js'
import { OralAssignmentService } from './OralAssignmentService.js'

export const createOralQuestion = Effect.fn('LearningContent.createOralQuestion')(function* (
  question: NewOralQuestion,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const pathLockService = yield* PathLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const contentEditingService = yield* ContentEditingService
      const oralAssignmentService = yield* OralAssignmentService

      yield* pathLockService.lockExclusively(question.qualificationPathId)
      yield* contentEditingService.requireStoredAssets(question.body)
      yield* contentEditingService.requireStoredAssets(question.answer)
      yield* learningContentRepository.createOralQuestion(question, initialRevision)
      yield* oralAssignmentService.assignToLockedPath(question.qualificationPathId, question)
    }),
  )
})
