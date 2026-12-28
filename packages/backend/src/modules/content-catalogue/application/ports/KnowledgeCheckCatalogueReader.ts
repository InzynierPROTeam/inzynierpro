import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type {
  KnowledgeCheckStateFilter,
  OralKnowledgeCheckId,
  ReapprovalFilter,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OpenWorkItemFilter } from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  KnowledgeCheck,
  KnowledgeCheckSummary,
  PublishedKnowledgeCheckRevision,
} from '../../domain/KnowledgeCheckCatalogueModel.js'
import type { CataloguePageRequest } from './CatalogueReader.js'

export type KnowledgeCheckCatalogueFilter = CataloguePageRequest & {
  readonly search?: string | undefined
  readonly categoryId?: OralQuestionCategoryId | undefined
  readonly pathId?: QualificationPathId | undefined
  readonly state?: KnowledgeCheckStateFilter | undefined
  readonly reapproval?: ReapprovalFilter | undefined
  readonly openWorkItems?: OpenWorkItemFilter | undefined
}

export type KnowledgeCheckKey = {
  readonly questionId: OralQuestionId
  readonly checkId: OralKnowledgeCheckId
}

export class KnowledgeCheckCatalogueReader extends Context.Service<
  KnowledgeCheckCatalogueReader,
  {
    readonly checks: (
      filter: KnowledgeCheckCatalogueFilter,
    ) => Effect.Effect<OffsetPage<KnowledgeCheckSummary>, InfrastructureError>
    readonly questionChecks: (
      questionId: OralQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<KnowledgeCheck>, InfrastructureError>
    readonly publishedRevisions: (
      check: KnowledgeCheckKey,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<PublishedKnowledgeCheckRevision>, InfrastructureError>
  }
>()('backend/content-catalogue/KnowledgeCheckCatalogueReader') {}
