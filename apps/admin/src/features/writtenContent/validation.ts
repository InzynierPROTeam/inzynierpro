import { PageNumber, SortDirection } from '@inzpro/domain/common/pagination'
import {
  QuestionSortColumn,
  hasDistinctAnswers,
  maximumQuestionAnswerLength,
  writtenAnswerCount,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'
import { catalogueSearchFields, requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

export const WrittenQuestionsSearch = Schema.Struct({
  ...catalogueSearchFields,
  sortBy: Schema.optional(QuestionSortColumn),
  sortDirection: Schema.optional(SortDirection),
  hidden: Schema.optional(Schema.String),
  documentId: Schema.optional(ReferenceDocumentId),
})

export type WrittenQuestionsSearch = typeof WrittenQuestionsSearch.Type

export const WrittenQuestionSearch = Schema.Struct({
  revisionsPage: Schema.optional(PageNumber),
  pathChangesPage: Schema.optional(PageNumber),
  workItemsPage: Schema.optional(PageNumber),
  left: Schema.optional(QuestionRevisionId),
  right: Schema.optional(QuestionRevisionId),
})

export type WrittenQuestionSearch = typeof WrittenQuestionSearch.Type

export const writtenAnswers = () =>
  Schema.mutable(
    Schema.Array(requiredText(maximumQuestionAnswerLength, m['content.answerRequired']())),
  ).check(
    Schema.makeFilter(answers => answers.length === writtenAnswerCount),
    Schema.makeFilter(
      (answers: ReadonlyArray<string>) => hasDistinctAnswers(answers.map(text => ({ text }))),
      { message: m['writtenContent.answersDistinct']() },
    ),
  )
