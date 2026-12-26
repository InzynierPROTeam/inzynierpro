import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  writtenAnswerOptionStatistics,
  writtenQuestionStatistics,
} from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const excludedStatistics = writtenQuestionStatistics.as('excluded')

export const makeStatisticsWriteStatements = (sql: SqlClient.SqlClient) => ({
  addQuestionAnswers: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      writtenQuestionStatistics.insertSchema(
        'questionRevisionId',
        'mode',
        'assistance',
        'studyDay',
        'answerCount',
        'correctCount',
      ),
    ),
    execute: values => sql`
      INSERT INTO ${writtenQuestionStatistics} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        writtenQuestionStatistics.questionRevisionId,
        writtenQuestionStatistics.mode,
        writtenQuestionStatistics.assistance,
        writtenQuestionStatistics.studyDay,
      )}) DO UPDATE
      SET ${Table.names(writtenQuestionStatistics.answerCount)} = ${writtenQuestionStatistics.answerCount} + ${excludedStatistics.answerCount},
        ${Table.names(writtenQuestionStatistics.correctCount)} = ${writtenQuestionStatistics.correctCount} + ${excludedStatistics.correctCount}
    `,
  }),
  addOptionSelections: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      writtenAnswerOptionStatistics.insertSchema(
        'questionRevisionId',
        'questionAnswerId',
        'mode',
        'assistance',
        'studyDay',
        'selectionCount',
      ),
    ),
    execute: values => sql`
      INSERT INTO ${writtenAnswerOptionStatistics} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        writtenAnswerOptionStatistics.questionRevisionId,
        writtenAnswerOptionStatistics.mode,
        writtenAnswerOptionStatistics.assistance,
        writtenAnswerOptionStatistics.studyDay,
        writtenAnswerOptionStatistics.questionAnswerId,
      )}) DO UPDATE
      SET ${Table.names(writtenAnswerOptionStatistics.selectionCount)} = ${writtenAnswerOptionStatistics.selectionCount} + 1
    `,
  }),
})
