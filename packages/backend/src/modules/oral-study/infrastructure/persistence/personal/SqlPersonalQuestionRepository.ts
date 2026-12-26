import { Effect, Layer, Predicate } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PersonalQuestionRepository } from '../../../application/ports/PersonalQuestionRepository.js'
import { makeFavoritesWriteStatements } from './FavoritesWriteStatements.js'
import { makeNotesWriteStatements } from './NotesWriteStatements.js'

export const layer = Layer.effect(
  PersonalQuestionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const favorites = makeFavoritesWriteStatements(sql)
    const notes = makeNotesWriteStatements(sql)

    return PersonalQuestionRepository.of({
      markFavorite: Effect.fn('OralStudy.SqlPersonalQuestionRepository.markFavorite')(
        (userId, questionId) => favorites.mark({ userId, questionId }),
        InfrastructureError.wrap('PersonalQuestionRepository'),
      ),
      unmarkFavorite: Effect.fn('OralStudy.SqlPersonalQuestionRepository.unmarkFavorite')(
        (userId, questionId) => favorites.unmark({ userId, questionId }),
        InfrastructureError.wrap('PersonalQuestionRepository'),
      ),
      saveNote: Effect.fn('OralStudy.SqlPersonalQuestionRepository.saveNote')(
        (userId, questionId, text) => notes.save({ userId, questionId, text }),
        Effect.mapError(
          error =>
            new InfrastructureError({
              service: 'PersonalQuestionRepository',
              cause: Predicate.isTagged(error, 'SqlError') ? error.reason._tag : error._tag,
            }),
        ),
      ),
      clearNote: Effect.fn('OralStudy.SqlPersonalQuestionRepository.clearNote')(
        (userId, questionId) => notes.clear({ userId, questionId }),
        InfrastructureError.wrap('PersonalQuestionRepository'),
      ),
      deleteAccount: Effect.fn('OralStudy.SqlPersonalQuestionRepository.deleteAccount')(function* (
        userId,
      ) {
        yield* notes.deleteByUser(userId)
        yield* favorites.deleteByUser(userId)
      }, InfrastructureError.wrap('PersonalQuestionRepository')),
    })
  }),
)
