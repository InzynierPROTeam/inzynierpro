import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ContentPath } from '../../domain/CatalogueModel.js'
import type {
  ContentDocument,
  DocumentFragment,
  DocumentFragmentSource,
} from '../../domain/ReferenceCatalogueModel.js'
import type { NamedChoiceFilter } from './CatalogueReader.js'

export type DocumentFilter = NamedChoiceFilter<ReferenceDocumentId>

export type PathFilter = NamedChoiceFilter<QualificationPathId>

export class ReferenceCatalogueReader extends Context.Service<
  ReferenceCatalogueReader,
  {
    readonly documents: (
      filter: DocumentFilter,
    ) => Effect.Effect<OffsetPage<ContentDocument>, InfrastructureError>
    readonly fragmentSource: (
      documentId: ReferenceDocumentId,
      address: DocumentSectionAddress,
    ) => Effect.Effect<Option.Option<DocumentFragmentSource>, InfrastructureError>
    readonly siblingOrderedSections: (
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<DocumentFragment>, InfrastructureError>
    readonly documentPdfStorageKey: (
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<string>, InfrastructureError>
    readonly paths: (
      filter: PathFilter,
    ) => Effect.Effect<OffsetPage<ContentPath>, InfrastructureError>
  }
>()('backend/content-catalogue/ReferenceCatalogueReader') {}
