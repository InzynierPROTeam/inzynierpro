import { ReferenceDocumentNotFound } from '@inzpro/api-contracts/modules/learning-content/errors'
import { Effect } from 'effect'

export const referenceDocumentNotFound = Effect.fail(new ReferenceDocumentNotFound())
