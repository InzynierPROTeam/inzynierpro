import { Uuid } from '@inzpro/domain/common/id'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/runtime/database/Table.js'

class SearchEntriesRow extends Model.Class<SearchEntriesRow>('backend/database/SearchEntriesRow')({
  kind: Schema.String,
  materialId: Uuid,
  entryKey: Schema.String,
  documentId: Model.FieldOption(Uuid),
  editionId: Model.FieldOption(Uuid),
  state: Schema.String,
  staffOnly: Schema.Boolean,
  heading: Schema.String,
  content: Schema.String,
  normalized: Schema.String,
  terms: Schema.String,
  semanticGroup: Model.FieldOption(Schema.String),
  variantGroup: Model.FieldOption(Schema.String),
}) {}

export const searchEntries = Table.make('search_entries', SearchEntriesRow)
