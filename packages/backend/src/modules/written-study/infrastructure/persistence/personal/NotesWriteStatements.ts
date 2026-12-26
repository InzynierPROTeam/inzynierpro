import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { writtenQuestions } from '~backend/database/tables/learning-content.js'
import { writtenQuestionNotes } from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const questions = writtenQuestions.as('q')

const excludedNotes = writtenQuestionNotes.as('excluded')

const storedNote = Table.select({
  text: writtenQuestionNotes.body,
  ...writtenQuestionNotes.pick('updatedAt'),
  refersToEarlierWording: Table.expression(Schema.Boolean)`false`,
})

export const makeNotesWriteStatements = (sql: SqlClient.SqlClient) => ({
  save: SqlSchema.findOne({
    Request: Schema.Struct({
      userId: UserId,
      questionId: WrittenQuestionId,
      text: QuestionNoteText,
    }),
    Result: storedNote.Result,
    execute: ({ userId, questionId, text }) => sql`
      INSERT INTO ${writtenQuestionNotes} (${Table.names(
        writtenQuestionNotes.userId,
        writtenQuestionNotes.questionId,
        writtenQuestionNotes.questionRevisionId,
        writtenQuestionNotes.body,
      )})
      SELECT ${userId}, ${questions.id}, ${questions.currentRevisionId}, ${text}
      FROM ${questions}
      WHERE ${questions.id} = ${questionId}
      ON CONFLICT (${Table.names(writtenQuestionNotes.userId, writtenQuestionNotes.questionId)}) DO UPDATE
      SET ${Table.names(writtenQuestionNotes.body)} = ${excludedNotes.body},
        ${Table.names(writtenQuestionNotes.questionRevisionId)} = ${excludedNotes.questionRevisionId}
      RETURNING ${storedNote.columns}
    `,
  }),
  clear: SqlSchema.void({
    Request: Schema.Struct({ userId: UserId, questionId: WrittenQuestionId }),
    execute: ({ userId, questionId }) => sql`
      DELETE FROM ${writtenQuestionNotes}
      WHERE ${writtenQuestionNotes.userId} = ${userId}
        AND ${writtenQuestionNotes.questionId} = ${questionId}
    `,
  }),
  deleteByUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${writtenQuestionNotes}
      WHERE ${writtenQuestionNotes.userId} = ${userId}
    `,
  }),
})
