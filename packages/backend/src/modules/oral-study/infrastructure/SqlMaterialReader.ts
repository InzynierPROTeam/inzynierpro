import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import type { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import type {
  OralCategoryQuestion,
  OralCategoryQuestionPool,
} from '~backend/modules/oral-study/domain/OralCategoryModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type CategoryQuestionRow,
  makeMaterialStatements,
  type OralCategoryRow,
} from './MaterialStatements.js'

type MaterialReader = Pick<
  OralStudyReader['Service'],
  | 'isPathQuestion'
  | 'learningRound'
  | 'categories'
  | 'categoryQuestions'
  | 'category'
  | 'nextCategory'
  | 'sessionCandidates'
>

const toCategoryPool = ({
  position: _position,
  ...pool
}: typeof OralCategoryRow.Type): OralCategoryQuestionPool => pool

const toCategoryQuestion = ({
  position: _position,
  ...question
}: typeof CategoryQuestionRow.Type): OralCategoryQuestion => question

export const oralMaterialReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeMaterialStatements(sql)

  return {
    isPathQuestion: Effect.fn('OralStudyReader.isPathQuestion')(function* (pathId, questionId) {
      const { present } = yield* statements.findPathPresence({ pathId, questionId })

      return present
    }, InfrastructureError.wrap('OralStudyReader')),
    learningRound: Effect.fn('OralStudyReader.learningRound')(
      (userId, pathId) => statements.findLearningRound({ userId, pathId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    categories: Effect.fn('OralStudyReader.categories')(function* (userId, pathId, round, req) {
      const page = yield* statements.paginateCategories(
        { userId, pathId, round, reportedIn: Option.none() },
        req,
      )

      return mapCursorPage(page, toCategoryPool)
    }, InfrastructureError.wrap('OralStudyReader')),
    categoryQuestions: Effect.fn('OralStudyReader.categoryQuestions')(function* (
      userId,
      pathId,
      categoryId,
      req,
    ) {
      const page = yield* statements.paginateCategoryQuestions({ userId, pathId, categoryId }, req)

      return mapCursorPage(page, toCategoryQuestion)
    }, InfrastructureError.wrap('OralStudyReader')),
    category: Effect.fn('OralStudyReader.category')(function* (
      userId,
      pathId,
      round,
      categoryId,
      reportedIn,
    ) {
      const found = yield* statements.findCategory({
        userId,
        pathId,
        round,
        categoryId,
        reportedIn,
      })

      return Option.map(found, toCategoryPool)
    }, InfrastructureError.wrap('OralStudyReader')),
    nextCategory: Effect.fn('OralStudyReader.nextCategory')(function* (
      userId,
      pathId,
      continuation,
      reportedIn,
    ) {
      const found = yield* statements.findNextCategory({
        userId,
        pathId,
        ...continuation,
        reportedIn,
      })

      return Option.map(found, toCategoryPool)
    }, InfrastructureError.wrap('OralStudyReader')),
    sessionCandidates: Effect.fn('OralStudyReader.sessionCandidates')(
      (userId, pathId, round, categoryId, limit, reportedIn) =>
        statements.findSessionCandidates({
          userId,
          pathId,
          round,
          categoryId,
          limit,
          reportedIn,
        }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
  } satisfies MaterialReader
})
