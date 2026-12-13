import { pageLimitOptions, PageNumber, SortDirection } from '@inzpro/domain/common/pagination'
import {
  hasDistinctAnswers,
  maximumQuestionAnswerLength,
  maximumQuestionBodyLength,
  maximumQuestionSearchLength,
  maximumVerificationReasoningLength,
  maximumWithdrawalReasonLength,
  OpenWorkItemFilter,
  QuestionSortColumn,
  QuestionStateFilter,
  writtenAnswerCount,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  hasDistinctReferences,
  maximumQuestionReferences,
  QuestionReferenceKind,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

export const WrittenQuestionsSearch = Schema.Struct({
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
  sortBy: Schema.optional(QuestionSortColumn),
  sortDirection: Schema.optional(SortDirection),
  hidden: Schema.optional(Schema.String),
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maximumQuestionSearchLength))),
  documentId: Schema.optional(ReferenceDocumentId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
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

const requiredText = (maximumLength: number, message: string) =>
  Schema.String.check(
    Schema.makeFilter(text => text.trim().length > 0 && text.trim().length <= maximumLength, {
      message,
    }),
  )

const pathIds = () => Schema.mutable(Schema.Array(QualificationPathId))

const documentId = () =>
  Schema.String.check(
    Schema.makeFilter(Schema.is(ReferenceDocumentId), {
      message: m['content.documentRequired'](),
    }),
  )

const referenceFields = () => ({
  key: Schema.String,
  documentId: documentId(),
  address: Schema.String,
  page: Schema.String.check(
    Schema.isPattern(/^([1-9][0-9]{0,5})?$/, { message: m['content.pageInvalid']() }),
  ),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
})

const references = () =>
  Schema.mutable(Schema.Array(Schema.Struct(referenceFields()))).check(
    Schema.isMaxLength(maximumQuestionReferences),
    Schema.makeFilter(
      (
        values: ReadonlyArray<{
          readonly documentId: string
          readonly address: string
          readonly page: string
        }>,
      ) =>
        hasDistinctReferences(
          values.map(value => ({
            documentId: value.documentId,
            address: value.address || null,
            page: value.page ? Number(value.page) : null,
          })),
        ),
      { message: m['content.referencesDistinct']() },
    ),
  )

const draftFields = () => ({
  pathIds: Schema.UndefinedOr(pathIds()),
  body: requiredText(maximumQuestionBodyLength, m['content.bodyRequired']()),
  answers: Schema.mutable(
    Schema.Array(requiredText(maximumQuestionAnswerLength, m['content.answerRequired']())),
  ).check(
    Schema.makeFilter(answers => answers.length === writtenAnswerCount),
    Schema.makeFilter(
      (answers: ReadonlyArray<string>) => hasDistinctAnswers(answers.map(text => ({ text }))),
      { message: m['content.answersDistinct']() },
    ),
  ),
  correctAnswerIndex: Schema.Int,
  explanation: RichContent,
  references: references(),
})

export const pathsForm = () => Schema.Struct({ pathIds: pathIds() })

export const draftForm = () => Schema.Struct({ documentId: Schema.String, ...draftFields() })

export const newQuestionForm = () => Schema.Struct({ ...draftFields(), documentId: documentId() })

export const publicationForm = (isFirstPublication: boolean) =>
  Schema.Struct({
    changeKind: isFirstPublication
      ? Schema.String
      : Schema.String.check(
          Schema.makeFilter(Schema.is(RevisionChangeKind), {
            message: m['content.changeKindRequired'](),
          }),
        ),
  })

export const withdrawalForm = () =>
  Schema.Struct({
    reason: requiredText(maximumWithdrawalReasonLength, m['content.withdrawReasonRequired']()),
  })

export const verificationForm = (essentialReferenceCount: number) => {
  const reasoning = () =>
    requiredText(maximumVerificationReasoningLength, m['content.reasoningRequired']())

  return Schema.Struct({
    expertReasoning: essentialReferenceCount === 0 ? reasoning() : Schema.String,
    reasonings: Schema.mutable(Schema.Array(reasoning())),
  })
}

export type DraftValues = ReturnType<typeof draftForm>['Type']
