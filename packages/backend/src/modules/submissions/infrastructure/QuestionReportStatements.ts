import { Uuid } from '@inzpro/domain/common/id'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { questionReports } from '~backend/database/tables/submissions.js'

export const questionReportRecord = Table.select({
  ...questionReports.pick(
    'id',
    'qualificationPathId',
    'kind',
    'comment',
    'location',
    'status',
    'editorReply',
    'createdAt',
  ),
  targetRevisionId: Table.expression(Uuid)`${questionReports.targetRevisionId}`,
  targetKind: Table.expression(QuestionContentRevisionKind)`CASE
    WHEN ${questionReports.questionRevisionId} IS NOT NULL THEN ${writtenQuestionRevision}
    WHEN ${questionReports.oralRevisionId} IS NOT NULL THEN ${oralQuestionRevision}
    ELSE ${knowledgeCheckRevision}
  END`,
})

const insertedReport = Table.select(questionReports.pick('id'))

export const makeQuestionReportStatements = (sql: SqlClient.SqlClient) => ({
  findByIds: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: questionReportRecord.Result,
    execute: ids => sql`
      SELECT ${questionReportRecord.columns}
      FROM ${questionReports}
      WHERE ${questionReports.id} IN ${sql.in(ids)}
    `,
  }),
  add: SqlSchema.findOneOption({
    Request: questionReports.insertSchema(
      'userId',
      'qualificationPathId',
      'questionRevisionId',
      'oralRevisionId',
      'knowledgeCheckRevisionId',
      'kind',
      'comment',
      'location',
      'locationId',
      'clientVersion',
      'status',
      'createdAt',
    ),
    Result: insertedReport.Result,
    execute: values => sql`
      INSERT INTO ${questionReports} ${sql.insert(values)}
      ON CONFLICT (${Table.names(questionReports.userId, questionReports.targetRevisionId, questionReports.kind)})
        WHERE ${Table.names(questionReports.status)} IN ('received', 'in_review')
      DO NOTHING
      RETURNING ${insertedReport.columns}
    `,
  }),
})
