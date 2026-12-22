import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  oralQuestionCategories,
  oralQuestions,
  oralRevisions,
  pathOralCategories,
  pathOralQuestions,
} from '~backend/database/tables/learning-content.js'
import { oralFavoriteQuestions, oralQuestionNotes } from '~backend/database/tables/oral-study.js'
import { cursorQuery } from '~backend/database/CursorPagination.js'

const favorites = oralFavoriteQuestions.as('f')

const paths = pathOralQuestions.as('pq')

const pathCategories = pathOralCategories.as('pc')

const questions = oralQuestions.as('q')

const revisions = oralRevisions.as('r')

const categories = oralQuestionCategories.as('c')

const notes = oralQuestionNotes.as('n')

const favoriteQuestion = Table.select({
  questionId: questions.id,
  ...revisions.pick('body'),
  categoryId: categories.id,
  categoryName: categories.name,
})

const FavoriteQuestionRow = Schema.Struct({
  questionId: OralQuestionId,
  body: RichContent,
  categoryId: OralQuestionCategoryId,
  categoryName: Schema.NonEmptyString,
  hasNote: Schema.Boolean,
  favoritedAt: DateTimeUtc,
})

const favoriteCount = Table.select({
  count: Table.expression(QuestionCount)`COUNT(*)::integer`,
})

const favoriteCandidate = Table.select({
  questionId: questions.id,
  oralRevisionId: revisions.id,
})

const Favorite = Schema.Struct({ userId: UserId, questionId: OralQuestionId })

const FavoriteScope = Schema.Struct({
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Schema.Option(OralQuestionCategoryId),
})

export const makeFavoriteStatements = (sql: SqlClient.SqlClient) => {
  const favoriteConditions = ({
    userId,
    categoryId,
  }: typeof FavoriteScope.Encoded): Array<Statement.Fragment> => [
    sql`${favorites.userId} = ${userId}`,
    ...Option.match(categoryId, {
      onNone: () => [],
      onSome: id => [sql`${paths.categoryId} = ${id}`],
    }),
  ]

  const favoriteQuestions = (scope: typeof FavoriteScope.Encoded) => sql`
    FROM ${favorites}
    JOIN ${paths} ON ${paths.questionId} = ${favorites.questionId}
      AND ${paths.qualificationPathId} = ${scope.pathId}
    JOIN ${pathCategories} ON ${pathCategories.qualificationPathId} = ${paths.qualificationPathId}
      AND ${pathCategories.categoryId} = ${paths.categoryId}
    JOIN ${questions} ON ${questions.id} = ${favorites.questionId}
    JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
      AND ${revisions.publishedAt} IS NOT NULL
      AND ${revisions.withdrawnAt} IS NULL
    WHERE ${sql.and(favoriteConditions(scope))}
  `

  return {
    paginateFavorites: cursorQuery(sql, {
      Request: FavoriteScope,
      Result: FavoriteQuestionRow,
      key: Schema.Struct({ favoritedAt: DateTimeUtc, questionId: OralQuestionId }),
      order: [
        ['favoritedAt', favorites.createdAt, 'desc'],
        ['questionId', favorites.questionId, 'desc'],
      ],
      rows: (scope, window) => sql`
        SELECT ${favoriteQuestion.columns},
          EXISTS (
            SELECT 1
            FROM ${notes}
            WHERE ${notes.userId} = ${scope.userId}
              AND ${notes.questionId} = ${questions.id}
          ) AS has_note,
          ${favorites.createdAt} AS favorited_at
        FROM ${favorites}
        JOIN ${paths} ON ${paths.questionId} = ${favorites.questionId}
          AND ${paths.qualificationPathId} = ${scope.pathId}
        JOIN ${questions} ON ${questions.id} = ${favorites.questionId}
        JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
          AND ${revisions.publishedAt} IS NOT NULL
          AND ${revisions.withdrawnAt} IS NULL
        JOIN ${categories} ON ${categories.id} = ${paths.categoryId}
        WHERE ${sql.and([...favoriteConditions(scope), window.after])}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    countFavorites: SqlSchema.findOne({
      Request: FavoriteScope,
      Result: favoriteCount.Result,
      execute: scope => sql`
        SELECT ${favoriteCount.columns}
        ${favoriteQuestions(scope)}
      `,
    }),
    findCandidates: SqlSchema.findAll({
      Request: Schema.Struct({ ...FavoriteScope.fields, limit: QuestionCount }),
      Result: favoriteCandidate.Result,
      execute: ({ limit, ...scope }) => sql`
        SELECT ${favoriteCandidate.columns}
        ${favoriteQuestions(scope)}
        ORDER BY ${pathCategories.position}, ${questions.categoryPosition}, ${questions.id}
        LIMIT ${limit}
      `,
    }),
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
  }
}
