import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PersonalQuestionReader } from '../../../application/ports/PersonalQuestionReader.js'
import { toCandidates } from '../CandidateStatements.js'
import { makeFavoritesReadStatements } from './FavoritesReadStatements.js'
import { makeNotesReadStatements } from './NotesReadStatements.js'

export const layer = Layer.effect(
  PersonalQuestionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const favorites = makeFavoritesReadStatements(sql)
    const notes = makeNotesReadStatements(sql)

    return PersonalQuestionReader.of({
      favoriteCount: Effect.fn('WrittenStudy.SqlPersonalQuestionReader.favoriteCount')(function* (
        userId,
        pathId,
        documentId,
      ) {
        const { favoriteQuestionCount } = yield* favorites.countFavorites({
          userId,
          pathId,
          documentId,
        })

        return favoriteQuestionCount
      }, InfrastructureError.wrap('PersonalQuestionReader')),
      favoriteCandidates: Effect.fn('WrittenStudy.SqlPersonalQuestionReader.favoriteCandidates')(
        function* (userId, pathId, documentId, limit) {
          return toCandidates(
            yield* favorites.findCandidates({ userId, pathId, documentId, limit }),
          )
        },
        InfrastructureError.wrap('PersonalQuestionReader'),
      ),
      favorites: Effect.fn('WrittenStudy.SqlPersonalQuestionReader.favorites')(function* (
        userId,
        pathId,
        documentId,
        request,
      ) {
        const page = yield* favorites.paginateFavorites({ userId, pathId, documentId }, request)

        return mapCursorPage(page, row => ({
          questionId: row.questionId,
          body: row.body,
          document: {
            id: row.documentId,
            abbreviation: row.documentAbbreviation,
            title: row.documentTitle,
          },
          hasNote: row.hasNote,
        }))
      }, InfrastructureError.wrap('PersonalQuestionReader')),
      notes: Effect.fn('WrittenStudy.SqlPersonalQuestionReader.notes')(function* (
        userId,
        pathId,
        documentId,
        request,
      ) {
        const page = yield* notes.paginateNotes({ userId, pathId, documentId }, request)

        return mapCursorPage(page, row => ({
          questionId: row.questionId,
          isWithdrawn: row.isWithdrawn,
          body: row.body,
          document: {
            id: row.documentId,
            abbreviation: row.documentAbbreviation,
            title: row.documentTitle,
          },
          isFavorite: row.isFavorite,
          note: {
            text: row.noteText,
            updatedAt: row.noteUpdatedAt,
            refersToEarlierWording: row.noteRefersToEarlierWording,
          },
        }))
      }, InfrastructureError.wrap('PersonalQuestionReader')),
      annotations: Effect.fn('WrittenStudy.SqlPersonalQuestionReader.annotations')(function* (
        userId,
        questionIds,
      ) {
        const rows = yield* notes.findAnnotations({ userId, questionIds })

        return new Map(
          rows.map(row => [
            row.questionId,
            {
              isFavorite: row.isFavorite,
              note: Option.all({
                text: Option.fromNullOr(row.noteText),
                updatedAt: Option.fromNullOr(row.noteUpdatedAt),
                questionRevisionId: Option.fromNullOr(row.noteQuestionRevisionId),
              }),
            },
          ]),
        )
      }, InfrastructureError.wrap('PersonalQuestionReader')),
    })
  }),
)
