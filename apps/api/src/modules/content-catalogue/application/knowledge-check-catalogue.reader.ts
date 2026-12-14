import type {
  KnowledgeCheckStateFilter,
  ReapprovalFilter,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OpenWorkItemFilter } from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context } from 'effect'
import type { OffsetPage } from '~api/lib/offset-pagination.js'

import type {
  KnowledgeCheck,
  KnowledgeCheckSummary,
} from '../domain/knowledge-check-catalogue.model.js'
import type { CataloguePageRequest, CatalogueRead } from './catalogue.reader.js'

export type KnowledgeCheckCatalogueFilter = CataloguePageRequest & {
  readonly search?: string | undefined
  readonly categoryId?: OralQuestionCategoryId | undefined
  readonly pathId?: QualificationPathId | undefined
  readonly state?: KnowledgeCheckStateFilter | undefined
  readonly reapproval?: ReapprovalFilter | undefined
  readonly openWorkItems?: OpenWorkItemFilter | undefined
}

export class KnowledgeCheckCatalogueReader extends Context.Service<
  KnowledgeCheckCatalogueReader,
  {
    readonly checks: (
      filter: KnowledgeCheckCatalogueFilter,
    ) => CatalogueRead<OffsetPage<KnowledgeCheckSummary>>
    readonly questionChecks: (
      questionId: OralQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<KnowledgeCheck>>
  }
>()('api/modules/content-catalogue/KnowledgeCheckCatalogueReader') {}
