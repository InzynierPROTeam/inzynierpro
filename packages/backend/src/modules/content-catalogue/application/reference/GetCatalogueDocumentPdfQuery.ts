import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'

import { CatalogueDocumentMaterialNotFound } from '../ContentCatalogueApplicationErrors.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
}

export const execute = Effect.fn('ContentCatalogue.GetCatalogueDocumentPdfQuery.execute')(
  function* ({ actorId, documentId }: Input) {
    const staffAccess = yield* StaffAccess
    const referenceCatalogueReader = yield* ReferenceCatalogueReader
    const fileStorage = yield* FileStorage

    yield* staffAccess.requireContentAccess(actorId)

    const storageKey = yield* referenceCatalogueReader.documentPdfStorageKey(documentId)

    if (Option.isNone(storageKey)) {
      return yield* new CatalogueDocumentMaterialNotFound()
    }

    return yield* fileStorage.signedGetUrl(storageKey.value, signedReadLifetime)
  },
)
