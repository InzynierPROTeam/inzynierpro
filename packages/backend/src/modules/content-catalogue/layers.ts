import { Layer } from 'effect'

import * as KnowledgeCheckCatalogueReaderPostgres from './infrastructure/SqlKnowledgeCheckCatalogueReader.js'
import * as OralCatalogueReaderPostgres from './infrastructure/SqlOralCatalogueReader.js'
import * as ReferenceCatalogueReaderPostgres from './infrastructure/SqlReferenceCatalogueReader.js'
import * as WrittenCatalogueReaderPostgres from './infrastructure/SqlWrittenCatalogueReader.js'

export const adapters = Layer.mergeAll(
  KnowledgeCheckCatalogueReaderPostgres.layer,
  OralCatalogueReaderPostgres.layer,
  ReferenceCatalogueReaderPostgres.layer,
  WrittenCatalogueReaderPostgres.layer,
)
