import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  EditorReply,
  inReviewSubmission,
  receivedSubmission,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  appReports,
  questionReports,
  recalledQuestions,
  recalledQuestionSets,
} from '~backend/database/tables/submissions.js'
import * as Table from '~backend/runtime/database/Table.js'

const insertedReport = Table.select(questionReports.pick('id'))

const insertedSet = Table.select(recalledQuestionSets.pick('id'))

const insertedAppReport = Table.select(appReports.pick('id'))

const otherReports = questionReports.as('other')

const openStatuses = [receivedSubmission, inReviewSubmission]

const beforeQueryAndFragment = '^[^?#]*'

const schemeAndHost = '^https?:/*[^/?#]*'

const hexadecimal = 16

const nothing = ''

const inAnyCaseOrPercentEncoding = (value: string) => {
  const characters = Array.from(value, character => {
    const escapes = [character.toLowerCase(), character.toUpperCase()].map(
      form => `%${form.charCodeAt(0).toString(hexadecimal)}`,
    )

    return `(?:${[character, ...escapes].join('|')})`
  })

  return `(?i)${characters.join('')}`
}

const StatusChange = Schema.Struct({
  id: Uuid,
  status: SubmissionStatus,
  editorReply: Schema.OptionFromNullOr(EditorReply),
})

const lockSubmission = (
  sql: SqlClient.SqlClient,
  table: typeof questionReports | typeof recalledQuestionSets | typeof appReports,
) => {
  const locked = Table.select({ authorId: table.userId, status: table.status })

  return SqlSchema.findOneOption({
    Request: Uuid,
    Result: locked.Result,
    execute: id => sql`
      SELECT ${locked.columns}
      FROM ${table}
      WHERE ${table.id} = ${id}
      LIMIT 1
      FOR UPDATE
    `,
  })
}

const appReportAddressWithout = (sql: SqlClient.SqlClient, userId: string) => sql`
  regexp_replace(
    regexp_substr(${appReports.pageUrl}, ${beforeQueryAndFragment}),
    ${inAnyCaseOrPercentEncoding(userId)},
    ${nothing},
    length(regexp_substr(${appReports.pageUrl}, ${schemeAndHost})) + 1,
    0
  )
`

const appReportPathHolds = (sql: SqlClient.SqlClient, userId: string) => sql`
  ${appReportAddressWithout(sql, userId)}
    <> regexp_substr(${appReports.pageUrl}, ${beforeQueryAndFragment})
`

