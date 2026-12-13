import { PageNumber, pageLimitOptions } from '@inzpro/domain/common/pagination'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  OpenWorkItemFilter,
  QuestionDraftVersion,
  QuestionStateFilter,
  maximumQuestionSearchLength,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { draftReferences } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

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
  left: Schema.optional(OralRevisionId),
  right: Schema.optional(OralRevisionId),
})

export type OralQuestionSearch = typeof OralQuestionSearch.Type

export const newOralQuestionForm = () =>
  Schema.Struct({
    categoryId: Schema.String.check(
      Schema.makeFilter(Schema.is(OralQuestionCategoryId), {
        message: m['oralContent.categoryRequired'](),
      }),
    ),
    pathIds: Schema.UndefinedOr(Schema.mutable(Schema.Array(QualificationPathId))),
    body: RichContent.check(
      Schema.makeFilter(hasRichContent, { message: m['content.bodyRequired']() }),
    ),
    answer: RichContent.check(
      Schema.makeFilter(hasRichContent, { message: m['content.answerRequired']() }),
    ),
    references: draftReferences(),
  })

export type NewOralQuestionValues = ReturnType<typeof newOralQuestionForm>['Type']

export const oralDraftForm = () =>
  Schema.Struct({
    version: QuestionDraftVersion,
    body: RichContent.check(
      Schema.makeFilter(hasRichContent, { message: m['content.bodyRequired']() }),
    ),
    answer: RichContent.check(
      Schema.makeFilter(hasRichContent, { message: m['content.answerRequired']() }),
    ),
    references: draftReferences(),
  })

export type OralDraftValues = ReturnType<typeof oralDraftForm>['Type']

export const regionalLinkForm = () =>
  Schema.Struct({
    districtChamberId: Schema.String.check(
      Schema.makeFilter(Schema.is(DistrictChamberId), {
        message: m['oralContent.chamberRequired'](),
      }),
    ),
    sourceKind: Schema.String,
    source: Schema.String.check(
      Schema.makeFilter(value => !value.trim() || Schema.is(RecalledQuestionSetId)(value.trim()), {
        message: m['oralContent.sourceInvalid'](),
      }),
    ),
  })
