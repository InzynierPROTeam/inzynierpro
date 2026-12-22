import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Option } from 'effect'
import type { OffsetPage } from '~api/lib/offset-pagination.js'

import type { ContentPath } from '../domain/catalogue.model.js'
import type {
  ContentDocument,
  DocumentFragment,
  DocumentFragmentSource,
} from '../domain/reference-catalogue.model.js'
import type { CatalogueRead, NamedChoiceFilter } from './catalogue.reader.js'

export type DocumentFilter = NamedChoiceFilter<ReferenceDocumentId>

export type PathFilter = NamedChoiceFilter<QualificationPathId>

export class ReferenceCatalogueReader extends Context.Service<
  ReferenceCatalogueReader,
  {
    readonly documents: (filter: DocumentFilter) => CatalogueRead<OffsetPage<ContentDocument>>
    readonly fragmentSource: (
      documentId: ReferenceDocumentId,
      address: DocumentSectionAddress,
    ) => CatalogueRead<Option.Option<DocumentFragmentSource>>
    readonly siblingOrderedSections: (
      documentId: ReferenceDocumentId,
    ) => CatalogueRead<Option.Option<DocumentFragment>>
    readonly documentPdfStorageKey: (
      documentId: ReferenceDocumentId,
    ) => CatalogueRead<Option.Option<string>>
    readonly paths: (filter: PathFilter) => CatalogueRead<OffsetPage<ContentPath>>
  }
>()('api/modules/content-catalogue/ReferenceCatalogueReader') {}
