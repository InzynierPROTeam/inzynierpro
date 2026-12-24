import {
  ReferenceDocumentNotFound,
  SourceConflict,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { Effect } from 'effect'

export const referenceDocumentNotFound = Effect.fail(new ReferenceDocumentNotFound())

export const sourceConflict = Effect.fail(new SourceConflict())
