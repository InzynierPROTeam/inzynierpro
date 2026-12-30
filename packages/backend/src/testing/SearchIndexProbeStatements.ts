import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { referenceDocuments as documents } from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

export const searchIndexProbe = Effect.map(SqlClient.SqlClient, sql => ({
  find: SqlSchema.findAll({
    Request: Schema.Void,
    Result: Schema.Struct({}),
    execute: () =>
      sql`SELECT 1 FROM search_material('xylophonexyz',true,'document') WHERE NOT approximate`,
  }),
  add: SqlSchema.findOne({
    Request: Schema.Void,
    Result: Schema.Struct({ id: ReferenceDocumentId }),
    execute:
      () => sql`INSERT INTO ${documents} (${Table.names(documents.kind, documents.code, documents.abbreviation, documents.title)})
      VALUES ('statute','xylophonexyz','XYZ','xylophonexyz')
      RETURNING ${documents.id}`,
  }),
}))
