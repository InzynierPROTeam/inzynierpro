import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { toStudyReadError } from '~backend/modules/oral-study/application/Errors.js'
import type { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'

import { makeFavoriteStatements } from './FavoritesStatements.js'

type FavoritesReader = Pick<
  OralStudyReader['Service'],
  'favoriteQuestions' | 'favoriteQuestionCount' | 'favoriteCandidates'
>

export const oralFavoritesReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeFavoriteStatements(sql)

  return {
    favoriteQuestions: Effect.fn('OralStudyReader.favoriteQuestions')(function* (
      userId,
      pathId,
      categoryId,
      request,
    ) {
      const page = yield* statements.paginateFavorites({ userId, pathId, categoryId }, request)

      return mapCursorPage(page, row => ({
        questionId: row.questionId,
        body: row.body,
        category: { id: row.categoryId, name: row.categoryName },
        hasNote: row.hasNote,
      }))
    }, toStudyReadError),
    favoriteQuestionCount: Effect.fn('OralStudyReader.favoriteQuestionCount')(function* (
      userId,
      pathId,
      categoryId,
    ) {
      const { count } = yield* statements.countFavorites({ userId, pathId, categoryId })

      return count
    }, toStudyReadError),
    favoriteCandidates: Effect.fn('OralStudyReader.favoriteCandidates')(
      (userId, pathId, categoryId, limit) =>
        statements.findCandidates({ userId, pathId, categoryId, limit }),
      toStudyReadError,
    ),
  } satisfies FavoritesReader
})
