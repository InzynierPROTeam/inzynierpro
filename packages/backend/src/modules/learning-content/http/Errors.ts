import {
  EliBuildNotFound,
  SourceConflict,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  DocumentDownloadNotAllowed,
  ReferenceDocumentNotFound,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { Effect } from 'effect'

export const referenceDocumentNotFound = Effect.fail(new ReferenceDocumentNotFound())

export const documentDownloadNotAllowed = Effect.fail(new DocumentDownloadNotAllowed())

export const sourceConflict = Effect.fail(new SourceConflict())

export const eliBuildNotFound = Effect.fail(new EliBuildNotFound())
