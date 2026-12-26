import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { oralFavoriteQuestions } from '~backend/database/tables/oral-study.js'

const Favorite = Schema.Struct({ userId: UserId, questionId: OralQuestionId })

export const makeFavoritesWriteStatements = (sql: SqlClient.SqlClient) => ({
  mark: SqlSchema.void({
    Request: oralFavoriteQuestions.insertSchema('userId', 'questionId'),
    execute: values => sql`
      INSERT INTO ${oralFavoriteQuestions} ${sql.insert(values)}
      ON CONFLICT DO NOTHING
    `,
  }),
  unmark: SqlSchema.void({
    Request: Favorite,
    execute: ({ userId, questionId }) => sql`
      DELETE FROM ${oralFavoriteQuestions}
      WHERE ${oralFavoriteQuestions.userId} = ${userId}
        AND ${oralFavoriteQuestions.questionId} = ${questionId}
    `,
  }),
  deleteByUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${oralFavoriteQuestions}
      WHERE ${oralFavoriteQuestions.userId} = ${userId}
    `,
  }),
})
