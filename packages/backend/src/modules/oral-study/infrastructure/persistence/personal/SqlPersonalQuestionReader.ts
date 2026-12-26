import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PersonalQuestionReader } from '../../../application/ports/PersonalQuestionReader.js'
import { makeFavoritesReadStatements } from './FavoritesReadStatements.js'
import { makeNotesReadStatements } from './NotesReadStatements.js'

export const layer = Layer.effect(
  PersonalQuestionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const favorites = makeFavoritesReadStatements(sql)
    const notes = makeNotesReadStatements(sql)

    return PersonalQuestionReader.of({
      favoriteCount: Effect.fn('OralStudy.SqlPersonalQuestionReader.favoriteCount')(function* (
        userId,
        pathId,
        categoryId,
      ) {
        const { count } = yield* favorites.countFavorites({ userId, pathId, categoryId })

        return count
      }, InfrastructureError.wrap('PersonalQuestionReader')),
      favoriteCandidates: Effect.fn('OralStudy.SqlPersonalQuestionReader.favoriteCandidates')(
        (userId, pathId, categoryId, limit) =>
          favorites.findCandidates({ userId, pathId, categoryId, limit }),
        InfrastructureError.wrap('PersonalQuestionReader'),
      ),
      favorites: Effect.fn('OralStudy.SqlPersonalQuestionReader.favorites')(function* (
        userId,
        pathId,
        categoryId,
        request,
      ) {
        const page = yield* favorites.paginateFavorites({ userId, pathId, categoryId }, request)

        return mapCursorPage(page, row => ({
          questionId: row.questionId,
          body: row.body,
          category: { id: row.categoryId, name: row.categoryName },
          hasNote: row.hasNote,
        }))
      }, InfrastructureError.wrap('PersonalQuestionReader')),
      notes: Effect.fn('OralStudy.SqlPersonalQuestionReader.notes')(function* (
        userId,
        pathId,
        categoryId,
        request,
      ) {
        const page = yield* notes.paginateNotes({ userId, pathId, categoryId }, request)

        return mapCursorPage(page, row => ({
          questionId: row.questionId,
          isWithdrawn: row.isWithdrawn,
          body: row.body,
          category: { id: row.categoryId, name: row.categoryName },
          isFavorite: row.isFavorite,
          note: {
            text: row.noteText,
            updatedAt: row.noteUpdatedAt,
            refersToEarlierWording: row.noteRefersToEarlierWording,
          },
        }))
      }, InfrastructureError.wrap('PersonalQuestionReader')),
    })
  }),
)
