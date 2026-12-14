import { Layer } from 'effect'

import * as KnowledgeCheckCatalogueReaderPostgres from './infrastructure/knowledge-check-catalogue.reader.postgres.js'
import * as OralCatalogueReaderPostgres from './infrastructure/oral-catalogue.reader.postgres.js'
import * as ReferenceCatalogueReaderPostgres from './infrastructure/reference-catalogue.reader.postgres.js'
import * as WrittenCatalogueReaderPostgres from './infrastructure/written-catalogue.reader.postgres.js'

export const adapters = Layer.mergeAll(
  KnowledgeCheckCatalogueReaderPostgres.layer,
  OralCatalogueReaderPostgres.layer,
  ReferenceCatalogueReaderPostgres.layer,
  WrittenCatalogueReaderPostgres.layer,
)
