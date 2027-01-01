import { Layer } from 'effect'

import * as OralDraftsHandlers from './http/OralDraftsHandlers.js'
import * as PublicationBatchesHandlers from './http/PublicationBatchesHandlers.js'
import * as WrittenDraftsHandlers from './http/WrittenDraftsHandlers.js'
import * as SqlPublicationBatchReader from './infrastructure/persistence/SqlPublicationBatchReader.js'

export const handlers = Layer.mergeAll(
  PublicationBatchesHandlers.layer,
  WrittenDraftsHandlers.layer,
  OralDraftsHandlers.layer,
)

export const adapters = SqlPublicationBatchReader.layer
