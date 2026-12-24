import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { inDocumentOrder } from '../domain/DocumentSectionRules.js'
import { ReferenceDocumentReader } from './ports/ReferenceDocumentReader.js'
import { ReferenceDocuments } from './ReferenceDocuments.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly code: ReferenceDocumentCode
  readonly editionId: Option.Option<DocumentEditionId>
}

export const execute = Effect.fn('GetDocumentSectionsQuery.execute')(function* (input: Input) {
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(input.userId, input.pathId)

  const referenceDocuments = yield* ReferenceDocuments

  const { edition } = yield* referenceDocuments.requireFullContent(
    input.pathId,
    input.code,
    input.editionId,
  )

  const referenceDocumentReader = yield* ReferenceDocumentReader

  return inDocumentOrder(yield* referenceDocumentReader.siblingOrderedEditionSections(edition.id))
})
