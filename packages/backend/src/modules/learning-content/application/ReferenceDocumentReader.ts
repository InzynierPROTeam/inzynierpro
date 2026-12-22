import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { CursorPage, CursorPageRequest, InvalidCursor } from '~api/lib/cursor-pagination.js'
import type { PackageDocument } from '~api/modules/learning-content/domain/document-package.model.js'
import type {
  DocumentSection,
  PublishedReferenceDocument,
  ReferenceDocumentSummary,
} from '~api/modules/learning-content/domain/reference-document.model.js'

import type { LearningContentReadError } from './errors.js'

export class ReferenceDocumentReader extends Context.Service<
  ReferenceDocumentReader,
  {
    readonly documentsExist: (
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<boolean, LearningContentReadError>
    readonly pathDocuments: (
      pathId: QualificationPathId,
      page: CursorPageRequest,
    ) => Effect.Effect<
      CursorPage<ReferenceDocumentSummary>,
      LearningContentReadError | InvalidCursor
    >
    readonly pathDocument: (
      pathId: QualificationPathId,
      code: ReferenceDocumentCode,
      editionId?: Option.Option<DocumentEditionId>,
    ) => Effect.Effect<Option.Option<PublishedReferenceDocument>, LearningContentReadError>
    readonly packageDocuments: (
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<PackageDocument>, LearningContentReadError>
    readonly editionSectionsAt: (
      editionId: DocumentEditionId,
      addresses: ReadonlyArray<DocumentSectionAddress>,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, LearningContentReadError>
    readonly siblingOrderedEditionSections: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, LearningContentReadError>
  }
>()('api/modules/learning-content/ReferenceDocumentReader') {}
