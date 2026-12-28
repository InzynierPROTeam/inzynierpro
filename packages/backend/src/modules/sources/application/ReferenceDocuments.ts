import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type DocumentEditionId,
  fullContentAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  DocumentSection,
  PublishedReferenceDocument,
} from '../domain/ReferenceDocumentModel.js'
import {
  ReferenceDocumentNotFound,
  ReferenceDocumentTextUnavailable,
} from '../domain/SourceErrors.js'
import type { SourceDocument, SourceEdition } from '../domain/SourceModel.js'
import { ReferenceDocumentReader } from './ports/ReferenceDocumentReader.js'
import { SourceReader } from './ports/SourceReader.js'

export class ReferenceDocuments extends Context.Service<
  ReferenceDocuments,
  {
    readonly exist: (
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly requireFullContent: (
      userId: UserId,
      pathId: QualificationPathId,
      code: ReferenceDocumentCode,
      editionId: Option.Option<DocumentEditionId>,
    ) => Effect.Effect<
      PublishedReferenceDocument,
      InfrastructureError | ReferenceDocumentNotFound | ReferenceDocumentTextUnavailable
    >
    readonly find: (
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<SourceDocument>, InfrastructureError>
    readonly requireEdition: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<SourceEdition, InfrastructureError | ReferenceDocumentNotFound>
    readonly sectionsAt: (
      editionId: DocumentEditionId,
      addresses: ReadonlyArray<DocumentSectionAddress>,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, InfrastructureError>
    readonly siblingOrderedSections: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, InfrastructureError>
  }
>()('backend/sources/ReferenceDocuments') {
  static readonly layer = Layer.effect(
    ReferenceDocuments,
    Effect.gen(function* () {
      const referenceDocumentReader = yield* ReferenceDocumentReader
      const sourceReader = yield* SourceReader

      return ReferenceDocuments.of({
        exist: Effect.fn('Sources.ReferenceDocuments.exist')(function* (documentIds) {
          return yield* referenceDocumentReader.documentsExist(documentIds)
        }),
        requireFullContent: Effect.fn('Sources.ReferenceDocuments.requireFullContent')(
          function* (userId, pathId, code, editionId) {
            const document = yield* referenceDocumentReader.pathDocument(
              userId,
              pathId,
              code,
              editionId,
            )

            if (Option.isNone(document)) {
              return yield* new ReferenceDocumentNotFound()
            }

            if (document.value.edition.availability !== fullContentAvailability) {
              return yield* new ReferenceDocumentTextUnavailable()
            }

            return document.value
          },
        ),
        find: Effect.fn('Sources.ReferenceDocuments.find')(function* (documentId) {
          return yield* sourceReader.find(documentId)
        }),
        requireEdition: Effect.fn('Sources.ReferenceDocuments.requireEdition')(
          function* (editionId) {
            const edition = yield* sourceReader.edition(editionId)

            if (Option.isNone(edition)) {
              return yield* new ReferenceDocumentNotFound()
            }

            return edition.value
          },
        ),
        sectionsAt: Effect.fn('Sources.ReferenceDocuments.sectionsAt')(
          function* (editionId, addresses) {
            return yield* referenceDocumentReader.editionSectionsAt(editionId, addresses)
          },
        ),
        siblingOrderedSections: Effect.fn('Sources.ReferenceDocuments.siblingOrderedSections')(
          function* (editionId) {
            return yield* referenceDocumentReader.siblingOrderedEditionSections(editionId)
          },
        ),
      })
    }),
  )
}
