import { Layer } from 'effect'

import * as KnowledgeCheckCatalogueHandlers from './http/KnowledgeCheckCatalogueHandlers.js'
import * as OralCatalogueHandlers from './http/OralCatalogueHandlers.js'
import * as ReferenceCatalogueHandlers from './http/ReferenceCatalogueHandlers.js'
import * as WrittenCatalogueHandlers from './http/WrittenCatalogueHandlers.js'
import * as SqlKnowledgeCheckCatalogueReader from './infrastructure/persistence/SqlKnowledgeCheckCatalogueReader.js'
import * as SqlOralCatalogueReader from './infrastructure/persistence/SqlOralCatalogueReader.js'
import * as SqlReferenceCatalogueReader from './infrastructure/persistence/SqlReferenceCatalogueReader.js'
import * as SqlWrittenCatalogueReader from './infrastructure/persistence/SqlWrittenCatalogueReader.js'

export const adapters = Layer.mergeAll(
  SqlKnowledgeCheckCatalogueReader.layer,
  SqlOralCatalogueReader.layer,
  SqlReferenceCatalogueReader.layer,
  SqlWrittenCatalogueReader.layer,
)

export const handlers = Layer.mergeAll(
  KnowledgeCheckCatalogueHandlers.layer,
  OralCatalogueHandlers.layer,
  ReferenceCatalogueHandlers.layer,
  WrittenCatalogueHandlers.layer,
)
