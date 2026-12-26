import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  redactedSubmissionText,
} from '@inzpro/domain/modules/submissions/submission'
import {
  redactionFieldNote,
  WorkItemId,
  WorkSource,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import {
  appReports,
  questionReports,
  recalledQuestions,
  recalledQuestionSets,
  submissionRedactions,
} from '~backend/database/tables/submissions.js'
import * as Table from '~backend/runtime/database/Table.js'

import type { SubmissionField } from '../../domain/Submission.js'

const Source = Schema.Struct({ sourceId: Uuid, position: Schema.Int })

const insertedRedaction = Table.select(submissionRedactions.pick('id'))

const removedRedaction = Table.select(
  submissionRedactions.pick('sourceId', 'type', 'position', 'field', 'original'),
)

const Replacement = Schema.Struct({ ...Source.fields, replacement: Schema.String })

const Restoration = Schema.Struct({ ...Source.fields, original: Schema.String })

const lockOriginal = (
  sql: SqlClient.SqlClient,
  table: Statement.Fragment,
  column: Table.Column,
  atSource: (source: typeof Source.Encoded) => Statement.Fragment,
) => {
  const original = Table.select({ original: Table.expression(Schema.String)`${column}` })

  return SqlSchema.findOneOption({
    Request: Source,
    Result: original.Result,
    execute: source => sql`
      SELECT ${original.columns}
      FROM ${table}
      WHERE ${atSource(source)}
        AND ${column} IS NOT NULL
        AND ${column} <> ${redactedSubmissionText}
      LIMIT 1
      FOR UPDATE
    `,
  })
}

const lockSource = (
  sql: SqlClient.SqlClient,
  table: Statement.Fragment,
  atSource: (source: typeof Source.Encoded) => Statement.Fragment,
) =>
  SqlSchema.findAll({
    Request: Source,
    Result: Schema.Struct({}),
    execute: source => sql`
      SELECT 1
      FROM ${table}
      WHERE ${atSource(source)}
      FOR UPDATE
    `,
  })

const questionReportComment = (sql: SqlClient.SqlClient) => {
  const atSource = ({ sourceId }: typeof Source.Encoded) => sql`${questionReports.id} = ${sourceId}`

  return {
    lockSource: lockSource(sql, questionReports, atSource),
    lockOriginal: lockOriginal(sql, questionReports, questionReports.comment, atSource),
    redact: SqlSchema.void({
      Request: Replacement,
      execute: ({ replacement, ...source }) => sql`
        UPDATE ${questionReports}
        SET ${Table.names(questionReports.comment)} = ${replacement}
        WHERE ${atSource(source)}
      `,
    }),
    restore: SqlSchema.findAll({
      Request: Restoration,
      Result: Schema.Unknown,
      execute: ({ original, ...source }) => sql`
        UPDATE ${questionReports}
        SET ${Table.names(questionReports.comment)} = ${original}
        WHERE ${atSource(source)}
          AND ${questionReports.comment} = ${redactedSubmissionText}
        RETURNING 1
      `,
    }),
  }
}

const appReportText = (sql: SqlClient.SqlClient) => {
  const atSource = ({ sourceId }: typeof Source.Encoded) => sql`${appReports.id} = ${sourceId}`

  return {
    lockSource: lockSource(sql, appReports, atSource),
    lockOriginal: lockOriginal(sql, appReports, appReports.text, atSource),
    redact: SqlSchema.void({
      Request: Replacement,
      execute: ({ replacement, ...source }) => sql`
        UPDATE ${appReports}
        SET ${Table.names(appReports.text)} = ${replacement}
        WHERE ${atSource(source)}
      `,
    }),
    restore: SqlSchema.findAll({
      Request: Restoration,
      Result: Schema.Unknown,
      execute: ({ original, ...source }) => sql`
        UPDATE ${appReports}
        SET ${Table.names(appReports.text)} = ${original}
        WHERE ${atSource(source)}
          AND ${appReports.text} = ${redactedSubmissionText}
        RETURNING 1
      `,
    }),
  }
}

const recalledQuestionField = (
  sql: SqlClient.SqlClient,
  column: typeof recalledQuestions.text | typeof recalledQuestions.note,
) => {
  const atSource = ({ sourceId, position }: typeof Source.Encoded) =>
    sql.and([
      sql`${recalledQuestions.recalledQuestionSetId} = ${sourceId}`,
      sql`${recalledQuestions.position} = ${position}`,
    ])

  return {
    lockSource: lockSource(sql, recalledQuestions, atSource),
    lockOriginal: lockOriginal(sql, recalledQuestions, column, atSource),
    redact: SqlSchema.void({
      Request: Replacement,
      execute: ({ replacement, ...source }) => sql`
        UPDATE ${recalledQuestions}
        SET ${Table.names(column)} = ${replacement}
        WHERE ${atSource(source)}
      `,
    }),
    restore: SqlSchema.findAll({
      Request: Restoration,
      Result: Schema.Unknown,
      execute: ({ original, ...source }) => sql`
        UPDATE ${recalledQuestions}
        SET ${Table.names(column)} = ${original}
        WHERE ${atSource(source)}
          AND ${column} = ${redactedSubmissionText}
        RETURNING 1
      `,
    }),
  }
}

export const makeRedactedTextStatements = (sql: SqlClient.SqlClient) => {
  const comment = questionReportComment(sql)
  const appText = appReportText(sql)
  const recalledText = recalledQuestionField(sql, recalledQuestions.text)
  const recalledNote = recalledQuestionField(sql, recalledQuestions.note)

  return (type: WorkSource, { field }: Pick<SubmissionField, 'field'>) => {
    switch (type) {
      case questionReportSubmission: {
        return comment
      }

      case appReportSubmission: {
        return appText
      }

      case recalledQuestionSetSubmission: {
        return field === redactionFieldNote ? recalledNote : recalledText
      }
    }
  }
}

export const makeRedactionStatements = (sql: SqlClient.SqlClient) => ({
  add: SqlSchema.findOne({
    Request: submissionRedactions.insertSchema(
      'itemId',
      'type',
      'sourceId',
      'position',
      'field',
      'original',
      'actorId',
      'expiresAt',
    ),
    Result: insertedRedaction.Result,
    execute: values => sql`
      INSERT INTO ${submissionRedactions} ${sql.insert(values)}
      RETURNING ${insertedRedaction.columns}
    `,
  }),
  find: SqlSchema.findOneOption({
    Request: Schema.Struct({ id: Uuid, itemId: WorkItemId, now: DateTimeUtc }),
    Result: removedRedaction.Result,
    execute: ({ id, itemId, now }) => sql`
      SELECT ${removedRedaction.columns}
      FROM ${submissionRedactions}
      WHERE ${submissionRedactions.id} = ${id}
        AND ${submissionRedactions.itemId} = ${itemId}
        AND ${submissionRedactions.expiresAt} > ${now}
      LIMIT 1
    `,
  }),
  remove: SqlSchema.findOneOption({
    Request: Schema.Struct({ id: Uuid, itemId: WorkItemId, now: DateTimeUtc }),
    Result: removedRedaction.Result,
    execute: ({ id, itemId, now }) => sql`
      DELETE FROM ${submissionRedactions}
      WHERE ${submissionRedactions.id} = ${id}
        AND ${submissionRedactions.itemId} = ${itemId}
        AND ${submissionRedactions.expiresAt} > ${now}
      RETURNING ${removedRedaction.columns}
    `,
  }),
  moveAll: SqlSchema.void({
    Request: Schema.Struct({ from: WorkItemId, to: WorkItemId }),
    execute: ({ from, to }) => sql`
      UPDATE ${submissionRedactions}
      SET ${sql.update({ itemId: to })}
      WHERE ${submissionRedactions.itemId} = ${from}
    `,
  }),
  move: SqlSchema.void({
    Request: Schema.Struct({ from: WorkItemId, to: WorkItemId, sourceId: Uuid, type: WorkSource }),
    execute: ({ from, to, sourceId, type }) => sql`
      UPDATE ${submissionRedactions}
      SET ${sql.update({ itemId: to })}
      WHERE ${submissionRedactions.itemId} = ${from}
        AND ${submissionRedactions.sourceId} = ${sourceId}
        AND ${submissionRedactions.type} = ${type}
    `,
  }),
  purgeByAuthor: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${submissionRedactions}
      WHERE ${submissionRedactions.sourceId} IN (
        SELECT ${questionReports.id}
        FROM ${questionReports}
        WHERE ${questionReports.userId} = ${userId}
        UNION ALL
        SELECT ${recalledQuestionSets.id}
        FROM ${recalledQuestionSets}
        WHERE ${recalledQuestionSets.userId} = ${userId}
        UNION ALL
        SELECT ${appReports.id}
        FROM ${appReports}
        WHERE ${appReports.userId} = ${userId}
      )
    `,
  }),
  purgeExpired: SqlSchema.void({
    Request: DateTimeUtc,
    execute: now => sql`
      DELETE FROM ${submissionRedactions}
      WHERE ${submissionRedactions.expiresAt} <= ${now}
    `,
  }),
})
