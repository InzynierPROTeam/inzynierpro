import { describe, expect, it } from '@effect/vitest'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { RichContent, richContentNode } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Schema } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as fix from '../testing/EditingStubs.js'
import * as DraftContent from './DraftContent.js'

const assetId = ContentAssetId.make('60000000-0000-7000-8000-000000000001')

const image = { type: richContentNode.image, attrs: { assetId, alt: 'Schemat', caption: null } }

const illustrated = Schema.decodeSync(RichContent)({
  version: fix.explanation.version,
  doc: { type: 'doc', content: [image, image] },
})

// SAFETY: only the document of a reference is read here.
const reference = {
  position: 1,
  documentId: fix.documentId,
} as never

const storedFiles = (ids: ReadonlyArray<ContentAssetId>) =>
  StoredFiles.pipe(
    Effect.provide(
      Layer.mock(StoredFiles, {
        imageLocations: () => Effect.succeed(ids.map(id => ({ id, storageKey: 'key' }))),
      }),
    ),
  )

const documents = (known: boolean) =>
  ReferenceDocuments.pipe(
    Effect.provide(Layer.mock(ReferenceDocuments, { exist: () => Effect.succeed(known) })),
  )

describe('the images of a draft', () => {
  it.effect('are accepted once every one is stored', () =>
    Effect.gen(function* () {
      expect(
        yield* DraftContent.requireStoredImages(yield* storedFiles([assetId]), [illustrated]),
      ).toBeUndefined()
      expect(
        yield* DraftContent.requireStoredImages(yield* storedFiles([]), [fix.explanation]),
      ).toBeUndefined()
    }),
  )

  it.effect('names the ones that are not', () =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(
        DraftContent.requireStoredImages(yield* storedFiles([]), [illustrated, illustrated]),
      )

      expect(refused._tag).toBe('ContentImageNotFound')
      expect(refused).toMatchObject({ assetIds: [assetId] })
    }),
  )
})

describe('the documents a draft cites', () => {
  it.effect('must exist', () =>
    Effect.gen(function* () {
      yield* DraftContent.requireReferencedDocuments(yield* documents(true), [reference])

      const refused = yield* Effect.flip(
        DraftContent.requireReferencedDocuments(yield* documents(false), [reference]),
      )

      expect(refused._tag).toBe('ReferencedDocumentNotFound')
    }),
  )
})
