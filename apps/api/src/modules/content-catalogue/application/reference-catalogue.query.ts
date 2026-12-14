import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, type Option } from 'effect'
import { documentPdfAddressLifetime } from '~api/modules/learning-content/application/document-pdf.query.js'
import { FileStorage } from '~api/modules/learning-content/application/file-storage.service.js'
import {
  documentTree,
  inDocumentOrder,
} from '~api/modules/learning-content/domain/document-section.rules.js'

import { UnknownDocumentMaterial } from '../domain/errors.js'
import { readContent } from './catalogue-read.service.js'
import {
  type DocumentFilter,
  type PathFilter,
  ReferenceCatalogueReader,
} from './reference-catalogue.reader.js'

const requireMaterial = <A>(found: Option.Option<A>) =>
  Effect.fromOption(found).pipe(Effect.mapError(() => new UnknownDocumentMaterial()))

export const listContentDocuments = Effect.fn('ContentCatalogue.listContentDocuments')(
  (userId: UserId, filter: DocumentFilter) =>
    readContent(
      userId,
      ReferenceCatalogueReader.use(reader => reader.documents(filter)),
    ),
)

export const getDocumentFragment = Effect.fn('ContentCatalogue.getDocumentFragment')(
  (userId: UserId, documentId: ReferenceDocumentId, address: DocumentSectionAddress) =>
    readContent(
      userId,
      ReferenceCatalogueReader.use(reader => reader.fragmentSource(documentId, address)).pipe(
        Effect.flatMap(requireMaterial),
        Effect.map(({ root, edition, sections }) => ({
          edition,
          sections: documentTree(sections).unitWithDescendants(root),
        })),
      ),
    ),
)

export const getDocumentSections = Effect.fn('ContentCatalogue.getDocumentSections')(
  (userId: UserId, documentId: ReferenceDocumentId) =>
    readContent(
      userId,
      ReferenceCatalogueReader.use(reader => reader.siblingOrderedSections(documentId)).pipe(
        Effect.flatMap(requireMaterial),
        Effect.map(({ edition, sections }) => ({ edition, sections: inDocumentOrder(sections) })),
      ),
    ),
)

export const getDocumentPdfAddress = Effect.fn('ContentCatalogue.getDocumentPdfAddress')(
  (userId: UserId, documentId: ReferenceDocumentId) =>
    readContent(
      userId,
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader

        const storageKey = yield* requireMaterial(
          yield* referenceCatalogueReader.documentPdfStorageKey(documentId),
        )

        const fileStorage = yield* FileStorage

        return yield* fileStorage.signedGetUrl(storageKey, documentPdfAddressLifetime)
      }),
    ),
)

export const listContentPaths = Effect.fn('ContentCatalogue.listContentPaths')(
  (userId: UserId, filter: PathFilter) =>
    readContent(
      userId,
      ReferenceCatalogueReader.use(reader => reader.paths(filter)),
    ),
)
