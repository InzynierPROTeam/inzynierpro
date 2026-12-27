import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  syllabusEditions as editions,
  syllabusEditionSessions as sessions,
  syllabusInterpretations as interpretations,
  syllabusItemPaths as paths,
  syllabusItems as items,
  syllabusSeries as series,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

const createdSeries = Table.select(series.pick('id'))

const createdEdition = Table.select(editions.pick('id'))

const createdInterpretation = Table.select(interpretations.pick('id'))

export const makeSyllabusWriteStatements = (sql: SqlClient.SqlClient) => ({
  createSeries: SqlSchema.findOneOption({
    Request: series.insertSchema('generalChamberId', 'kind', 'name'),
    Result: createdSeries.Result,
    execute: values => sql`
      INSERT INTO ${series} ${sql.insert(values)}
      ON CONFLICT DO NOTHING
      RETURNING ${createdSeries.columns}
    `,
  }),
  createEdition: SqlSchema.findOneOption({
    Request: editions.insertSchema(
      'seriesId',
      'number',
      'publishedOn',
      'stateDate',
      'previousEditionId',
      'pdfAssetId',
    ),
    Result: createdEdition.Result,
    execute: values => sql`
      INSERT INTO ${editions} ${sql.insert(values)}
      ON CONFLICT DO NOTHING
      RETURNING ${createdEdition.columns}
    `,
  }),
  addSessions: SqlSchema.void({
    Request: Schema.NonEmptyArray(sessions.insertSchema('editionId', 'examSessionId')),
    execute: rows => sql`INSERT INTO ${sessions} ${sql.insert(rows)}`,
  }),
  lockEdition: SqlSchema.findOneOption({
    Request: SyllabusEditionId,
    Result: createdEdition.Result,
    execute: id => sql`
      SELECT ${createdEdition.columns}
      FROM ${editions}
      WHERE ${editions.id} = ${id}
      LIMIT 1
      FOR NO KEY UPDATE
    `,
  }),
  createInterpretation: SqlSchema.findOne({
    Request: interpretations.insertSchema('editionId', 'authorId', 'version'),
    Result: createdInterpretation.Result,
    execute: values => sql`
      INSERT INTO ${interpretations} ${sql.insert(values)}
      RETURNING ${createdInterpretation.columns}
    `,
  }),
  addItems: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      items.insertSchema(
        'interpretationId',
        'position',
        'title',
        'target',
        'partialScope',
        'coveredUnits',
      ),
    ),
    execute: rows => sql`INSERT INTO ${items} ${sql.insert(rows)}`,
  }),
  addItemPaths: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      paths.insertSchema('interpretationId', 'position', 'qualificationPathId', 'depth'),
    ),
    execute: rows => sql`INSERT INTO ${paths} ${sql.insert(rows)}`,
  }),
})
