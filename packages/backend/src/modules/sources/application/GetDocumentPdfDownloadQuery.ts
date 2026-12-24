import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, type Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import {
  DocumentDownloadNotAllowed,
  ReferenceDocumentPdfUnavailable,
} from '../domain/SourceErrors.js'
import * as PathDocumentPdf from './PathDocumentPdf.js'
import { SourceReader } from './ports/SourceReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly code: ReferenceDocumentCode
  readonly editionId: Option.Option<DocumentEditionId>
}

export const execute = Effect.fn('GetDocumentPdfDownloadQuery.execute')(function* (input: Input) {
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(input.userId, input.pathId)

  const { document, storageKey } = yield* PathDocumentPdf.locate(input)

  if (!document.edition.downloadable) {
    return yield* new DocumentDownloadNotAllowed()
  }

  const fileStorage = yield* FileStorage
  const sourceReader = yield* SourceReader
  const officialFiles = yield* sourceReader.officialFiles(document.edition.id)

  if (!Arr.isReadonlyArrayNonEmpty(officialFiles)) {
    const url = yield* fileStorage.signedDownloadUrl(
      storageKey,
      signedReadLifetime,
      `${document.code}.pdf`,
    )

    return { url }
  }

  const storedFiles = yield* StoredFiles
  const locations = yield* storedFiles.locations(officialFiles.map(file => file.assetId))
  const keys = new Map(locations.map(location => [location.id, location.storageKey]))

  const files = yield* Effect.forEach(
    officialFiles,
    Effect.fnUntraced(function* ({ assetId, title, sourceUrl }: (typeof officialFiles)[number]) {
      const key = keys.get(assetId)

      if (key === undefined) {
        return yield* new ReferenceDocumentPdfUnavailable()
      }

      const url = yield* fileStorage.signedDownloadUrl(key, signedReadLifetime, `${title}.pdf`)

      return { assetId, title, sourceUrl, url }
    }),
    { concurrency: 'unbounded' },
  )

  const [first] = files

  if (first === undefined) {
    return yield* new ReferenceDocumentPdfUnavailable()
  }

  return { url: first.url, files }
})
