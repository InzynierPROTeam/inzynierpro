import type { QuestionSortColumn } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Context, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~api/lib/offset-pagination.js'

import type { LinkedWorkItem } from '../domain/catalogue.model.js'
import type {
  WrittenPathChangeEntry,
  WrittenQuestionDetails,
  WrittenQuestionSummary,
  WrittenRevision,
  WrittenRevisionSummary,
} from '../domain/written-catalogue.model.js'
import type {
  CataloguePageRequest,
  CatalogueRead,
  QuestionStateCatalogueFilter,
} from './catalogue.reader.js'

export type WrittenCatalogueFilter = OffsetPageRequest<QuestionSortColumn> &
  QuestionStateCatalogueFilter & {
    readonly documentId?: ReferenceDocumentId | undefined
  }

export class WrittenCatalogueReader extends Context.Service<
  WrittenCatalogueReader,
  {
    readonly questions: (
      filter: WrittenCatalogueFilter,
    ) => CatalogueRead<OffsetPage<WrittenQuestionSummary>>
    readonly question: (
      questionId: WrittenQuestionId,
    ) => CatalogueRead<Option.Option<WrittenQuestionDetails>>
    readonly revisions: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<WrittenRevisionSummary>>
    readonly revision: (
      questionId: WrittenQuestionId,
      revisionId: QuestionRevisionId,
    ) => CatalogueRead<Option.Option<WrittenRevision>>
    readonly pathChanges: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<WrittenPathChangeEntry>>
    readonly workItems: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<LinkedWorkItem>>
  }
>()('api/modules/content-catalogue/WrittenCatalogueReader') {}