export const makeSubmissionWriteStatements = (sql: SqlClient.SqlClient) => ({
  addQuestionReport: SqlSchema.findOneOption({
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
  addRecalledSet: SqlSchema.findOneOption({
    Request: recalledQuestionSets.insertSchema(
      'userId',
      'submissionId',
      'qualificationPathId',
      'examSessionId',
      'districtChamberId',
      'examPart',
      'examDate',
      'status',
      'createdAt',
    ),
    Result: insertedSet.Result,
    execute: values => sql`
      INSERT INTO ${recalledQuestionSets} ${sql.insert(values)}
      ON CONFLICT (${Table.names(recalledQuestionSets.userId, recalledQuestionSets.submissionId)}) DO NOTHING
      RETURNING ${insertedSet.columns}
    `,
  }),
  addRecalledQuestions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      recalledQuestions.insertSchema(
        'recalledQuestionSetId',
        'position',
        'text',
        'wordingCertainty',
        'note',
        'createdAt',
      ),
    ),
    execute: rows => sql`INSERT INTO ${recalledQuestions} ${sql.insert(rows)}`,
  }),
  addAppReport: SqlSchema.findOneOption({
    Request: appReports.insertSchema(
      'userId',
      'submissionId',
      'category',
      'text',
      'pageUrl',
      'clientVersion',
      'status',
      'createdAt',
    ),
    Result: insertedAppReport.Result,
    execute: values => sql`
      INSERT INTO ${appReports} ${sql.insert(values)}
      ON CONFLICT (${Table.names(appReports.userId, appReports.submissionId)}) DO NOTHING
      RETURNING ${insertedAppReport.columns}
    `,
  }),
  changeQuestionReportStatus: SqlSchema.findAll({
    Request: StatusChange,
    Result: insertedReport.Result,
    execute: ({ id, status, editorReply }) => sql`
      UPDATE ${questionReports}
      SET ${sql.update({ status, editorReply })}
      WHERE ${questionReports.id} = ${id}
        AND NOT (
          ${status} IN ${sql.in(openStatuses)}
          AND EXISTS (
            SELECT 1
            FROM ${otherReports}
            WHERE ${otherReports.userId} = ${questionReports.userId}
              AND ${otherReports.targetRevisionId} = ${questionReports.targetRevisionId}
              AND ${otherReports.kind} = ${questionReports.kind}
              AND ${otherReports.id} <> ${questionReports.id}
              AND ${otherReports.status} IN ${sql.in(openStatuses)}
          )
        )
      RETURNING ${insertedReport.columns}
    `,
  }),
  clearQuestionReportAuthor: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      UPDATE ${questionReports}
      SET ${sql.update({ userId: null, locationId: null })}
      WHERE ${questionReports.userId} = ${userId}
    `,
  }),
  lockQuestionReportsByAuthor: SqlSchema.findAll({
    Request: UserId,
    Result: Schema.Struct({}),
    execute: userId => sql`
      SELECT 1
      FROM ${questionReports}
      WHERE ${questionReports.userId} = ${userId}
      ORDER BY ${questionReports.id}
      FOR UPDATE
    `,
  }),
  lockAppReportsByAuthorOrPath: SqlSchema.findAll({
    Request: UserId,
    Result: Schema.Struct({}),
    execute: userId => sql`
      SELECT 1
      FROM ${appReports}
      WHERE ${appReports.userId} = ${userId}
        OR ${appReportPathHolds(sql, userId)}
      ORDER BY ${appReports.id}
      FOR UPDATE
    `,
  }),
  lockRecalledSetsByAuthor: SqlSchema.findAll({
    Request: UserId,
    Result: Schema.Struct({}),
    execute: userId => sql`
      SELECT 1
      FROM ${recalledQuestionSets}
      JOIN ${recalledQuestions}
        ON ${recalledQuestions.recalledQuestionSetId} = ${recalledQuestionSets.id}
      WHERE ${recalledQuestionSets.userId} = ${userId}
      ORDER BY ${recalledQuestionSets.id}, ${recalledQuestions.position}
      FOR UPDATE
    `,
  }),
  lockQuestionReport: lockSubmission(sql, questionReports),
  lockRecalledSet: lockSubmission(sql, recalledQuestionSets),
  lockAppReport: lockSubmission(sql, appReports),
  changeRecalledSetStatus: SqlSchema.void({
    Request: StatusChange,
    execute: ({ id, ...changes }) => sql`
      UPDATE ${recalledQuestionSets}
      SET ${sql.update(changes)}
      WHERE ${recalledQuestionSets.id} = ${id}
    `,
  }),
  changeAppReportStatus: SqlSchema.void({
    Request: StatusChange,
    execute: ({ id, ...changes }) => sql`
      UPDATE ${appReports}
      SET ${sql.update(changes)}
      WHERE ${appReports.id} = ${id}
    `,
  }),
  anonymizeRecalledSets: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      UPDATE ${recalledQuestionSets}
      SET ${Table.names(recalledQuestionSets.userId)} = NULL
      WHERE ${recalledQuestionSets.userId} = ${userId}
    `,
  }),
  removeUserFromAppReportPaths: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      UPDATE ${appReports}
      SET ${Table.names(appReports.pageUrl)} = ${appReportAddressWithout(sql, userId)}
        || substr(
          ${appReports.pageUrl},
          length(regexp_substr(${appReports.pageUrl}, ${beforeQueryAndFragment})) + 1
        )
      WHERE ${appReportPathHolds(sql, userId)}
    `,
  }),
  anonymizeAppReports: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      UPDATE ${appReports}
      SET ${Table.names(appReports.userId)} = NULL,
        ${Table.names(appReports.pageUrl)} = regexp_substr(${appReports.pageUrl}, ${beforeQueryAndFragment})
      WHERE ${appReports.userId} = ${userId}
    `,
  }),
})
