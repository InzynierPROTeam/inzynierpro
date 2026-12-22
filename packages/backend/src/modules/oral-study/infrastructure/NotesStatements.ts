import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  oralQuestionCategories,
  oralQuestions,
  oralRevisions,
  pathOralQuestions,
} from '~backend/database/tables/learning-content.js'
import { oralFavoriteQuestions, oralQuestionNotes } from '~backend/database/tables/oral-study.js'
import { cursorQuery } from '~backend/database/CursorPagination.js'

const notes = oralQuestionNotes.as('n')

const paths = pathOralQuestions.as('pq')

const questions = oralQuestions.as('q')

const revisions = oralRevisions.as('r')

const noteRevisions = oralRevisions.as('nr')

const categories = oralQuestionCategories.as('c')

const favorites = oralFavoriteQuestions.as('f')

const notedQuestion = Table.select({
  questionId: questions.id,
  isWithdrawn: Table.expression(Schema.Boolean)`${revisions.withdrawnAt} IS NOT NULL`,
  ...revisions.pick('body'),
  categoryId: categories.id,
  categoryName: categories.name,
})

const listedNote = Table.select({
  noteText: notes.body,
  noteUpdatedAt: notes.updatedAt,
  noteRefersToEarlierWording: Table.expression(
    Schema.Boolean,
  )`COALESCE(${noteRevisions.substantiveRevisionId} <> ${revisions.substantiveRevisionId}, false)`,
})

const QuestionNoteRow = Schema.Struct({
  isWithdrawn: Schema.Boolean,
  questionId: OralQuestionId,
  body: RichContent,
  categoryId: OralQuestionCategoryId,
  categoryName: Schema.NonEmptyString,
  isFavorite: Schema.Boolean,
  noteText: QuestionNoteText,
  noteUpdatedAt: DateTimeUtc,
  noteRefersToEarlierWording: Schema.Boolean,
})

const storedNote = Table.select({
  text: oralQuestionNotes.body,
  ...oralQuestionNotes.pick('updatedAt'),
  refersToEarlierWording: Table.expression(Schema.Boolean)`false`,
})

export const makeNoteStatements = (sql: SqlClient.SqlClient) => ({
  paginateNotes: cursorQuery(sql, {
    Request: Schema.Struct({
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Schema.Option(OralQuestionCategoryId),
    }),
    Result: QuestionNoteRow,
    key: Schema.Struct({ noteUpdatedAt: DateTimeUtc, questionId: OralQuestionId }),
    order: [
      ['noteUpdatedAt', notes.updatedAt, 'desc'],
      ['questionId', notes.questionId, 'desc'],
    ],
    rows: ({ userId, pathId, categoryId }, window) => sql`
      SELECT ${notedQuestion.columns},
        EXISTS (
          SELECT 1
          FROM ${favorites}
          WHERE ${favorites.userId} = ${userId}
            AND ${favorites.questionId} = ${questions.id}
        ) AS is_favorite,
        ${listedNote.columns}
      FROM ${notes}
      JOIN ${paths} ON ${paths.questionId} = ${notes.questionId}
        AND ${paths.qualificationPathId} = ${pathId}
      JOIN ${questions} ON ${questions.id} = ${notes.questionId}
      JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
        AND ${revisions.publishedAt} IS NOT NULL
      JOIN ${categories} ON ${categories.id} = ${paths.categoryId}
      LEFT JOIN ${noteRevisions} ON ${noteRevisions.id} = ${notes.oralRevisionId}
      WHERE ${sql.and([
        sql`${notes.userId} = ${userId}`,
        ...Option.match(categoryId, {
          onNone: () => [],
          onSome: id => [sql`${paths.categoryId} = ${id}`],
        }),
        window.after,
      ])}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
  save: SqlSchema.findOne({
    Request: Schema.Struct({
      userId: UserId,
      questionId: OralQuestionId,
      text: QuestionNoteText,
    }),
    Result: storedNote.Result,
    execute: ({ userId, questionId, text }) => sql`
      INSERT INTO ${oralQuestionNotes} (${Table.names(
        oralQuestionNotes.userId,
        oralQuestionNotes.questionId,
        oralQuestionNotes.oralRevisionId,
        oralQuestionNotes.body,
      )})
      SELECT ${userId}, ${questions.id}, ${questions.currentRevisionId}, ${text}
      FROM ${questions}
      WHERE ${questions.id} = ${questionId}
      ON CONFLICT (${Table.names(oralQuestionNotes.userId, oralQuestionNotes.questionId)}) DO UPDATE
      SET ${Table.assignExcluded(oralQuestionNotes.body, oralQuestionNotes.oralRevisionId)}
      RETURNING ${storedNote.columns}
    `,
  }),
  clear: SqlSchema.void({
    Request: Schema.Struct({ userId: UserId, questionId: OralQuestionId }),
    execute: ({ userId, questionId }) => sql`
      DELETE FROM ${oralQuestionNotes}
      WHERE ${oralQuestionNotes.userId} = ${userId}
        AND ${oralQuestionNotes.questionId} = ${questionId}
    `,
  }),
  deleteByUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${oralQuestionNotes}
      WHERE ${oralQuestionNotes.userId} = ${userId}
    `,
  }),
})
