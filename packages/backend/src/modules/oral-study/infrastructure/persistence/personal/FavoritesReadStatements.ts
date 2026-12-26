import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import {
  availableOralQuestions,
  oralQuestionCategories,
  oralRevisions,
  pathOralCategories,
} from '~backend/database/tables/learning-content.js'
import { oralFavoriteQuestions, oralQuestionNotes } from '~backend/database/tables/oral-study.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const favorites = oralFavoriteQuestions.as('f')

const available = availableOralQuestions.as('aq')

const pathCategories = pathOralCategories.as('pc')

const revisions = oralRevisions.as('r')

const categories = oralQuestionCategories.as('c')

const notes = oralQuestionNotes.as('n')

const favoriteQuestion = Table.select({
  questionId: available.questionId,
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
  questionId: available.questionId,
  oralRevisionId: available.revisionId,
})

const FavoriteScope = Schema.Struct({
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Schema.Option(OralQuestionCategoryId),
})

export const makeFavoritesReadStatements = (sql: SqlClient.SqlClient) => {
  const favoriteConditions = ({
    userId,
    categoryId,
  }: typeof FavoriteScope.Encoded): Array<Statement.Fragment> => [
    sql`${favorites.userId} = ${userId}`,
    ...Option.match(categoryId, {
      onNone: () => [],
      onSome: id => [sql`${available.categoryId} = ${id}`],
    }),
  ]

  const favoriteQuestions = (scope: typeof FavoriteScope.Encoded) => sql`
    FROM ${favorites}
    JOIN ${available} ON ${available.questionId} = ${favorites.questionId}
      AND ${available.qualificationPathId} = ${scope.pathId}
    JOIN ${pathCategories} ON ${pathCategories.qualificationPathId} = ${available.qualificationPathId}
      AND ${pathCategories.categoryId} = ${available.categoryId}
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
              AND ${notes.questionId} = ${available.questionId}
          ) AS has_note,
          ${favorites.createdAt} AS favorited_at
        FROM ${favorites}
        JOIN ${available} ON ${available.questionId} = ${favorites.questionId}
          AND ${available.qualificationPathId} = ${scope.pathId}
        JOIN ${revisions} ON ${revisions.id} = ${available.revisionId}
        JOIN ${categories} ON ${categories.id} = ${available.categoryId}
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
        ORDER BY ${favorites.createdAt} DESC, ${available.questionId}
        LIMIT ${limit}
      `,
    }),
  }
}
