import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Option } from 'effect'
import { type CursorPageRequest, mapCursorPage } from '~backend/database/CursorPagination.js'
import { QuestionReferencesService } from '~backend/modules/learning-content/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'
import { WrittenQuestionAnnotations } from '~backend/modules/written-study/public.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

type Input = AttemptKey & { readonly page: CursorPageRequest }

export const execute = Effect.fn('GetAttemptReviewQuery.execute')(function* ({
  page: request,
  ...key
}: Input) {
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const writtenQuestionAnnotations = yield* WrittenQuestionAnnotations
  const questionReferencesService = yield* QuestionReferencesService
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(key.userId, key.pathId, { part: writtenExamAccess })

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
