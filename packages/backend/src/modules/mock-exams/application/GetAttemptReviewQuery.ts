import { Effect, Option } from 'effect'
import { type CursorPageRequest, mapCursorPage } from '~backend/database/CursorPagination.js'
import { QuestionReferencesService } from '~backend/modules/learning-content/public.js'
import { WrittenQuestionAnnotations } from '~backend/modules/written-study/public.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { requireExamAccess } from './ExamAccess.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

export const execute = Effect.fn('GetAttemptReviewQuery.execute')(function* (
  key: AttemptKey,
  request: CursorPageRequest,
) {
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const writtenQuestionAnnotations = yield* WrittenQuestionAnnotations
  const questionReferencesService = yield* QuestionReferencesService

  yield* requireExamAccess(key.userId, key.pathId)

  const page = yield* mockExamAttemptReader.review(key, request)

  const annotations = yield* writtenQuestionAnnotations.of(
    key.userId,
    page.data.map(question => question.questionId),
  )

  const references = yield* questionReferencesService.writtenMany(
    key.pathId,
    page.data.map(question => question.questionRevisionId),
  )

  return mapCursorPage(page, question => {
    const annotation = Option.fromUndefinedOr(annotations.get(question.questionId))

    return {
      ...question,
      references: references.get(question.questionRevisionId) ?? [],
      isFavorite: Option.exists(annotation, ({ isFavorite }) => isFavorite),
      note: annotation.pipe(
        Option.flatMap(({ note }) => note),
        Option.map(({ questionRevisionId, ...note }) => ({
          ...note,
          refersToEarlierWording: questionRevisionId !== question.questionRevisionId,
        })),
      ),
    }
  })
})
