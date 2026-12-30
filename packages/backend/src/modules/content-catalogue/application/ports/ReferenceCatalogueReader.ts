import type { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ContentPath } from '../../domain/CatalogueModel.js'
import type {
  ContentDocument,
  DocumentFragment,
  DocumentFragmentSource,
  FoundFragment,
} from '../../domain/ReferenceCatalogueModel.js'
import type { CataloguePageRequest, NamedChoiceFilter } from './CatalogueReader.js'

export type DocumentFilter = NamedChoiceFilter<ReferenceDocumentId> & {
  readonly pathId?: QualificationPathId | undefined
}

export type FragmentFilter = CataloguePageRequest & {
  readonly search?: string | undefined
  readonly documentId?: ReferenceDocumentId | undefined
  readonly address?: DocumentSectionAddress | undefined
  readonly pathId?: QualificationPathId | undefined
}

export type PathFilter = NamedChoiceFilter<QualificationPathId>

export class ReferenceCatalogueReader extends Context.Service<
  ReferenceCatalogueReader,
  {
    readonly ranked: (
      filter: FragmentFilter & {
        readonly kind: string
        readonly similarTo?: Uuid | undefined
        readonly state?: string | undefined
      },
    ) => Effect.Effect<
      OffsetPage<{
        readonly ownerId: Uuid
        readonly entryKey: string
        readonly body: string
        readonly state: string
        readonly snippet: string
        readonly approximate: boolean
        readonly reasons: ReadonlyArray<string>
      }>,
      InfrastructureError
    >
    readonly documents: (
      filter: DocumentFilter,
    ) => Effect.Effect<OffsetPage<ContentDocument>, InfrastructureError>
    readonly fragmentSource: (
      documentId: ReferenceDocumentId,
      address: DocumentSectionAddress,
      editionId: Option.Option<DocumentEditionId>,
    ) => Effect.Effect<Option.Option<DocumentFragmentSource>, InfrastructureError>
    readonly fragments: (
      filter: FragmentFilter,
    ) => Effect.Effect<OffsetPage<FoundFragment>, InfrastructureError>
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
