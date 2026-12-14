import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import type { NewOralQuestion } from '~api/modules/learning-content/domain/learning-content.model.js'
import { PathLockService } from '~api/modules/qualification-paths/application/path-lock.service.js'

import { ContentEditingService } from './content-editing.service.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { OralAssignmentService } from './oral-assignment.service.js'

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
