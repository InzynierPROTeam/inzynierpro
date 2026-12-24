import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { editorialConsolidationText } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'

import { ReferenceDocumentPdfUnavailable } from '../domain/SourceErrors.js'
import * as PathDocumentPdf from './PathDocumentPdf.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly code: ReferenceDocumentCode
  readonly editionId: Option.Option<DocumentEditionId>
}

export const execute = Effect.fn('GetDocumentPdfQuery.execute')(function* (input: Input) {
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(input.userId, input.pathId)

  const { document, storageKey } = yield* PathDocumentPdf.locate(input)

  if (document.edition.textKind === editorialConsolidationText) {
    return yield* new ReferenceDocumentPdfUnavailable()
  }

  const fileStorage = yield* FileStorage

  return yield* fileStorage.signedGetUrl(storageKey, signedReadLifetime)
})
