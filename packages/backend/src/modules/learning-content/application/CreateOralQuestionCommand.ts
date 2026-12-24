import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import type { NewOralQuestion } from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'

import { ContentEditingService } from './ContentEditingService.js'
import { LearningContentRepository } from './LearningContentRepository.js'
import { OralAssignmentService } from './OralAssignmentService.js'

export const createOralQuestion = Effect.fn('LearningContent.createOralQuestion')(function* (
  question: NewOralQuestion,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const qualificationPaths = yield* QualificationPaths

  return yield* transaction.run(
    Effect.gen(function* () {
      const contentEditingService = yield* ContentEditingService
      const oralAssignmentService = yield* OralAssignmentService

      yield* qualificationPaths.lockExclusive(question.qualificationPathId)
      yield* contentEditingService.requireStoredAssets(question.body)
      yield* contentEditingService.requireStoredAssets(question.answer)
      yield* learningContentRepository.createOralQuestion(question, initialRevision)
      yield* oralAssignmentService.assignToLockedPath(question.qualificationPathId, question)
    }),
  )
})
