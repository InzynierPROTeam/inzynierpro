import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  writtenAnswerOptionStatistics,
  writtenQuestionStatistics,
} from '~backend/database/tables/written-study.js'
import { LearningMode } from '~backend/modules/learning/domain/ReviewStateModel.js'
import { AssistanceLevel } from '~backend/modules/written-study/domain/ReviewStateModel.js'

const questionStatistic = Table.select(
  writtenQuestionStatistics.pick('mode', 'assistance', 'studyDay', 'answerCount', 'correctCount'),
)

const answerOptionStatistic = Table.select({
  answerId: writtenAnswerOptionStatistics.questionAnswerId,
  ...writtenAnswerOptionStatistics.pick('mode', 'assistance', 'studyDay', 'selectionCount'),
})

const excludedStatistics = writtenQuestionStatistics.as('excluded')

const StatisticDay = Schema.Struct({
  questionRevisionId: QuestionRevisionId,
  mode: LearningMode,
  assistance: AssistanceLevel,
  studyDay: DateTimeUtc,
})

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
  addQuestionAnswer: SqlSchema.void({
    Request: Schema.Struct({ ...StatisticDay.fields, correctCount: Schema.Int }),
    execute: ({ questionRevisionId, mode, assistance, studyDay, correctCount }) => sql`
      INSERT INTO ${writtenQuestionStatistics} (${Table.names(
        writtenQuestionStatistics.questionRevisionId,
        writtenQuestionStatistics.mode,
        writtenQuestionStatistics.assistance,
        writtenQuestionStatistics.studyDay,
        writtenQuestionStatistics.answerCount,
        writtenQuestionStatistics.correctCount,
      )})
      VALUES (${questionRevisionId}, ${mode}, ${assistance}, ${studyDay}, 1, ${correctCount})
      ON CONFLICT (${Table.names(
        writtenQuestionStatistics.questionRevisionId,
        writtenQuestionStatistics.mode,
        writtenQuestionStatistics.assistance,
        writtenQuestionStatistics.studyDay,
      )}) DO UPDATE
      SET ${Table.names(writtenQuestionStatistics.answerCount)} = ${writtenQuestionStatistics.answerCount} + 1,
        ${Table.names(writtenQuestionStatistics.correctCount)} = ${writtenQuestionStatistics.correctCount} + ${excludedStatistics.correctCount}
    `,
  }),
  addOptionSelection: SqlSchema.void({
    Request: Schema.Struct({ ...StatisticDay.fields, answerId: QuestionAnswerId }),
    execute: ({ questionRevisionId, answerId, mode, assistance, studyDay }) => sql`
      INSERT INTO ${writtenAnswerOptionStatistics} (${Table.names(
        writtenAnswerOptionStatistics.questionRevisionId,
        writtenAnswerOptionStatistics.questionAnswerId,
        writtenAnswerOptionStatistics.mode,
        writtenAnswerOptionStatistics.assistance,
        writtenAnswerOptionStatistics.studyDay,
        writtenAnswerOptionStatistics.selectionCount,
      )})
      VALUES (${questionRevisionId}, ${answerId}, ${mode}, ${assistance}, ${studyDay}, 1)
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
