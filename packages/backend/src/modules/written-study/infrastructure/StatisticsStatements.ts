import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  writtenAnswerOptionStatistics,
  writtenQuestionStatistics,
} from '~backend/database/tables/written-study.js'

const questionStatistic = Table.select(
  writtenQuestionStatistics.pick('mode', 'assistance', 'studyDay', 'answerCount', 'correctCount'),
)

const answerOptionStatistic = Table.select({
  answerId: writtenAnswerOptionStatistics.questionAnswerId,
  ...writtenAnswerOptionStatistics.pick('mode', 'assistance', 'studyDay', 'selectionCount'),
})

const excludedStatistics = writtenQuestionStatistics.as('excluded')

export const makeStatisticsStatements = (sql: SqlClient.SqlClient) => ({
  findQuestionStatistics: SqlSchema.findAll({
    Request: QuestionRevisionId,
    Result: questionStatistic.Result,
    execute: questionRevisionId => sql`
      SELECT ${questionStatistic.columns}
      FROM ${writtenQuestionStatistics}
      WHERE ${writtenQuestionStatistics.questionRevisionId} = ${questionRevisionId}
      ORDER BY ${writtenQuestionStatistics.studyDay}, ${writtenQuestionStatistics.mode}, ${writtenQuestionStatistics.assistance}
    `,
  }),
  findAnswerOptionStatistics: SqlSchema.findAll({
    Request: QuestionRevisionId,
    Result: answerOptionStatistic.Result,
    execute: questionRevisionId => sql`
      SELECT ${answerOptionStatistic.columns}
      FROM ${writtenAnswerOptionStatistics}
      WHERE ${writtenAnswerOptionStatistics.questionRevisionId} = ${questionRevisionId}
      ORDER BY ${writtenAnswerOptionStatistics.studyDay}, ${writtenAnswerOptionStatistics.mode}, ${writtenAnswerOptionStatistics.assistance}, ${writtenAnswerOptionStatistics.questionAnswerId}
    `,
  }),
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
