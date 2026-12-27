import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { metadataOnlyAvailability } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import {
  ReferenceDocumentNotFound,
  ReferenceDocumentPdfUnavailable,
} from '../../domain/SourceErrors.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'

export const locate = Effect.fnUntraced(function* (input: {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly code: ReferenceDocumentCode
  readonly editionId: Option.Option<DocumentEditionId>
}) {
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const storedFiles = yield* StoredFiles

  const document = yield* referenceDocumentReader.pathDocument(
    input.userId,
    input.pathId,
    input.code,
    input.editionId,
  )

  if (Option.isNone(document)) {
    return yield* new ReferenceDocumentNotFound()
  }

  const { edition } = document.value

  if (edition.availability === metadataOnlyAvailability || Option.isNone(edition.pdfAssetId)) {
    return yield* new ReferenceDocumentPdfUnavailable()
  }

  const location = Arr.head(yield* storedFiles.locations([edition.pdfAssetId.value]))

  if (Option.isNone(location)) {
    return yield* new ReferenceDocumentPdfUnavailable()
  }

  return { document: document.value, storageKey: location.value.storageKey }
})
