import { type RichContent, imageAssetIds } from '@inzpro/rich-content/rich-content'
import { Context, Layer, Array as Arr, Effect } from 'effect'

import { UnknownContentAsset, UnknownReferenceDocument } from '../domain/errors.js'
import { type DraftReference } from '../domain/question-draft.model.js'
import { ContentAssetReader } from './content-asset.reader.js'
import type { LearningContentReadError } from './errors.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'

export class ContentEditingService extends Context.Service<
  ContentEditingService,
  {
    readonly requireStoredAssets: (
      content: RichContent,
    ) => Effect.Effect<void, LearningContentReadError | UnknownContentAsset>
    readonly requireReferenceDocuments: (
      references: ReadonlyArray<DraftReference>,
    ) => Effect.Effect<void, LearningContentReadError | UnknownReferenceDocument>
  }
>()('api/modules/learning-content/ContentEditingService') {
  static readonly layer = Layer.effect(
    ContentEditingService,
    Effect.gen(function* () {
      const contentAssetReader = yield* ContentAssetReader
      const referenceDocumentReader = yield* ReferenceDocumentReader

      const requireStoredAssets = Effect.fn('ContentEditingService.requireStoredAssets')(function* (
        content: RichContent,
      ) {
        const assetIds = Arr.dedupe(imageAssetIds(content))

        if (assetIds.length === 0) {
          return
        }

        const stored = yield* contentAssetReader.locations(assetIds)

        if (stored.length < assetIds.length) {
          return yield* new UnknownContentAsset({
            assetIds: Arr.difference(
              assetIds,
              stored.map(asset => asset.id),
            ),
          })
        }
      })

      const requireReferenceDocuments = Effect.fn(
        'ContentEditingService.requireReferenceDocuments',
      )(function* (references: ReadonlyArray<DraftReference>) {
        const documentIds = references.map(reference => reference.documentId)

        if (!(yield* referenceDocumentReader.documentsExist(documentIds))) {
          return yield* new UnknownReferenceDocument()
        }
      })

      return ContentEditingService.of({ requireStoredAssets, requireReferenceDocuments })
    }),
  )
}
