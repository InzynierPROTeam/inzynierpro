import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Match, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  appReports,
  questionReports,
  recalledQuestions,
  recalledQuestionSets,
} from '~backend/database/tables/submissions.js'
import type { QuestionContentRevision } from '~backend/modules/learning-content/public.js'
import * as Table from '~backend/runtime/database/Table.js'

import type { AppReport } from '../../domain/AppReport.js'
import type { QuestionReport } from '../../domain/QuestionReport.js'
import type { RecalledQuestionSet } from '../../domain/RecalledQuestionSet.js'

export const questionReportRecord = Table.select({
  ...questionReports.pick(
    'id',
    'qualificationPathId',
    'kind',
    'comment',
    'location',
    'locationId',
    'clientVersion',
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

export const recalledQuestionSetRecord = Table.select(
  recalledQuestionSets.pick(
    'id',
    'qualificationPathId',
    'examSessionId',
    'districtChamberId',
    'examPart',
    'examDate',
    'status',
    'editorReply',
    'createdAt',
  ),
)

export const recalledQuestionRecord = Table.select(
  recalledQuestions.pick('recalledQuestionSetId', 'text', 'wordingCertainty', 'note'),
)

export const appReportRecord = Table.select(
  appReports.pick(
    'id',
    'category',
    'text',
    'pageUrl',
    'clientVersion',
    'status',
    'editorReply',
    'createdAt',
  ),
)

type QuestionReportRecord = typeof questionReportRecord.Result.Type

const targetOf = ({ targetKind, targetRevisionId }: QuestionReportRecord) =>
  Match.value(targetKind).pipe(
    Match.when(writtenQuestionRevision, (): QuestionContentRevision => ({
      kind: writtenQuestionRevision,
      revisionId: QuestionRevisionId.make(targetRevisionId),
    })),
    Match.when(oralQuestionRevision, (): QuestionContentRevision => ({
      kind: oralQuestionRevision,
      revisionId: OralRevisionId.make(targetRevisionId),
    })),
    Match.when(knowledgeCheckRevision, (): QuestionContentRevision => ({
      kind: knowledgeCheckRevision,
      revisionId: OralKnowledgeCheckRevisionId.make(targetRevisionId),
    })),
    Match.exhaustive,
  )

export const toQuestionReport = (record: QuestionReportRecord): QuestionReport => ({
  id: record.id,
  qualificationPathId: record.qualificationPathId,
  target: targetOf(record),
  kind: record.kind,
  comment: record.comment,
  location: record.location,
  status: record.status,
  editorReply: record.editorReply,
  createdAt: record.createdAt,
})

export const toAppReport = (record: typeof appReportRecord.Result.Type): AppReport => ({
  id: record.id,
  category: record.category,
  text: record.text,
  pageUrl: record.pageUrl,
  status: record.status,
  editorReply: record.editorReply,
  createdAt: record.createdAt,
})

export const toRecalledQuestionSet = (
  {
    examSessionId,
    districtChamberId,
    examPart,
    examDate,
    ...record
  }: typeof recalledQuestionSetRecord.Result.Type,
  items: ReadonlyArray<typeof recalledQuestionRecord.Result.Type>,
): RecalledQuestionSet => ({
  ...record,
  context: { examSessionId, districtChamberId, examPart, examDate },
  items: items.map(({ text, wordingCertainty, note }) => ({ text, wordingCertainty, note })),
})

export const makeSubmissionRecordStatements = (sql: SqlClient.SqlClient) => ({
  findQuestionReports: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: questionReportRecord.Result,
    execute: ids => sql`
      SELECT ${questionReportRecord.columns}
      FROM ${questionReports}
      WHERE ${questionReports.id} IN ${sql.in(ids)}
    `,
  }),
  findRecalledSets: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: recalledQuestionSetRecord.Result,
    execute: ids => sql`
      SELECT ${recalledQuestionSetRecord.columns}
      FROM ${recalledQuestionSets}
      WHERE ${recalledQuestionSets.id} IN ${sql.in(ids)}
    `,
  }),
  findRecalledQuestions: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: recalledQuestionRecord.Result,
    execute: ids => sql`
      SELECT ${recalledQuestionRecord.columns}
      FROM ${recalledQuestions}
      WHERE ${recalledQuestions.recalledQuestionSetId} IN ${sql.in(ids)}
      ORDER BY ${recalledQuestions.recalledQuestionSetId}, ${recalledQuestions.position}
    `,
  }),
  findAppReports: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: appReportRecord.Result,
    execute: ids => sql`
      SELECT ${appReportRecord.columns}
      FROM ${appReports}
      WHERE ${appReports.id} IN ${sql.in(ids)}
    `,
  }),
  findAppReportBySubmission: SqlSchema.findOneOption({
    Request: Schema.Struct({ userId: UserId, submissionId: Uuid }),
    Result: appReportRecord.Result,
    execute: ({ userId, submissionId }) => sql`
      SELECT ${appReportRecord.columns}
      FROM ${appReports}
      WHERE ${appReports.userId} = ${userId}
        AND ${appReports.submissionId} = ${submissionId}
      LIMIT 1
    `,
  }),
  findRecalledSetBySubmission: SqlSchema.findOneOption({
    Request: Schema.Struct({ userId: UserId, submissionId: Uuid }),
    Result: recalledQuestionSetRecord.Result,
    execute: ({ userId, submissionId }) => sql`
      SELECT ${recalledQuestionSetRecord.columns}
      FROM ${recalledQuestionSets}
      WHERE ${recalledQuestionSets.userId} = ${userId}
        AND ${recalledQuestionSets.submissionId} = ${submissionId}
      LIMIT 1
    `,
  }),
})
