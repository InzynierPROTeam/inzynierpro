import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  redactedSubmissionText,
} from '@inzpro/domain/modules/submissions/submission'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  appReports,
  questionReports,
  recalledQuestions,
  recalledQuestionSets,
  submissionRedactions,
} from '~backend/database/tables/submissions.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const referenceRow = <Type extends string, Id extends Schema.Constraint>(type: Type, id: Id) =>
  Schema.Struct({ type: Schema.Literal(type), id, createdAt: DateTimeUtc })

const SubmissionReferenceRow = Schema.Union([
  referenceRow(questionReportSubmission, QuestionReportId),
  referenceRow(recalledQuestionSetSubmission, RecalledQuestionSetId),
  referenceRow(appReportSubmission, AppReportId),
])

const authoredRow = <Type extends string, Id extends Schema.Constraint>(type: Type, id: Id) =>
  Schema.Struct({
    type: Schema.Literal(type),
    id,
    pathId: Schema.OptionFromNullOr(QualificationPathId),
  })

const AuthoredSubmissionRow = Schema.Union([
  authoredRow(questionReportSubmission, QuestionReportId),
  authoredRow(recalledQuestionSetSubmission, RecalledQuestionSetId),
  authoredRow(appReportSubmission, AppReportId),
])

export const makeSubmissionPageStatements = (sql: SqlClient.SqlClient) => ({
  paginate: cursorQuery(sql, {
    Request: Schema.Struct({ userId: UserId }),
    Result: SubmissionReferenceRow,
    key: Schema.Struct({ createdAt: DateTimeUtc, id: Uuid }),
    order: [
      ['createdAt', sql`created_at`, 'desc'],
      ['id', sql`id`, 'desc'],
    ],
    rows: ({ userId }, window) => sql`
      SELECT type, id, created_at
      FROM (
        SELECT ${questionReportSubmission}::text AS type, ${questionReports.id}, ${questionReports.createdAt}
        FROM ${questionReports}
        WHERE ${questionReports.userId} = ${userId}
        UNION ALL
        SELECT ${recalledQuestionSetSubmission}::text AS type, ${recalledQuestionSets.id}, ${recalledQuestionSets.createdAt}
        FROM ${recalledQuestionSets}
        WHERE ${recalledQuestionSets.userId} = ${userId}
        UNION ALL
        SELECT ${appReportSubmission}::text AS type, ${appReports.id}, ${appReports.createdAt}
        FROM ${appReports}
        WHERE ${appReports.userId} = ${userId}
      ) submissions
      WHERE ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
})

const redaction = Table.select(
  submissionRedactions.pick('id', 'sourceId', 'field', 'position', 'expiresAt'),
)

const redactionOriginal = Table.select(submissionRedactions.pick('original'))

const UnexpiredRedactions = Schema.Struct({ itemId: WorkItemId, now: DateTimeUtc })

export const makeSubmissionReadStatements = (sql: SqlClient.SqlClient) => ({
  findWithFreeText: SqlSchema.findAll({
    Request: UserId,
    Result: AuthoredSubmissionRow,
    execute: userId => sql`
      SELECT ${questionReportSubmission}::text AS type, ${questionReports.id}, ${questionReports.qualificationPathId} AS path_id
      FROM ${questionReports}
      WHERE ${questionReports.userId} = ${userId}
        AND ${questionReports.comment} <> ${redactedSubmissionText}
      UNION ALL
      SELECT ${recalledQuestionSetSubmission}::text AS type, ${recalledQuestionSets.id}, ${recalledQuestionSets.qualificationPathId} AS path_id
      FROM ${recalledQuestionSets}
      WHERE ${recalledQuestionSets.userId} = ${userId}
        AND EXISTS (
          SELECT 1
          FROM ${recalledQuestions}
          WHERE ${recalledQuestions.recalledQuestionSetId} = ${recalledQuestionSets.id}
            AND (
              ${recalledQuestions.text} <> ${redactedSubmissionText}
              OR ${recalledQuestions.note} <> ${redactedSubmissionText}
            )
        )
      UNION ALL
      SELECT ${appReportSubmission}::text AS type, ${appReports.id}, NULL::uuid AS path_id
      FROM ${appReports}
      WHERE ${appReports.userId} = ${userId}
        AND ${appReports.text} <> ${redactedSubmissionText}
    `,
  }),
  findRecalledQuestion: SqlSchema.findOneOption({
    Request: Schema.Struct({ setId: Uuid, position: Schema.Int }),
    Result: Schema.Struct({}),
    execute: ({ setId, position }) => sql`
      SELECT 1
      FROM ${recalledQuestions}
      WHERE ${recalledQuestions.recalledQuestionSetId} = ${setId}
        AND ${recalledQuestions.position} = ${position}
      LIMIT 1
    `,
  }),
  paginateRedactions: offsetQuery(sql, {
    Request: UnexpiredRedactions,
    Result: redaction.Result,
    sort: {
      columns: { expiresAt: submissionRedactions.expiresAt },
      defaultColumn: 'expiresAt',
      uniqueColumn: submissionRedactions.id,
    },
    rows: ({ itemId, now }) => sql`
      SELECT ${redaction.columns}
      FROM ${submissionRedactions}
      WHERE ${submissionRedactions.itemId} = ${itemId}
        AND ${submissionRedactions.expiresAt} > ${now}
    `,
  }),
  findOriginal: SqlSchema.findOneOption({
    Request: Schema.Struct({ id: Uuid, itemId: WorkItemId, now: DateTimeUtc }),
    Result: redactionOriginal.Result,
    execute: ({ id, itemId, now }) => sql`
      SELECT ${redactionOriginal.columns}
      FROM ${submissionRedactions}
      WHERE ${submissionRedactions.id} = ${id}
        AND ${submissionRedactions.itemId} = ${itemId}
        AND ${submissionRedactions.expiresAt} > ${now}
      LIMIT 1
    `,
  }),
})
