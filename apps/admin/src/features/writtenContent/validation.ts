import { PageNumber, SortDirection } from '@inzpro/domain/common/pagination'
import {
  QuestionDraftVersion,
  QuestionSortColumn,
  hasDistinctAnswers,
  maximumQuestionAnswerLength,
  maximumQuestionBodyLength,
  writtenAnswerCount,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import {
  catalogueSearchFields,
  documentId,
  draftReferences,
  pathIds,
  requiredText,
} from '~admin/features/content/validation'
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

const contentFields = () => ({
  body: requiredText(maximumQuestionBodyLength, m['content.bodyRequired']()),
  answers: Schema.mutable(
    Schema.Array(requiredText(maximumQuestionAnswerLength, m['content.answerRequired']())),
  ).check(
    Schema.makeFilter(answers => answers.length === writtenAnswerCount),
    Schema.makeFilter(
      (answers: ReadonlyArray<string>) => hasDistinctAnswers(answers.map(text => ({ text }))),
      { message: m['writtenContent.answersDistinct']() },
    ),
  ),
  correctAnswerIndex: Schema.Int,
  explanation: RichContent,
  references: draftReferences(),
})

export const draftForm = () => Schema.Struct({ version: QuestionDraftVersion, ...contentFields() })

export const newQuestionForm = () =>
  Schema.Struct({
    documentId: documentId(),
    pathIds: Schema.UndefinedOr(pathIds()),
    ...contentFields(),
  })

export type DraftValues = ReturnType<typeof draftForm>['Type']

export type NewQuestionValues = ReturnType<typeof newQuestionForm>['Type']
