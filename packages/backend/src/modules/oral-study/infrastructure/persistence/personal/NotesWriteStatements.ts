import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { oralQuestions } from '~backend/database/tables/learning-content.js'
import { oralQuestionNotes } from '~backend/database/tables/oral-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const questions = oralQuestions.as('q')

const storedNote = Table.select({
  text: oralQuestionNotes.body,
  ...oralQuestionNotes.pick('updatedAt'),
  refersToEarlierWording: Table.expression(Schema.Boolean)`false`,
})

export const makeNotesWriteStatements = (sql: SqlClient.SqlClient) => ({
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
