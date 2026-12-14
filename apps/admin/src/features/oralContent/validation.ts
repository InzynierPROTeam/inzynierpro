import { PageNumber, pageLimitOptions } from '@inzpro/domain/common/pagination'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  OpenWorkItemFilter,
  QuestionStateFilter,
  maximumQuestionSearchLength,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const OralQuestionsSearch = Schema.Struct({
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maximumQuestionSearchLength))),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
  categoryId: Schema.optional(OralQuestionCategoryId),
})

export type OralQuestionsSearch = typeof OralQuestionsSearch.Type

export const OralQuestionSearch = Schema.Struct({
  revisionsPage: Schema.optional(PageNumber),
  structurePage: Schema.optional(PageNumber),
  regionalPage: Schema.optional(PageNumber),
  workItemsPage: Schema.optional(PageNumber),
  checksPage: Schema.optional(PageNumber),
  left: Schema.optional(OralRevisionId),
  right: Schema.optional(OralRevisionId),
})

export type OralQuestionSearch = typeof OralQuestionSearch.Type
