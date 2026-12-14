import { PageNumber, pageLimitOptions } from '@inzpro/domain/common/pagination'
import {
  KnowledgeCheckStateFilter,
  ReapprovalFilter,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  OpenWorkItemFilter,
  maximumQuestionSearchLength,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const KnowledgeChecksSearch = Schema.Struct({
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maximumQuestionSearchLength))),
  categoryId: Schema.optional(OralQuestionCategoryId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(KnowledgeCheckStateFilter),
  reapproval: Schema.optional(ReapprovalFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
})

export type KnowledgeChecksSearch = typeof KnowledgeChecksSearch.Type
