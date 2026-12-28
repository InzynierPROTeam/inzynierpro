import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { documentTree } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { CatalogueDocumentMaterialNotFound } from '../ContentCatalogueApplicationErrors.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
  readonly address: DocumentSectionAddress
  readonly editionId: Option.Option<DocumentEditionId>
}

export const execute = Effect.fn('ContentCatalogue.GetCatalogueDocumentFragmentQuery.execute')(
  function* ({ actorId, documentId, address, editionId }: Input) {
    const staffAccess = yield* StaffAccess
    const referenceCatalogueReader = yield* ReferenceCatalogueReader

    yield* staffAccess.requireContentAccess(actorId)

    const found = yield* referenceCatalogueReader.fragmentSource(documentId, address, editionId)

    if (Option.isNone(found)) {
      return yield* new CatalogueDocumentMaterialNotFound()
    }

    const { root, edition, sections } = found.value

    return {
      edition,
      sections: documentTree(sections).unitWithDescendants(root),
    }
  },
)
