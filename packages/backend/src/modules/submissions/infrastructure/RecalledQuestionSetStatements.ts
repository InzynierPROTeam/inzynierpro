import { Uuid } from '@inzpro/domain/common/id'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { recalledQuestionSets, recalledQuestions } from '~backend/database/tables/submissions.js'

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

const insertedSet = Table.select(recalledQuestionSets.pick('id'))

export const makeRecalledQuestionSetStatements = (sql: SqlClient.SqlClient) => ({
  findByIds: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: recalledQuestionSetRecord.Result,
    execute: ids => sql`
      SELECT ${recalledQuestionSetRecord.columns}
      FROM ${recalledQuestionSets}
      WHERE ${recalledQuestionSets.id} IN ${sql.in(ids)}
    `,
  }),
  findQuestionsBySetIds: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: recalledQuestionRecord.Result,
    execute: ids => sql`
      SELECT ${recalledQuestionRecord.columns}
      FROM ${recalledQuestions}
      WHERE ${recalledQuestions.recalledQuestionSetId} IN ${sql.in(ids)}
      ORDER BY ${recalledQuestions.recalledQuestionSetId}, ${recalledQuestions.position}
    `,
  }),
  add: SqlSchema.findOne({
    Request: recalledQuestionSets.insertSchema(
      'userId',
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
      RETURNING ${insertedSet.columns}
    `,
  }),
  addQuestions: SqlSchema.void({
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
})
