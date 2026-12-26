import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { writtenFavoriteQuestions } from '~backend/database/tables/written-study.js'

const Favorite = Schema.Struct({ userId: UserId, questionId: WrittenQuestionId })

export const makeFavoritesWriteStatements = (sql: SqlClient.SqlClient) => ({
  mark: SqlSchema.void({
    Request: writtenFavoriteQuestions.insertSchema('userId', 'questionId'),
    execute: values => sql`
        INSERT INTO ${writtenFavoriteQuestions} ${sql.insert(values)}
        ON CONFLICT DO NOTHING
      `,
  }),
  unmark: SqlSchema.void({
    Request: Favorite,
    execute: ({ userId, questionId }) => sql`
        DELETE FROM ${writtenFavoriteQuestions}
        WHERE ${writtenFavoriteQuestions.userId} = ${userId}
          AND ${writtenFavoriteQuestions.questionId} = ${questionId}
      `,
  }),
  deleteByUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
        DELETE FROM ${writtenFavoriteQuestions}
        WHERE ${writtenFavoriteQuestions.userId} = ${userId}
      `,
  }),
})
