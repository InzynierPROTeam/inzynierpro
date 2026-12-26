import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathQuestions,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { referenceDocuments } from '~backend/database/tables/sources.js'
import {
  writtenFavoriteQuestions,
  writtenQuestionNotes,
} from '~backend/database/tables/written-study.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const notes = writtenQuestionNotes.as('n')

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('q')

const revisions = questionRevisions.as('r')

const noteRevisions = questionRevisions.as('nr')

const documents = referenceDocuments.as('d')

const favorites = writtenFavoriteQuestions.as('f')

const notedQuestion = Table.select({
  questionId: questions.id,
  isWithdrawn: Table.expression(Schema.Boolean)`${revisions.withdrawnAt} IS NOT NULL`,
  ...revisions.pick('body'),
  documentId: documents.id,
  documentAbbreviation: documents.abbreviation,
  documentTitle: documents.title,
})

const listedNote = Table.select({
  noteText: notes.body,
  noteUpdatedAt: notes.updatedAt,
  noteRefersToEarlierWording: Table.expression(
    Schema.Boolean,
  )`COALESCE(${noteRevisions.substantiveRevisionId} <> ${revisions.substantiveRevisionId}, false)`,
})

const annotation = Table.select({
  questionId: questions.id,
  isFavorite: Table.expression(Schema.Boolean)`${favorites.questionId} IS NOT NULL`,
  noteText: Table.nullable(notes.body),
  noteUpdatedAt: Table.nullable(notes.updatedAt),
  noteQuestionRevisionId: Table.nullable(notes.questionRevisionId),
})

const QuestionNoteRow = Schema.Struct({
  ...notedQuestion.Result.fields,
  isFavorite: Schema.Boolean,
  ...listedNote.Result.fields,
})

export const makeNotesReadStatements = (sql: SqlClient.SqlClient) => ({
  findAnnotations: SqlSchema.findAll({
    Request: Schema.Struct({
      userId: UserId,
      questionIds: Schema.NonEmptyArray(WrittenQuestionId),
    }),
    Result: annotation.Result,
    execute: ({ userId, questionIds }) => sql`
      SELECT ${annotation.columns}
      FROM ${questions}
      LEFT JOIN ${notes} ON ${notes.userId} = ${userId}
        AND ${notes.questionId} = ${questions.id}
      LEFT JOIN ${favorites} ON ${favorites.userId} = ${userId}
        AND ${favorites.questionId} = ${questions.id}
      WHERE ${questions.id} IN ${sql.in(questionIds)}
    `,
  }),
  paginateNotes: cursorQuery(sql, {
    Request: Schema.Struct({
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Schema.Option(ReferenceDocumentId),
    }),
    Result: QuestionNoteRow,
    key: Schema.Struct({ noteUpdatedAt: DateTimeUtc, questionId: WrittenQuestionId }),
    order: [
      ['noteUpdatedAt', notes.updatedAt, 'desc'],
      ['questionId', notes.questionId, 'desc'],
    ],
    rows: ({ userId, pathId, documentId }, window) => sql`
      SELECT ${notedQuestion.columns},
        EXISTS (
          SELECT 1
          FROM ${favorites}
          WHERE ${favorites.userId} = ${userId}
            AND ${favorites.questionId} = ${questions.id}
        ) AS is_favorite,
        ${listedNote.columns}
      FROM ${notes}
      JOIN ${paths} ON ${paths.qualificationPathId} = ${pathId}
        AND ${paths.questionId} = ${notes.questionId}
      JOIN ${questions} ON ${questions.id} = ${notes.questionId}
      JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
        AND ${revisions.publishedAt} IS NOT NULL
      JOIN ${documents} ON ${documents.id} = ${paths.documentId}
      LEFT JOIN ${noteRevisions} ON ${noteRevisions.id} = ${notes.questionRevisionId}
      WHERE ${sql.and([
        sql`${notes.userId} = ${userId}`,
        ...Option.match(documentId, {
          onNone: () => [],
          onSome: id => [sql`${paths.documentId} = ${id}`],
        }),
        window.after,
      ])}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
})
