import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type {
  OpenWorkItemFilter,
  QuestionSortColumn,
  QuestionStateFilter,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~api/lib/offset-pagination.js'

import type {
  ContentDocument,
  ContentPath,
  DocumentFragment,
  LinkedWorkItem,
  PathChangeEntry,
  QuestionDetails,
  QuestionSummary,
  Revision,
  RevisionSummary,
} from '../domain/content-catalogue.model.js'
import type { ContentCatalogueReadError } from './errors.js'

export type CatalogueFilter = OffsetPageRequest<QuestionSortColumn> & {
  readonly search?: string | undefined
  readonly documentId?: ReferenceDocumentId | undefined
  readonly pathId?: QualificationPathId | undefined
  readonly state?: QuestionStateFilter | undefined
  readonly openWorkItems?: OpenWorkItemFilter | undefined
}

export type DocumentFilter = OffsetPageRequest<never> & {
  readonly search?: string | undefined
  readonly id?: ReferenceDocumentId | undefined
}

export type PathFilter = OffsetPageRequest<never> & {
  readonly search?: string | undefined
  readonly id?: QualificationPathId | undefined
}

export type CataloguePageRequest = OffsetPageRequest<never>

type CatalogueRead<A> = Effect.Effect<A, ContentCatalogueReadError>

export class ContentCatalogueReader extends Context.Service<
  ContentCatalogueReader,
  {
    readonly questions: (filter: CatalogueFilter) => CatalogueRead<OffsetPage<QuestionSummary>>
    readonly question: (
      questionId: WrittenQuestionId,
    ) => CatalogueRead<Option.Option<QuestionDetails>>
    readonly revisions: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<RevisionSummary>>
    readonly revision: (
      questionId: WrittenQuestionId,
      revisionId: QuestionRevisionId,
    ) => CatalogueRead<Option.Option<Revision>>
    readonly pathChanges: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<PathChangeEntry>>
    readonly workItems: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<LinkedWorkItem>>
    readonly documents: (filter: DocumentFilter) => CatalogueRead<OffsetPage<ContentDocument>>
    readonly documentFragment: (
      documentId: ReferenceDocumentId,
      address: DocumentSectionAddress,
    ) => CatalogueRead<Option.Option<DocumentFragment>>
    readonly documentSections: (
      documentId: ReferenceDocumentId,
    ) => CatalogueRead<Option.Option<DocumentFragment>>
    readonly documentPdfStorageKey: (
      documentId: ReferenceDocumentId,
    ) => CatalogueRead<Option.Option<string>>
    readonly paths: (filter: PathFilter) => CatalogueRead<OffsetPage<ContentPath>>
  }
>()('api/modules/content-catalogue/ContentCatalogueReader') {}
