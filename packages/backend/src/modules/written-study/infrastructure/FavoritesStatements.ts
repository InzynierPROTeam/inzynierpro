import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { referenceDocuments } from '~backend/database/tables/sources.js'
import {
  writtenFavoriteQuestions,
  writtenQuestionNotes,
} from '~backend/database/tables/written-study.js'

import { CandidateRow } from './MaterialStatements.js'

const favorites = writtenFavoriteQuestions.as('f')

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('q')

const revisions = questionRevisions.as('r')

const documents = referenceDocuments.as('d')

const answers = questionAnswers.as('a')

const notes = writtenQuestionNotes.as('n')

const favoriteQuestion = Table.select({
  questionId: questions.id,
  ...revisions.pick('body'),
  documentId: documents.id,
  documentAbbreviation: documents.abbreviation,
  documentTitle: documents.title,
})

const favoritedMoment = Table.select({ favoritedAt: favorites.createdAt })

const FavoriteQuestionRow = Schema.Struct({
  ...favoriteQuestion.Result.fields,
  hasNote: Schema.Boolean,
  ...favoritedMoment.Result.fields,
})

const favoriteCount = Table.select({
  favoriteQuestionCount: Table.expression(QuestionCount)`COUNT(*)::integer`,
})

const favoriteCandidate = Table.select({
  questionId: questions.id,
  questionRevisionId: revisions.id,
  favoritedAt: favorites.createdAt,
})

const Favorite = Schema.Struct({ userId: UserId, questionId: WrittenQuestionId })

const FavoriteScope = Schema.Struct({
  userId: UserId,
  pathId: QualificationPathId,
  documentId: Schema.Option(ReferenceDocumentId),
})

export const makeFavoriteStatements = (sql: SqlClient.SqlClient) => {
  const favoriteConditions = ({
    userId,
    documentId,
  }: typeof FavoriteScope.Encoded): Array<Statement.Fragment> => [
    sql`${favorites.userId} = ${userId}`,
    ...Option.match(documentId, {
      onNone: () => [],
      onSome: id => [sql`${paths.documentId} = ${id}`],
    }),
  ]

  const availableFavorites = (pathId: string) => sql`
    FROM ${favorites}
    JOIN ${paths} ON ${paths.qualificationPathId} = ${pathId}
      AND ${paths.questionId} = ${favorites.questionId}
    JOIN ${questions} ON ${questions.id} = ${favorites.questionId}
    JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
      AND ${revisions.publishedAt} IS NOT NULL
      AND ${revisions.withdrawnAt} IS NULL
  `

  const favoriteQuestions = (scope: typeof FavoriteScope.Encoded) => sql`
    ${availableFavorites(scope.pathId)}
    WHERE ${sql.and(favoriteConditions(scope))}
  `

  return {
    paginateFavorites: cursorQuery(sql, {
      Request: FavoriteScope,
      Result: FavoriteQuestionRow,
      key: Schema.Struct({ favoritedAt: DateTimeUtc, questionId: WrittenQuestionId }),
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
          ${favoritedMoment.columns}
        ${availableFavorites(scope.pathId)}
        JOIN ${documents} ON ${documents.id} = ${paths.documentId}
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
      Result: CandidateRow,
      execute: ({ limit, ...scope }) => sql`
        SELECT candidate.question_id, candidate.question_revision_id, ${answers.id} AS answer_id
        FROM (
          SELECT ${favoriteCandidate.columns}
          ${favoriteQuestions(scope)}
          ORDER BY ${favorites.createdAt} DESC, ${questions.id}
          LIMIT ${limit}
        ) candidate
        JOIN ${answers} ON ${answers.questionRevisionId} = candidate.question_revision_id
        ORDER BY candidate.favorited_at DESC, candidate.question_id, ${answers.createdAt}, ${answers.id}
      `,
    }),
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
  }
}
