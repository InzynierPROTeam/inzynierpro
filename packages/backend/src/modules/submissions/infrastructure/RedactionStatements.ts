import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  redactedSubmissionText,
} from '@inzpro/domain/modules/submissions/submission'
import {
  redactionFieldComment,
  redactionFieldText,
  WorkItemId,
  WorkSource,
} from '@inzpro/domain/modules/work-items/work-item'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { workRedactions } from '~backend/database/tables/editorial-work.js'
import {
  appReports,
  questionReports,
  recalledQuestions,
} from '~backend/database/tables/submissions.js'
import type { SubmissionField } from '~backend/modules/submissions/domain/RedactionModel.js'

type RedactionTarget = {
  readonly table: Statement.Fragment
  readonly column: Table.Column
  readonly sourceColumn: Table.Column
  readonly positionColumn: Option.Option<Table.Column>
}

export const redactionTarget = (
  type: WorkSource,
  { position, field }: Pick<SubmissionField, 'position' | 'field'>,
): Option.Option<RedactionTarget> => {
  if (type === questionReportSubmission && position === 0 && field === redactionFieldComment) {
    return Option.some({
      table: questionReports,
      column: questionReports.comment,
      sourceColumn: questionReports.id,
      positionColumn: Option.none(),
    })
  }

  if (type === appReportSubmission && position === 0 && field === redactionFieldText) {
    return Option.some({
      table: appReports,
      column: appReports.text,
      sourceColumn: appReports.id,
      positionColumn: Option.none(),
    })
  }

  if (type === recalledQuestionSetSubmission && position > 0 && field !== redactionFieldComment) {
    return Option.some({
      table: recalledQuestions,
      column: recalledQuestions[field],
      sourceColumn: recalledQuestions.recalledQuestionSetId,
      positionColumn: Option.some(recalledQuestions.position),
    })
  }

  return Option.none()
}

const Source = Schema.Struct({ sourceId: Uuid, position: Schema.Int })

const insertedRedaction = Table.select(workRedactions.pick('id'))

const removedRedaction = Table.select(
  workRedactions.pick('sourceId', 'type', 'position', 'field', 'original'),
)

export const makeRedactedTextStatements = (sql: SqlClient.SqlClient, target: RedactionTarget) => {
  const { table, column, sourceColumn, positionColumn } = target

  const original = Table.select({ original: Table.expression(Schema.String)`${column}` })

  const atSource = ({ sourceId, position }: typeof Source.Encoded) =>
    sql.and([
      sql`${sourceColumn} = ${sourceId}`,
      ...Option.toArray(Option.map(positionColumn, found => sql`${found} = ${position}`)),
    ])

  return {
    findOriginal: SqlSchema.findOneOption({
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
    }),
    redact: SqlSchema.void({
      Request: Schema.Struct({ ...Source.fields, replacement: Schema.String }),
      execute: ({ replacement, ...source }) => sql`
        UPDATE ${table}
        SET ${Table.names(column)} = ${replacement}
        WHERE ${atSource(source)}
      `,
    }),
    restore: SqlSchema.findAll({
      Request: Schema.Struct({ ...Source.fields, original: Schema.String }),
      Result: Schema.Unknown,
      execute: ({ original: restored, ...source }) => sql`
        UPDATE ${table}
        SET ${Table.names(column)} = ${restored}
        WHERE ${atSource(source)}
          AND ${column} = ${redactedSubmissionText}
        RETURNING 1
      `,
    }),
  }
}

export const makeRedactionStatements = (sql: SqlClient.SqlClient) => ({
  add: SqlSchema.findOne({
    Request: workRedactions.insertSchema(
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
      INSERT INTO ${workRedactions} ${sql.insert(values)}
      RETURNING ${insertedRedaction.columns}
    `,
  }),
  remove: SqlSchema.findOneOption({
    Request: Schema.Struct({ id: Uuid, itemId: WorkItemId, now: DateTimeUtc }),
    Result: removedRedaction.Result,
    execute: ({ id, itemId, now }) => sql`
      DELETE FROM ${workRedactions}
      WHERE ${workRedactions.id} = ${id}
        AND ${workRedactions.itemId} = ${itemId}
        AND ${workRedactions.expiresAt} > ${now}
      RETURNING ${removedRedaction.columns}
    `,
  }),
  transferAll: SqlSchema.void({
    Request: Schema.Struct({ from: WorkItemId, to: WorkItemId }),
    execute: ({ from, to }) => sql`
      UPDATE ${workRedactions}
      SET ${sql.update({ itemId: to })}
      WHERE ${workRedactions.itemId} = ${from}
    `,
  }),
  transfer: SqlSchema.void({
    Request: Schema.Struct({ from: WorkItemId, to: WorkItemId, sourceId: Uuid, type: WorkSource }),
    execute: ({ from, to, sourceId, type }) => sql`
      UPDATE ${workRedactions}
      SET ${sql.update({ itemId: to })}
      WHERE ${workRedactions.itemId} = ${from}
        AND ${workRedactions.sourceId} = ${sourceId}
        AND ${workRedactions.type} = ${type}
    `,
  }),
  purge: SqlSchema.void({
    Request: Schema.Struct({ id: Uuid, now: DateTimeUtc }),
    execute: ({ id, now }) => sql`
      DELETE FROM ${workRedactions}
      WHERE ${workRedactions.id} = ${id}
        AND ${workRedactions.expiresAt} <= ${now}
    `,
  }),
})
