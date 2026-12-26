import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { inDocumentOrder } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { CatalogueDocumentMaterialNotFound } from '../ContentCatalogueApplicationErrors.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
}

export const execute = Effect.fn('ContentCatalogue.GetCatalogueDocumentSectionsQuery.execute')(
  function* ({ actorId, documentId }: Input) {
    const staffAccess = yield* StaffAccess
    const referenceCatalogueReader = yield* ReferenceCatalogueReader

    yield* staffAccess.requireContentAccess(actorId)

    const found = yield* referenceCatalogueReader.siblingOrderedSections(documentId)

    if (Option.isNone(found)) {
      return yield* new CatalogueDocumentMaterialNotFound()
    }

    return {
      edition: found.value.edition,
      sections: inDocumentOrder(found.value.sections),
    }
  },
)
