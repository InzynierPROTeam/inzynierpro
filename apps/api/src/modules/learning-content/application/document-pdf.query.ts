import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  editorialConsolidationText,
  type DocumentEditionId,
  metadataOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, Option } from 'effect'
import {
  DocumentDownloadNotAllowed,
  ReferenceDocumentPdfUnavailable,
  UnknownReferenceDocument,
} from '~api/modules/learning-content/domain/errors.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { ContentAssetReader } from './content-asset.reader.js'
import { FileStorage, signedReadLifetime } from './file-storage.service.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { SourceReader } from './source.reader.js'

const pdfLocation = Effect.fn('LearningContent.pdfLocation')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  code: ReferenceDocumentCode,
  editionId: Option.Option<DocumentEditionId> = Option.none(),
) {
  yield* requirePathAccess(userId, pathId)

  const referenceDocumentReader = yield* ReferenceDocumentReader
  const contentAssetReader = yield* ContentAssetReader
  const document = yield* referenceDocumentReader.pathDocument(pathId, code, editionId)

  if (Option.isNone(document)) {
    return yield* new UnknownReferenceDocument()
  }

  const { edition } = document.value

  if (edition.availability === metadataOnlyAvailability || Option.isNone(edition.pdfAssetId)) {
    return yield* new ReferenceDocumentPdfUnavailable()
  }

  const location = Arr.head(yield* contentAssetReader.locations([edition.pdfAssetId.value]))

  if (Option.isNone(location)) {
    return yield* new ReferenceDocumentPdfUnavailable()
  }

  return { document: document.value, storageKey: location.value.storageKey }
})

export const getDocumentPdfUrl = Effect.fn('LearningContent.getDocumentPdfUrl')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  code: ReferenceDocumentCode,
  editionId: Option.Option<DocumentEditionId> = Option.none(),
) {
  const { document, storageKey } = yield* pdfLocation(userId, pathId, code, editionId)

  if (document.edition.textKind === editorialConsolidationText) {
    return yield* new ReferenceDocumentPdfUnavailable()
  }

  const fileStorage = yield* FileStorage

  return yield* fileStorage.signedGetUrl(storageKey, signedReadLifetime)
})

export const getDocumentPdfDownloads = Effect.fn('LearningContent.getDocumentPdfDownloads')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    code: ReferenceDocumentCode,
    editionId: Option.Option<DocumentEditionId> = Option.none(),
  ) {
    const { document, storageKey } = yield* pdfLocation(userId, pathId, code, editionId)

    if (!document.edition.downloadable) {
      return yield* new DocumentDownloadNotAllowed()
    }

    const fileStorage = yield* FileStorage

    const officialFiles = yield* (yield* SourceReader).officialFiles(document.edition.id)

    if (Arr.isReadonlyArrayNonEmpty(officialFiles)) {
      const locations = yield* (yield* ContentAssetReader).locations(
        officialFiles.map(file => file.assetId),
      )

      const keys = new Map(locations.map(location => [location.id, location.storageKey]))

      const files = yield* Effect.forEach(
        officialFiles,
        Effect.fnUntraced(function* ({
          assetId,
          title,
          sourceUrl,
        }: (typeof officialFiles)[number]) {
          const key = keys.get(assetId)

          if (key === undefined) {
            return yield* new ReferenceDocumentPdfUnavailable()
          }

          const url = yield* fileStorage.signedDownloadUrl(key, signedReadLifetime, `${title}.pdf`)

          return { assetId, title, sourceUrl, url }
        }),
        { concurrency: 'unbounded' },
      )

      return { url: files[0].url, files }
    }

    const url = yield* fileStorage.signedDownloadUrl(
      storageKey,
      signedReadLifetime,
      `${document.code}.pdf`,
    )

    return { url }
  },
)
