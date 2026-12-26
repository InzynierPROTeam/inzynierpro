import { imageAssetIds, type RichContent } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect } from 'effect'
import type { ReferenceDocuments } from '~backend/modules/sources/public.js'
import type { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import type { DraftReference } from '../domain/QuestionDraft.js'
import {
  ContentImageNotFound,
  ReferencedDocumentNotFound,
} from './LearningContentApplicationErrors.js'

export const requireStoredImages = Effect.fn('LearningContent.DraftContent.requireStoredImages')(
  function* (storedFiles: StoredFiles['Service'], contents: ReadonlyArray<RichContent>) {
    const assetIds = Arr.dedupe(contents.flatMap(imageAssetIds))

    if (assetIds.length === 0) {
      return
    }

    const stored = yield* storedFiles.imageLocations(assetIds)

    if (stored.length < assetIds.length) {
      return yield* new ContentImageNotFound({
        assetIds: Arr.difference(
          assetIds,
          stored.map(asset => asset.id),
        ),
      })
    }
  },
)

export const requireReferencedDocuments = Effect.fn(
  'LearningContent.DraftContent.requireReferencedDocuments',
)(function* (
  referenceDocuments: ReferenceDocuments['Service'],
  references: ReadonlyArray<DraftReference>,
) {
  const documentIds = references.map(reference => reference.documentId)

  if (!(yield* referenceDocuments.exist(documentIds))) {
    return yield* new ReferencedDocumentNotFound()
  }
})
