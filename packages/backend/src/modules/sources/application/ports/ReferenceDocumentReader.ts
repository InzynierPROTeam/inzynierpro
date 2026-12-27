import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { PackageDocument } from '../../domain/DocumentPackageModel.js'
import type {
  DocumentSection,
  PublishedReferenceDocument,
  ReferenceDocumentSummary,
} from '../../domain/ReferenceDocumentModel.js'

export class ReferenceDocumentReader extends Context.Service<
  ReferenceDocumentReader,
  {
    readonly documentsExist: (
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly pathDocuments: (
      userId: UserId,
      pathId: QualificationPathId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ReferenceDocumentSummary>, InfrastructureError | InvalidCursor>
    readonly pathDocument: (
      userId: UserId,
      pathId: QualificationPathId,
      code: ReferenceDocumentCode,
      editionId?: Option.Option<DocumentEditionId>,
    ) => Effect.Effect<Option.Option<PublishedReferenceDocument>, InfrastructureError>
    readonly packageDocuments: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<PackageDocument>, InfrastructureError>
    readonly editionSectionsAt: (
      editionId: DocumentEditionId,
      addresses: ReadonlyArray<DocumentSectionAddress>,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, InfrastructureError>
    readonly siblingOrderedEditionSections: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, InfrastructureError>
  }
>()('backend/sources/ReferenceDocumentReader') {}
