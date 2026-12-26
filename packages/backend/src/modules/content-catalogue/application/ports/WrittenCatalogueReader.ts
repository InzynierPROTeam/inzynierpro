import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { QuestionSortColumn } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { LinkedWorkItem } from '../../domain/CatalogueModel.js'
import type {
  WrittenPathChangeEntry,
  WrittenQuestionDetails,
  WrittenQuestionSummary,
  WrittenRevision,
  WrittenRevisionSummary,
} from '../../domain/WrittenCatalogueModel.js'
import type { CataloguePageRequest, QuestionStateCatalogueFilter } from './CatalogueReader.js'

export type WrittenCatalogueFilter = OffsetPageRequest<QuestionSortColumn> &
  QuestionStateCatalogueFilter & {
    readonly documentId?: ReferenceDocumentId | undefined
  }

export class WrittenCatalogueReader extends Context.Service<
  WrittenCatalogueReader,
  {
    readonly questions: (
      filter: WrittenCatalogueFilter,
    ) => Effect.Effect<OffsetPage<WrittenQuestionSummary>, InfrastructureError>
    readonly question: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<Option.Option<WrittenQuestionDetails>, InfrastructureError>
    readonly revisions: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<WrittenRevisionSummary>, InfrastructureError>
    readonly revision: (
      questionId: WrittenQuestionId,
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<Option.Option<WrittenRevision>, InfrastructureError>
    readonly pathChanges: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<WrittenPathChangeEntry>, InfrastructureError>
    readonly workItems: (
      questionId: WrittenQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<LinkedWorkItem>, InfrastructureError>
  }
>()('backend/content-catalogue/WrittenCatalogueReader') {}
