import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import { requireStoredImages } from '../application/DraftContent.js'
import { LearningContentRepository } from './LearningContentFixtureWrites.js'
import type { NewOralQuestion, OralQuestionAssignment } from './LearningContentModel.js'

const assignToLockedPath = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  question: OralQuestionAssignment,
) {
  const learningContentRepository = yield* LearningContentRepository

  if (!(yield* learningContentRepository.hasOralCategory(pathId, question.categoryId))) {
    const position = yield* learningContentRepository.nextOralCategoryPosition(pathId)
    yield* learningContentRepository.attachOralCategory(pathId, question.categoryId, position)
  }

  yield* learningContentRepository.assignOralQuestion(pathId, question)
})

export const assignOralQuestion = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  question: OralQuestionAssignment,
) {
  const transaction = yield* Transaction
  const qualificationPaths = yield* QualificationPaths

  return yield* transaction.run(
    qualificationPaths
      .lockExclusive(pathId)
      .pipe(Effect.andThen(assignToLockedPath(pathId, question))),
  )
})

export const createOralQuestion = Effect.fnUntraced(function* (question: NewOralQuestion) {
  const transaction = yield* Transaction
  const qualificationPaths = yield* QualificationPaths
  const learningContentRepository = yield* LearningContentRepository
  const storedFiles = yield* StoredFiles

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* qualificationPaths.lockExclusive(question.qualificationPathId)
      yield* requireStoredImages(storedFiles, [question.body, question.answer])
      yield* learningContentRepository.createOralQuestion(question, initialRevision)
      yield* assignToLockedPath(question.qualificationPathId, question)
    }),
  )
})
