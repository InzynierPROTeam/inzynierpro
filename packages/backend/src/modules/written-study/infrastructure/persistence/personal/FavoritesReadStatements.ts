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
import {
  availableWrittenQuestions,
  questionAnswers,
  questionRevisions,
} from '~backend/database/tables/learning-content.js'
import { referenceDocuments } from '~backend/database/tables/sources.js'
import {
  writtenFavoriteQuestions,
  writtenQuestionNotes,
} from '~backend/database/tables/written-study.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { CandidateRow } from '../CandidateStatements.js'

const favorites = writtenFavoriteQuestions.as('f')

const available = availableWrittenQuestions.as('aq')

const revisions = questionRevisions.as('r')

const documents = referenceDocuments.as('d')

const answers = questionAnswers.as('a')

const notes = writtenQuestionNotes.as('n')

const favoriteQuestion = Table.select({
  questionId: available.questionId,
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
  questionId: available.questionId,
  questionRevisionId: available.revisionId,
  favoritedAt: favorites.createdAt,
})

const FavoriteScope = Schema.Struct({
  userId: UserId,
  pathId: QualificationPathId,
  documentId: Schema.Option(ReferenceDocumentId),
})

export const makeFavoritesReadStatements = (sql: SqlClient.SqlClient) => {
  const favoriteConditions = ({
    userId,
    documentId,
  }: typeof FavoriteScope.Encoded): Array<Statement.Fragment> => [
    sql`${favorites.userId} = ${userId}`,
    ...Option.match(documentId, {
      onNone: () => [],
      onSome: id => [sql`${available.documentId} = ${id}`],
    }),
  ]

  const availableFavorites = (userId: string, pathId: string) => sql`
    FROM ${favorites}
    JOIN ${available} ON ${available.qualificationPathId} = ${pathId}
      AND ${available.questionId} = ${favorites.questionId}
      AND ${available.documentId} IN (SELECT document_id FROM learner_scope_documents(${userId}, ${pathId}))
    JOIN ${revisions} ON ${revisions.id} = ${available.revisionId}
  `

  const favoriteQuestions = (scope: typeof FavoriteScope.Encoded) => sql`
    ${availableFavorites(scope.userId, scope.pathId)}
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
              AND ${notes.questionId} = ${available.questionId}
          ) AS has_note,
          ${favoritedMoment.columns}
        ${availableFavorites(scope.userId, scope.pathId)}
        JOIN ${documents} ON ${documents.id} = ${available.documentId}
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
          ORDER BY ${favorites.createdAt} DESC, ${available.questionId}
          LIMIT ${limit}
        ) candidate
        JOIN ${answers} ON ${answers.questionRevisionId} = candidate.question_revision_id
        ORDER BY candidate.favorited_at DESC, candidate.question_id, ${answers.createdAt}, ${answers.id}
      `,
    }),
  }
}
